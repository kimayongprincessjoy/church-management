from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func
from sqlalchemy.orm import Session

from ..core.deps import get_church_id, get_current_user
from ..database import get_db
from ..models import (
    Attendance, ChurchEvent, EventStatus, Member, MinistryMember,
    User, UserRole,
)
from ..schemas import (
    EventRead, MemberProfileUpdate, MinistryRead, PortalAttendanceItem,
    PortalAttendanceStats, PortalHome, PortalMemberRead,
)

router = APIRouter(prefix="/api/me", tags=["member-portal"])


def _portal_member(user: User, db: Session) -> Member:
    if user.role != UserRole.MEMBER or not user.member_id:
        raise HTTPException(status_code=403, detail="Member portal access only")
    member = db.get(Member, user.member_id)
    if not member or member.church_id != get_church_id(user, db):
        raise HTTPException(status_code=404, detail="Member profile not found")
    return member


def _member_read(m: Member) -> PortalMemberRead:
    data = {c: getattr(m, c) for c in PortalMemberRead.model_fields if c != "full_name" and hasattr(m, c)}
    data["full_name"] = m.full_name
    return PortalMemberRead(**data)


def _event_read(e: ChurchEvent) -> EventRead:
    data = {c: getattr(e, c) for c in EventRead.model_fields if c != "attendance_summary" and hasattr(e, c)}
    return EventRead(**data, attendance_summary={})


def _attendance_stats(db: Session, church_id: int, member_id: int) -> PortalAttendanceStats:
    now = datetime.utcnow()
    month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    rows = (
        db.query(Attendance.status, func.count(Attendance.id))
        .join(ChurchEvent, Attendance.event_id == ChurchEvent.id)
        .filter(
            Attendance.church_id == church_id,
            Attendance.member_id == member_id,
            ChurchEvent.start_at >= month_start,
        )
        .group_by(Attendance.status)
        .all()
    )
    counts = {s: 0 for s in ("present", "absent", "late", "excused")}
    for status_val, count in rows:
        if status_val in counts:
            counts[status_val] = count
    total = sum(counts.values())
    percent = round(counts["present"] / total * 100, 1) if total else 0.0
    return PortalAttendanceStats(month_percent=percent, total=total, **counts)


@router.get("", response_model=PortalHome)
def portal_home(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    member = _portal_member(user, db)
    church_id = get_church_id(user, db)

    upcoming = (
        db.query(ChurchEvent)
        .filter(
            ChurchEvent.church_id == church_id,
            ChurchEvent.status == EventStatus.SCHEDULED,
            ChurchEvent.start_at >= datetime.utcnow(),
        )
        .order_by(ChurchEvent.start_at)
        .limit(10)
        .all()
    )

    links = (
        db.query(MinistryMember)
        .filter(MinistryMember.member_id == member.id)
        .all()
    )
    ministries = []
    for link in links:
        m = link.ministry
        if m and m.church_id == church_id:
            member_count = (
                db.query(func.count(MinistryMember.id))
                .filter(MinistryMember.ministry_id == m.id)
                .scalar() or 0
            )
            ministries.append(MinistryRead(
                id=m.id, church_id=m.church_id, name=m.name, description=m.description,
                leader_id=m.leader_id, schedule_info=m.schedule_info, is_active=m.is_active,
                member_count=member_count,
            ))

    return PortalHome(
        member=_member_read(member),
        username=user.username,
        upcoming_events=[_event_read(e) for e in upcoming],
        ministries=ministries,
        attendance_stats=_attendance_stats(db, church_id, member.id),
    )


@router.put("", response_model=PortalMemberRead)
def update_profile(
    body: MemberProfileUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    member = _portal_member(user, db)
    for field, value in body.model_dump(exclude_unset=True).items():
        setattr(member, field, value)
    db.commit()
    db.refresh(member)
    return _member_read(member)


@router.get("/events", response_model=list[EventRead])
def portal_events(
    start: datetime | None = None,
    end: datetime | None = None,
    upcoming: bool = False,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _portal_member(user, db)
    church_id = get_church_id(user, db)
    q = db.query(ChurchEvent).filter(ChurchEvent.church_id == church_id)
    now = datetime.utcnow()
    if upcoming:
        q = q.filter(ChurchEvent.start_at >= now, ChurchEvent.status == EventStatus.SCHEDULED)
    if start:
        q = q.filter(ChurchEvent.start_at >= start)
    if end:
        q = q.filter(ChurchEvent.start_at <= end)
    return [_event_read(e) for e in q.order_by(ChurchEvent.start_at).all()]


@router.get("/attendance", response_model=list[PortalAttendanceItem])
def portal_attendance(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    member = _portal_member(user, db)
    church_id = get_church_id(user, db)
    rows = (
        db.query(Attendance, ChurchEvent)
        .join(ChurchEvent, Attendance.event_id == ChurchEvent.id)
        .filter(Attendance.church_id == church_id, Attendance.member_id == member.id)
        .order_by(ChurchEvent.start_at.desc())
        .all()
    )
    return [
        PortalAttendanceItem(
            id=a.id, event_id=a.event_id, event_title=e.title,
            event_start=e.start_at, status=a.status,
            checked_at=a.checked_at, remarks=a.remarks,
        )
        for a, e in rows
    ]


@router.get("/attendance/stats", response_model=PortalAttendanceStats)
def portal_attendance_stats(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    member = _portal_member(user, db)
    return _attendance_stats(db, get_church_id(user, db), member.id)
