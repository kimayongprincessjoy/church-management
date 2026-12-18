import hashlib
import secrets
import uuid
from io import BytesIO
from pathlib import Path
from datetime import datetime, timedelta

import httpx
from jose import JWTError, jwt
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from fastapi.security import OAuth2PasswordRequestForm
from PIL import Image, ImageOps, UnidentifiedImageError
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from ..config import settings
from ..core.deps import get_church_id, get_current_user
from ..core.security import create_access_token, hash_password, verify_password
from ..database import get_db
from ..models import Church, ChurchInvitation, Member, User, UserRole
from ..schemas import (
    ChangePasswordRequest, ChurchRead, ForgotPasswordRequest, GoogleAuthRequest,
    GoogleAuthResponse, LoginRequest,
    RegisterRequest, ResetPasswordRequest, Token, UserCreate, UserRead,
    UserInvitationAccept, UserInvitationCreated, UserInvitationCreate,
    UserInvitationDetails, UserInvitationRead, VerifyOtpRequest,
)
from ..services.email import send_otp_email

# In-memory OTP storage (in production, use Redis or database)
otp_store: dict[str, dict] = {}

router = APIRouter(prefix="/api/auth", tags=["auth"])
users_router = APIRouter(prefix="/api/users", tags=["users"])
PROFILE_PHOTO_DIR = Path(__file__).resolve().parents[2] / "uploads" / "profile_photos"
PROFILE_PHOTO_URL_PREFIX = "/api/uploads/profile-photos/"
MAX_PROFILE_PHOTO_SIZE = 5 * 1024 * 1024
MAX_PROFILE_PHOTO_PIXELS = 20_000_000


def _token_for(user: User) -> Token:
    return Token(access_token=create_access_token(str(user.id), {"role": user.role}))


def _find_valid_invitation(db: Session, token: str) -> ChurchInvitation:
    token_hash = hashlib.sha256(token.encode()).hexdigest()
    invitation = db.query(ChurchInvitation).filter(ChurchInvitation.token_hash == token_hash).first()
    if (
        not invitation
        or invitation.accepted_at is not None
        or invitation.revoked_at is not None
        or invitation.expires_at <= datetime.utcnow()
    ):
        raise HTTPException(status_code=410, detail="Invitation is invalid, expired, or already used")
    return invitation


@router.post("/login", response_model=Token)
def login(form: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == form.username).first()
    if not user or not verify_password(form.password, user.hashed_password):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Incorrect username or password")
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account is disabled")
    return _token_for(user)


@router.post("/login/json", response_model=Token)
def login_json(body: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == body.username).first()
    if not user or not verify_password(body.password, user.hashed_password):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Incorrect username or password")
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account is disabled")
    return _token_for(user)


GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token"
GOOGLE_ISSUERS = {"https://accounts.google.com", "accounts.google.com"}


@router.post("/google", response_model=GoogleAuthResponse)
def google_login(body: GoogleAuthRequest, db: Session = Depends(get_db)):
    """Sign in with Google (authorization-code + PKCE). Existing users get a token;
    unknown emails get a short-lived signup token to finish member sign-up."""
    if not settings.google_client_id or not settings.google_client_secret:
        raise HTTPException(status_code=503, detail="Google sign-in is not configured on the server")
    try:
        resp = httpx.post(
            GOOGLE_TOKEN_URL,
            data={
                "code": body.code,
                "client_id": settings.google_client_id,
                "client_secret": settings.google_client_secret,
                "redirect_uri": body.redirect_uri,
                "grant_type": "authorization_code",
                "code_verifier": body.code_verifier,
            },
            timeout=15,
        )
    except httpx.HTTPError:
        raise HTTPException(status_code=502, detail="Could not reach Google")
    if resp.status_code != 200:
        raise HTTPException(status_code=401, detail="Google sign-in failed")
    try:
        # The id_token was received directly from Google over TLS in exchange for our code.
        claims = jwt.get_unverified_claims(resp.json()["id_token"])
    except (KeyError, ValueError, JWTError):
        raise HTTPException(status_code=401, detail="Google sign-in failed")
    if claims.get("aud") != settings.google_client_id or claims.get("iss") not in GOOGLE_ISSUERS:
        raise HTTPException(status_code=401, detail="Google sign-in failed")
    email = str(claims.get("email") or "").strip().lower()
    if not email or not claims.get("email_verified"):
        raise HTTPException(status_code=401, detail="Your Google email is not verified")

    user = db.query(User).filter(func.lower(User.email) == email).first()
    if user:
        if not user.is_active:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account is disabled")
        return GoogleAuthResponse(access_token=_token_for(user).access_token)

    name = str(claims.get("name") or email.split("@")[0])
    signup_token = jwt.encode(
        {
            "sub": email,
            "name": name,
            "purpose": "google_signup",
            "exp": datetime.utcnow() + timedelta(minutes=20),
        },
        settings.secret_key,
        algorithm=settings.algorithm,
    )
    return GoogleAuthResponse(needs_signup=True, email=email, full_name=name, signup_token=signup_token)


