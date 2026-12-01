import json

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from ..core.deps import get_current_user
from ..database import get_db
from ..models import SystemSetting, User, UserRole

router = APIRouter(prefix="/api/access", tags=["access"])

AREAS = [
    "dashboard", "members", "events", "attendance", "ministries",
    "schedules", "reports", "church_settings", "user_accounts", "roles_access",
]

# Role groups shown in the matrix. pastor/secretary/ministry_leader map to "admin".
GROUPS = ["admin", "attendance_checker"]  # super_admin always has full access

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


def role_group(role: str) -> str | None:
    if role == UserRole.SUPER_ADMIN:
        return "super_admin"
    if role == UserRole.ATTENDANCE_CHECKER:
        return "attendance_checker"
    if role in (UserRole.PASTOR, UserRole.SECRETARY, UserRole.MINISTRY_LEADER):
        return "admin"
    return None


def load_matrix(db: Session) -> dict:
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


def can_access(db: Session, role: str, area: str) -> bool:
    group = role_group(role)
    if group == "super_admin":
        return True
    if group is None or area not in AREAS:
        return False
    return load_matrix(db).get(area, {}).get(group, False)


class AccessMatrix(BaseModel):
    areas: list[str]
    groups: list[str]
    matrix: dict[str, dict[str, bool]]


@router.get("", response_model=AccessMatrix)
def get_matrix(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return AccessMatrix(areas=AREAS, groups=GROUPS, matrix=load_matrix(db))


@router.put("", response_model=AccessMatrix)
def save_matrix(
    matrix: dict[str, dict[str, bool]],
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if user.role != UserRole.SUPER_ADMIN:
        raise HTTPException(status_code=403, detail="Super administrator only")
    clean = {}
    for area in AREAS:
        entry = matrix.get(area, {})
        clean[area] = {g: bool(entry.get(g, False)) for g in GROUPS}
    row = db.get(SystemSetting, SETTING_KEY)
    if row:
        row.value = json.dumps(clean)
    else:
        db.add(SystemSetting(key=SETTING_KEY, value=json.dumps(clean)))
    db.commit()
    return AccessMatrix(areas=AREAS, groups=GROUPS, matrix=clean)
