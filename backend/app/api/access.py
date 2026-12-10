import json

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from ..core.deps import get_church_id, get_current_user
from ..database import get_db
from ..models import Church, SystemSetting, User, UserRole

router = APIRouter(prefix="/api/access", tags=["access"])

AREAS = [
    "dashboard", "members", "events", "attendance", "ministries",
    "schedules", "reports", "church_settings", "user_accounts", "roles_access",
]

# Role groups shown in the matrix. pastor/secretary/ministry_leader map to "admin".
GROUPS = ["admin", "attendance_checker"]  # church and system admins always have full access

DEFAULT_MATRIX = {
    "dashboard": {"admin": True, "attendance_checker": False},
    "members": {"admin": True, "attendance_checker": False},
    "events": {"admin": True, "attendance_checker": True},
    "attendance": {"admin": True, "attendance_checker": True},
    "ministries": {"admin": True, "attendance_checker": False},
    "schedules": {"admin": True, "attendance_checker": False},
    "reports": {"admin": True, "attendance_checker": False},
    "church_settings": {"admin": False, "attendance_checker": False},
    "user_accounts": {"admin": False, "attendance_checker": False},
    "roles_access": {"admin": False, "attendance_checker": False},
}

SETTING_KEY = "role_access"


def setting_key(church_id: int) -> str:
    return f"{SETTING_KEY}:{church_id}"


def role_group(role: str) -> str | None:
    if role in (UserRole.CHURCH_ADMIN, UserRole.SYSTEM_ADMIN):
        return role
    if role == UserRole.ATTENDANCE_CHECKER:
        return "attendance_checker"
    if role in (UserRole.PASTOR, UserRole.SECRETARY, UserRole.MINISTRY_LEADER):
        return "admin"
    return None


def load_matrix(db: Session, church_id: int) -> dict:
    row = db.get(SystemSetting, setting_key(church_id))
    if not row:
        first_church = db.query(Church.id).order_by(Church.id).first()
        if first_church and first_church[0] == church_id:
            row = db.get(SystemSetting, SETTING_KEY)
    if not row:
        return {a: dict(DEFAULT_MATRIX[a]) for a in AREAS}
    try:
        data = json.loads(row.value)
    except json.JSONDecodeError:
        return {a: dict(DEFAULT_MATRIX[a]) for a in AREAS}
    matrix = {}
    for area in AREAS:
        entry = data.get(area, {})
        matrix[area] = {g: bool(entry.get(g, DEFAULT_MATRIX[area][g])) for g in GROUPS}
    return matrix


def can_access(db: Session, role: str, area: str, church_id: int) -> bool:
    group = role_group(role)
    if group in (UserRole.CHURCH_ADMIN, UserRole.SYSTEM_ADMIN):
        return True
    if group is None or area not in AREAS:
        return False
    return load_matrix(db, church_id).get(area, {}).get(group, False)


class AccessMatrix(BaseModel):
    areas: list[str]
    groups: list[str]
    matrix: dict[str, dict[str, bool]]


@router.get("", response_model=AccessMatrix)
def get_matrix(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    church_id = get_church_id(user, db)
    return AccessMatrix(areas=AREAS, groups=GROUPS, matrix=load_matrix(db, church_id))


@router.put("", response_model=AccessMatrix)
def save_matrix(
    matrix: dict[str, dict[str, bool]],
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if user.role not in (UserRole.CHURCH_ADMIN, UserRole.SYSTEM_ADMIN):
        raise HTTPException(status_code=403, detail="Church administrator only")
    church_id = get_church_id(user, db)
    clean = {}
    for area in AREAS:
        entry = matrix.get(area, {})
        clean[area] = {g: bool(entry.get(g, False)) for g in GROUPS}
    key = setting_key(church_id)
    row = db.get(SystemSetting, key)
    if row:
        row.value = json.dumps(clean)
    else:
        db.add(SystemSetting(key=key, value=json.dumps(clean)))
    db.commit()
    return AccessMatrix(areas=AREAS, groups=GROUPS, matrix=clean)