def _unique_username(db: Session, email: str) -> str:
    base = "".join(ch for ch in email.split("@")[0].lower() if ch.isalnum() or ch in "._-")[:40] or "member"
    if len(base) < 3:
        base = f"{base}user"
    candidate = base
    while db.query(User).filter(User.username == candidate).first():
        candidate = f"{base}{secrets.randbelow(10000)}"
    return candidate


@router.post("/register", response_model=Token, status_code=201)
def register(body: RegisterRequest, db: Session = Depends(get_db)):
    """Public member sign-up: creates a member record plus a portal login."""
    if body.google_signup_token:
        try:
            claims = jwt.decode(body.google_signup_token, settings.secret_key, algorithms=[settings.algorithm])
        except JWTError:
            raise HTTPException(status_code=400, detail="Google sign-up expired. Please try again.")
        if claims.get("purpose") != "google_signup":
            raise HTTPException(status_code=400, detail="Invalid Google sign-up token")
        body.email = claims["sub"]
        body.password = secrets.token_urlsafe(32)  # Google accounts sign in with Google
        body.username = body.username or _unique_username(db, claims["sub"])
    elif not body.username or not body.password:
        raise HTTPException(status_code=422, detail="Username and password are required")
    if body.church_id is not None and body.church_invite_code:
        raise HTTPException(status_code=400, detail="Choose a public church or use an invite code")
    if body.church_invite_code:
        code_hash = hashlib.sha256(body.church_invite_code.strip().upper().encode()).hexdigest()
        church = db.query(Church).filter(Church.invite_code_hash == code_hash).first()
    elif body.church_id is not None:
        church = db.query(Church).filter(
            Church.id == body.church_id,
            Church.is_public.is_(True),
        ).first()
    else:
        raise HTTPException(status_code=400, detail="Choose a public church or enter an invite code")
    if not church:
        raise HTTPException(status_code=404, detail="Church not found or invite code is invalid")
    if db.query(User).filter((User.username == body.username) | (User.email == (body.email or ""))).first():
        raise HTTPException(status_code=409, detail="Username or email already exists")

    parts = body.full_name.strip().split(None, 1)
    member = Member(
        church_id=church.id,
        first_name=parts[0],
        last_name=parts[1] if len(parts) > 1 else "",
        phone=body.phone,
        email=str(body.email) if body.email else None,
        category="regular",
        status="active",
    )
    db.add(member)
    db.flush()

    user = User(
        church_id=church.id,
        username=body.username,
        email=body.email or f"{body.username}@members.local",
        full_name=body.full_name.strip(),
        hashed_password=hash_password(body.password),
        role=UserRole.MEMBER,
        member_id=member.id,
    )
    db.add(user)
    db.commit()
    return _token_for(user)


@router.get("/invitations/{token}", response_model=UserInvitationDetails)
def invitation_details(token: str, db: Session = Depends(get_db)):
    invitation = _find_valid_invitation(db, token)
    church = db.get(Church, invitation.church_id)
    if not church:
        raise HTTPException(status_code=410, detail="Invitation is invalid, expired, or already used")
    return UserInvitationDetails(
        email=invitation.email,
        full_name=invitation.full_name,
        role=invitation.role,
        church_name=church.name,
        expires_at=invitation.expires_at,
    )


