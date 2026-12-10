from datetime import date, datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..core.deps import get_current_user
from ..database import get_db
from ..models import Church, ChurchInvitation, Member, User, UserRole
from ..schemas import (
    ChurchBase, ChurchRead, SystemChurchAlert, SystemChurchCreate,
    SystemChurchSummary, SystemOverviewRead, SystemPendingInvitation,
    SystemRecentActivity,
)
from ..services.churches import create_church_with_admin

router = APIRouter(prefix="/api/system", tags=["system administration"])


def _require_system_admin(user: User):
    if user.role != UserRole.SYSTEM_ADMIN:
        raise HTTPException(status_code=403, detail="System administrator only")


@router.get("/churches", response_model=list[SystemChurchSummary])
def list_churches(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_system_admin(user)
    user_count = select(func.count(User.id)).where(User.church_id == Church.id).scalar_subquery()
    member_count = select(func.count(Member.id)).where(Member.church_id == Church.id).scalar_subquery()
    rows = (
        db.query(Church, user_count.label("user_count"), member_count.label("member_count"))
        .order_by(Church.name)
        .all()
    )
    return [
        SystemChurchSummary(
            **ChurchRead.model_validate(church).model_dump(),
            user_count=church_users,
            member_count=church_members,
        )
        for church, church_users, church_members in rows
    ]


@router.get("/overview", response_model=SystemOverviewRead)
def system_overview(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_system_admin(user)
    now = datetime.utcnow()
    churches = db.query(Church).order_by(Church.name).all()
    active_admin_church_ids = {
        church_id
        for (church_id,) in db.query(User.church_id)
        .filter(
            User.role == UserRole.CHURCH_ADMIN,
            User.is_active.is_(True),
            User.church_id.is_not(None),
        )
        .distinct()
        .all()
    }
    churches_without_admin = [
        SystemChurchAlert(id=church.id, name=church.name)
        for church in churches
        if church.id not in active_admin_church_ids
    ]

    pending_rows = (
        db.query(ChurchInvitation, Church.name)
        .join(Church, Church.id == ChurchInvitation.church_id)
        .filter(
            ChurchInvitation.accepted_at.is_(None),
            ChurchInvitation.revoked_at.is_(None),
            ChurchInvitation.expires_at > now,
        )
        .order_by(ChurchInvitation.created_at.desc())
        .limit(10)
        .all()
    )
    pending_invitations = [
        SystemPendingInvitation(
            id=invitation.id,
            church_name=church_name,
            email=invitation.email,
            full_name=invitation.full_name,
            role=invitation.role,
            created_at=invitation.created_at,
            expires_at=invitation.expires_at,
        )
        for invitation, church_name in pending_rows
    ]

    activity_groups: dict[tuple[int, date], tuple[str, int, datetime]] = {}
    recent_members = (
        db.query(Member, Church.name)
        .join(Church, Church.id == Member.church_id)
        .filter(Member.created_at >= now - timedelta(days=30))
        .order_by(Member.created_at.desc())
        .limit(100)
        .all()
    )
    for member, church_name in recent_members:
        if not member.created_at:
            continue
        key = (member.church_id, member.created_at.date())
        existing = activity_groups.get(key)
        if existing:
            activity_groups[key] = (
                church_name,
                existing[1] + 1,
                max(existing[2], member.created_at),
            )
        else:
            activity_groups[key] = (church_name, 1, member.created_at)
    recent_activity = []
    for (church_id, _), (church_name, count, occurred_at) in sorted(
        activity_groups.items(),
        key=lambda item: item[1][2],
        reverse=True,
    )[:5]:
        recent_activity.append(
            SystemRecentActivity(
                church_id=church_id,
                church_name=church_name,
                message=f"{church_name} added {count} member{'s' if count != 1 else ''}",
                occurred_at=occurred_at,
            )
        )

    return SystemOverviewRead(
        churches_without_admin=churches_without_admin,
        pending_invitations=pending_invitations,
        recent_activity=recent_activity,
    )


@router.post("/churches", response_model=ChurchRead, status_code=201)
def create_church(
    body: SystemChurchCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_system_admin(user)
    return create_church_with_admin(body, db)


@router.put("/churches/{church_id}", response_model=ChurchRead)
def update_church(
    church_id: int,
    body: ChurchBase,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_system_admin(user)
    church = db.get(Church, church_id)
    if not church:
        raise HTTPException(status_code=404, detail="Church not found")
    for field, value in body.model_dump(exclude_unset=True).items():
        setattr(church, field, value)
    db.commit()
    db.refresh(church)
    return church
