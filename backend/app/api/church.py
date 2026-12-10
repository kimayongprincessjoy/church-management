import hashlib
import secrets

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from ..core.deps import get_current_user, get_church_id
from ..database import get_db
from ..models import Church, User, UserRole
from ..schemas import ChurchInviteCode, ChurchOption, ChurchRead, ChurchSetup, SystemChurchCreate
from ..services.churches import create_church_with_admin

router = APIRouter(prefix="/api/church", tags=["church"])


@router.get("/status")
def setup_status(db: Session = Depends(get_db)):
    """Public: whether initial church setup has been completed."""
    return {"configured": db.query(Church).count() > 0}


@router.get("/options", response_model=list[ChurchOption])
def church_options(
    q: str | None = Query(default=None, min_length=2, max_length=100),
    db: Session = Depends(get_db),
):
    """Search public church names without exposing the full church directory."""
    query = q.strip() if q else ""
    if len(query) < 2:
        return []
    return [
        {"id": church.id, "name": church.name}
        for church in (
            db.query(Church)
            .filter(Church.is_public.is_(True), Church.name.ilike(f"%{query}%"))
            .order_by(Church.name)
            .limit(20)
            .all()
        )
    ]


@router.get("", response_model=ChurchRead | None)
def get_church(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    church_id = get_church_id(user, db)
    return db.get(Church, church_id)


@router.put("", response_model=ChurchRead)
def update_church(
    body: ChurchRead,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if user.role not in (
        UserRole.CHURCH_ADMIN, UserRole.SYSTEM_ADMIN, UserRole.PASTOR, UserRole.SECRETARY,
    ):
        raise HTTPException(status_code=403, detail="Insufficient permissions")
    church_id = get_church_id(user, db)
    church = db.get(Church, church_id)
    if not church:
        raise HTTPException(status_code=404, detail="Church not found")
    if (
        body.is_public != church.is_public
        and user.role not in (UserRole.CHURCH_ADMIN, UserRole.SYSTEM_ADMIN)
    ):
        raise HTTPException(status_code=403, detail="Church administrator only")
    for field, value in body.model_dump().items():
        if field != "id":
            setattr(church, field, value)
    db.commit()
    db.refresh(church)
    return church


@router.post("/invite-code", response_model=ChurchInviteCode)
def rotate_invite_code(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if user.role not in (UserRole.CHURCH_ADMIN, UserRole.SYSTEM_ADMIN):
        raise HTTPException(status_code=403, detail="Church administrator only")
    church_id = get_church_id(user, db)
    church = db.get(Church, church_id)
    if not church:
        raise HTTPException(status_code=404, detail="Church not found")

    code = secrets.token_hex(8).upper()
    church.invite_code_hash = hashlib.sha256(code.encode()).hexdigest()
    db.commit()
    return {"code": code}


@router.post("/setup", response_model=ChurchRead, status_code=201)
def church_setup(body: ChurchSetup, db: Session = Depends(get_db)):
    """Initial setup: creates the first church plus its church administrator."""
    if db.query(Church).count() > 0:
        raise HTTPException(status_code=409, detail="Church is already set up")
    if db.query(User).filter(User.role == UserRole.SYSTEM_ADMIN).first():
        raise HTTPException(status_code=403, detail="Create churches from the system console")
    return create_church_with_admin(body, db)


@router.post("/register", response_model=ChurchRead, status_code=201)
def register_church(body: SystemChurchCreate, db: Session = Depends(get_db)):
    """Public self-service registration for a church and its first administrator."""
    return create_church_with_admin(body, db)