@router.post("/invitations/accept", status_code=201)
def accept_invitation(body: UserInvitationAccept, db: Session = Depends(get_db)):
    invitation = _find_valid_invitation(db, body.token)
    username = body.username.strip()
    if len(username) < 3:
        raise HTTPException(status_code=400, detail="Username must be at least 3 characters")
    if db.query(User).filter(
        (User.username == username) | (User.email == invitation.email)
    ).first():
        raise HTTPException(status_code=409, detail="Username or email already exists")

    user = User(
        church_id=invitation.church_id,
        username=username,
        email=invitation.email,
        full_name=invitation.full_name,
        hashed_password=hash_password(body.password),
        role=invitation.role,
    )
    invitation.accepted_at = datetime.utcnow()
    db.add(user)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(status_code=409, detail="Username or email already exists") from exc
    return {"message": "Invitation accepted. You can now sign in."}


@router.post("/forgot-password")
def forgot_password(body: ForgotPasswordRequest, db: Session = Depends(get_db)):
    """Generate OTP and send via email."""
    user = db.query(User).filter(User.username == body.username).first()
    if not user:
        raise HTTPException(status_code=404, detail="User does not exist")

    # Generate 6-digit OTP
    otp_code = ''.join([str(secrets.randbelow(10)) for _ in range(6)])

    # Store OTP with expiry (10 minutes)
    otp_store[body.username] = {
        "otp": otp_code,
        "expires_at": datetime.utcnow() + timedelta(minutes=10),
        "email": user.email
    }

    # Send OTP via email
    if not send_otp_email(user.email, otp_code):
        raise HTTPException(status_code=500, detail="Failed to send OTP email")

    return {"message": "OTP sent to your email", "email": user.email}


@router.post("/verify-otp")
def verify_otp(body: VerifyOtpRequest):
    """Verify OTP code."""
    if body.username not in otp_store:
        raise HTTPException(status_code=400, detail="No OTP request found")

    stored = otp_store[body.username]

    # Check expiry
    if datetime.utcnow() > stored["expires_at"]:
        del otp_store[body.username]
        raise HTTPException(status_code=400, detail="OTP has expired")

    # Verify OTP
    if stored["otp"] != body.otp_code:
        raise HTTPException(status_code=400, detail="Invalid OTP code")

    return {"message": "OTP verified successfully"}


@router.post("/reset-password")
def reset_password(body: ResetPasswordRequest, db: Session = Depends(get_db)):
    """Reset password with verified OTP."""
    if body.username not in otp_store:
        raise HTTPException(status_code=400, detail="No OTP request found")

    stored = otp_store[body.username]

    # Check expiry
    if datetime.utcnow() > stored["expires_at"]:
        del otp_store[body.username]
        raise HTTPException(status_code=400, detail="OTP has expired")

    # Verify OTP
    if stored["otp"] != body.otp_code:
        raise HTTPException(status_code=400, detail="Invalid OTP code")

    # Find user
    user = db.query(User).filter(User.username == body.username).first()
    if not user:
        raise HTTPException(status_code=404, detail="User does not exist")

    # Update password
    user.hashed_password = hash_password(body.new_password)
    db.commit()

    # Clean up OTP
    del otp_store[body.username]

    return {"message": "Password reset successfully"}


