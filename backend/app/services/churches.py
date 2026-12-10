from fastapi import HTTPException
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from ..core.security import hash_password
from ..models import Church, User, UserRole
from ..schemas import ChurchSetup, SystemChurchCreate


def create_church_with_admin(
    body: ChurchSetup | SystemChurchCreate,
    db: Session,
) -> Church:
    email = str(body.admin_email)
    if db.query(User).filter(
        (User.username == body.admin_username) | (User.email == email)
    ).first():
        raise HTTPException(status_code=409, detail="Admin username or email already exists")

    church_data = body.model_dump(exclude={
        "admin_username", "admin_email", "admin_password", "admin_full_name",
    })
    church = Church(**church_data)
    db.add(church)
    try:
        db.flush()
        db.add(
            User(
                church_id=church.id,
                username=body.admin_username,
                email=email,
                full_name=body.admin_full_name,
                hashed_password=hash_password(body.admin_password),
                role=UserRole.CHURCH_ADMIN,
            )
        )
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(status_code=409, detail="Admin username or email already exists") from exc
    db.refresh(church)
    return church
