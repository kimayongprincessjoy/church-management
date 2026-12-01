import secrets
from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from ..core.deps import get_church_id, get_current_user
from ..core.security import create_access_token, hash_password, verify_password
from ..database import get_db
from ..models import Church, Member, User, UserRole
from ..schemas import (
    ChangePasswordRequest, ChurchRead, ForgotPasswordRequest, LoginRequest,
    RegisterRequest, ResetPasswordRequest, Token, UserCreate, UserRead,
    VerifyOtpRequest,
)
from ..services.email import send_otp_email

# In-memory OTP storage (in production, use Redis or database)
otp_store: dict[str, dict] = {}

router = APIRouter(prefix="/api/auth", tags=["auth"])
users_router = APIRouter(prefix="/api/users", tags=["users"])


def _token_for(user: User) -> Token:
    return Token(access_token=create_access_token(str(user.id), {"role": user.role}))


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


@router.post("/register", response_model=Token, status_code=201)
def register(body: RegisterRequest, db: Session = Depends(get_db)):
    """Public member sign-up: creates a member record plus a portal login."""
    church = db.query(Church).first()
    if not church:
        raise HTTPException(status_code=400, detail="Church is not set up yet")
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


@router.get("/church", response_model=ChurchRead | None)
def current_church(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    church_id = get_church_id(user, db)
    return db.get(Church, church_id)


# ---------- User management (super admin only) ----------

@users_router.get("", response_model=list[UserRead])
def list_users(
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    if user.role != UserRole.SUPER_ADMIN:
        raise HTTPException(status_code=403, detail="Super administrator only")
    return db.query(User).filter(User.church_id == user.church_id).all()


@users_router.post("", response_model=UserRead, status_code=201)
def create_user(
    body: UserCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if body.role not in UserRole.ALL:
        raise HTTPException(status_code=400, detail=f"Invalid role. Allowed: {UserRole.ALL}")
    is_member = body.role == UserRole.MEMBER
    if user.role != UserRole.SUPER_ADMIN and not (is_member and user.role in (UserRole.PASTOR, UserRole.SECRETARY)):
        raise HTTPException(status_code=403, detail="Insufficient permissions")
    if not is_member and user.role != UserRole.SUPER_ADMIN:
        raise HTTPException(status_code=403, detail="Only a super administrator can create staff accounts")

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