@router.post("/change-password")
def change_password(
    body: ChangePasswordRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not verify_password(body.current_password, user.hashed_password):
        raise HTTPException(status_code=400, detail="Current password is incorrect")
    user.hashed_password = hash_password(body.new_password)
    db.commit()
    return {"detail": "Password updated"}


@router.get("/me", response_model=UserRead)
def me(user: User = Depends(get_current_user)):
    return user


@router.post("/me/profile-photo", response_model=UserRead)
async def upload_profile_photo(
    file: UploadFile = File(...),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    content = await file.read(MAX_PROFILE_PHOTO_SIZE + 1)
    await file.close()
    if len(content) > MAX_PROFILE_PHOTO_SIZE:
        raise HTTPException(status_code=413, detail="Image must be 5 MB or smaller")

    try:
        with Image.open(BytesIO(content)) as source:
            if source.format not in {"JPEG", "PNG", "WEBP"}:
                raise HTTPException(status_code=400, detail="Upload a JPEG, PNG, or WebP image")
            if source.width * source.height > MAX_PROFILE_PHOTO_PIXELS:
                raise HTTPException(status_code=400, detail="Image dimensions are too large")
            source.load()
            image = ImageOps.exif_transpose(source)
            image.thumbnail((512, 512))
            output = BytesIO()
            image.convert("RGB").save(output, format="JPEG", quality=85, optimize=True)
    except (UnidentifiedImageError, OSError, Image.DecompressionBombError) as exc:
        raise HTTPException(status_code=400, detail="The uploaded file is not a valid image") from exc

    PROFILE_PHOTO_DIR.mkdir(parents=True, exist_ok=True)
    filename = f"{uuid.uuid4().hex}.jpg"
    photo_path = PROFILE_PHOTO_DIR / filename
    photo_path.write_bytes(output.getvalue())

    previous_url = user.profile_photo_url
    user.profile_photo_url = f"{PROFILE_PHOTO_URL_PREFIX}{filename}"
    try:
        db.commit()
        db.refresh(user)
    except Exception:
        photo_path.unlink(missing_ok=True)
        raise

    previous_path = _profile_photo_path(previous_url)
    if previous_path and previous_path != photo_path:
        previous_path.unlink(missing_ok=True)
    return user


@router.delete("/me/profile-photo", response_model=UserRead)
def remove_profile_photo(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    previous_path = _profile_photo_path(user.profile_photo_url)
    user.profile_photo_url = None
    db.commit()
    db.refresh(user)
    if previous_path:
        previous_path.unlink(missing_ok=True)
    return user


def _profile_photo_path(photo_url: str | None) -> Path | None:
    if not photo_url or not photo_url.startswith(PROFILE_PHOTO_URL_PREFIX):
        return None
    filename = photo_url.removeprefix(PROFILE_PHOTO_URL_PREFIX)
    if not filename or Path(filename).name != filename:
        return None
    return PROFILE_PHOTO_DIR / filename


@router.get("/church", response_model=ChurchRead | None)
def current_church(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    church_id = get_church_id(user, db)
    return db.get(Church, church_id)


# ---------- Church user management ----------

@users_router.get("/invitations", response_model=list[UserInvitationRead])
def list_invitations(
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    if user.role not in (UserRole.CHURCH_ADMIN, UserRole.SYSTEM_ADMIN):
        raise HTTPException(status_code=403, detail="Church administrator only")
    church_id = get_church_id(user, db)
    now = datetime.utcnow()
    return (
        db.query(ChurchInvitation)
        .filter(
            ChurchInvitation.church_id == church_id,
            ChurchInvitation.accepted_at.is_(None),
            ChurchInvitation.revoked_at.is_(None),
            ChurchInvitation.expires_at > now,
        )
        .order_by(ChurchInvitation.created_at.desc())
        .all()
    )


@users_router.post("/invitations", response_model=UserInvitationCreated, status_code=201)
def create_invitation(
    body: UserInvitationCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if user.role not in (UserRole.CHURCH_ADMIN, UserRole.SYSTEM_ADMIN):
        raise HTTPException(status_code=403, detail="Church administrator only")
    if body.role not in UserRole.STAFF:
        raise HTTPException(status_code=400, detail=f"Invalid role. Allowed: {UserRole.STAFF}")
    full_name = body.full_name.strip()
    if not full_name:
        raise HTTPException(status_code=400, detail="Full name is required")

    church_id = get_church_id(user, db)
    email = str(body.email).lower()
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(status_code=409, detail="An account already uses this email")

    now = datetime.utcnow()
    existing_invitation = db.query(ChurchInvitation).filter(
        ChurchInvitation.church_id == church_id,
        ChurchInvitation.email == email,
        ChurchInvitation.accepted_at.is_(None),
        ChurchInvitation.revoked_at.is_(None),
        ChurchInvitation.expires_at > now,
    ).first()
    if existing_invitation:
        raise HTTPException(status_code=409, detail="A pending invitation already exists for this email")

    token = secrets.token_urlsafe(32)
    invitation = ChurchInvitation(
        church_id=church_id,
        email=email,
        full_name=full_name,
        role=body.role,
        token_hash=hashlib.sha256(token.encode()).hexdigest(),
        created_by_user_id=user.id,
        created_at=now,
        expires_at=now + timedelta(days=7),
    )
    db.add(invitation)
    db.commit()
    db.refresh(invitation)
    return UserInvitationCreated(
        id=invitation.id,
        church_id=invitation.church_id,
        email=invitation.email,
        full_name=invitation.full_name,
        role=invitation.role,
        created_at=invitation.created_at,
        expires_at=invitation.expires_at,
        token=token,
    )


@users_router.delete("/invitations/{invitation_id}", status_code=204)
def revoke_invitation(
    invitation_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if user.role not in (UserRole.CHURCH_ADMIN, UserRole.SYSTEM_ADMIN):
        raise HTTPException(status_code=403, detail="Church administrator only")
    church_id = get_church_id(user, db)
    invitation = db.query(ChurchInvitation).filter(
        ChurchInvitation.id == invitation_id,
        ChurchInvitation.church_id == church_id,
        ChurchInvitation.accepted_at.is_(None),
        ChurchInvitation.revoked_at.is_(None),
    ).first()
    if not invitation:
        raise HTTPException(status_code=404, detail="Pending invitation not found")
    invitation.revoked_at = datetime.utcnow()
    db.commit()


@users_router.get("", response_model=list[UserRead])
def list_users(
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    if user.role not in (UserRole.CHURCH_ADMIN, UserRole.SYSTEM_ADMIN):
        raise HTTPException(status_code=403, detail="Church administrator only")
    church_id = get_church_id(user, db)
    return db.query(User).filter(User.church_id == church_id).all()


@users_router.post("", response_model=UserRead, status_code=201)
def create_user(
    body: UserCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if body.role not in UserRole.CHURCH_ROLES:
        raise HTTPException(status_code=400, detail=f"Invalid role. Allowed: {UserRole.CHURCH_ROLES}")
    is_member = body.role == UserRole.MEMBER
    if user.role not in (UserRole.CHURCH_ADMIN, UserRole.SYSTEM_ADMIN) and not (
        is_member and user.role in (UserRole.PASTOR, UserRole.SECRETARY)
    ):
        raise HTTPException(status_code=403, detail="Insufficient permissions")
    if not is_member and user.role not in (UserRole.CHURCH_ADMIN, UserRole.SYSTEM_ADMIN):
        raise HTTPException(status_code=403, detail="Only a church administrator can create staff accounts")

    church_id = get_church_id(user, db)
    if is_member:
        if not body.member_id:
            raise HTTPException(status_code=400, detail="member_id is required for member accounts")
        member = db.get(Member, body.member_id)
        if not member or member.church_id != church_id:
            raise HTTPException(status_code=404, detail="Member not found")
        existing = db.query(User).filter(User.member_id == member.id).first()
        if existing:
            raise HTTPException(status_code=409, detail="This member already has a portal account")
    elif body.member_id:
        raise HTTPException(status_code=400, detail="member_id is only valid for member accounts")

    email = body.email or f"{body.username}@members.local"
    if db.query(User).filter((User.username == body.username) | (User.email == email)).first():
        raise HTTPException(status_code=409, detail="Username or email already exists")
    new_user = User(
        church_id=church_id,
        username=body.username,
        email=email,
        full_name=body.full_name or (member.full_name if is_member else body.username),
        hashed_password=hash_password(body.password),
        role=body.role,
        member_id=body.member_id,
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user
