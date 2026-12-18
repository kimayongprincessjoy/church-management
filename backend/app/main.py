
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from .api import (
    access,
    attendance,
    auth,
    church,
    dashboard,
    events,
    member,
    members,
    ministries,
    schedules,
    system,
)
from .config import settings
from .database import Base, engine


# Logging configuration
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


# Application lifespan
@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    _migrate_columns()
    logger.info("Database tables ensured")
    bootstrap_system_admin()

    yield

    logger.info("Church Management API shutting down")


def bootstrap_system_admin():
    """Create the first system admin from FIRST_ADMIN_* settings when none exists."""
    from .core.security import hash_password
    from .database import SessionLocal
    from .models import User, UserRole

    username = settings.first_admin_username.strip()
    password = settings.first_admin_password
    if not username or not password:
        return
    if len(password) < 8:
        logger.warning("FIRST_ADMIN_PASSWORD must be at least 8 characters; skipping bootstrap")
        return
    with SessionLocal() as db:
        if db.query(User).filter(User.role == UserRole.SYSTEM_ADMIN).first():
            return
        email = settings.first_admin_email.strip() or f"{username}@example.invalid"
        if db.query(User).filter((User.username == username) | (User.email == email)).first():
            logger.warning("Bootstrap admin username or email already in use; skipping")
            return
        db.add(User(
            church_id=None, username=username, email=email,
            full_name=settings.first_admin_full_name,
            hashed_password=hash_password(password), role=UserRole.SYSTEM_ADMIN,
        ))
        db.commit()
        logger.info("Bootstrap system admin '%s' created", username)


def _migrate_columns():
    """Add columns introduced after the initial schema to existing databases."""
    from sqlalchemy import inspect, text

    insp = inspect(engine)
    migrations = [
        ("users", "member_id", "ALTER TABLE users ADD COLUMN member_id INTEGER"),
        ("users", "profile_photo_url", "ALTER TABLE users ADD COLUMN profile_photo_url VARCHAR(500)"),
        ("members", "email", "ALTER TABLE members ADD COLUMN email VARCHAR(200)"),
        ("churches", "is_public", "ALTER TABLE churches ADD COLUMN is_public BOOLEAN NOT NULL DEFAULT 1"),
        ("churches", "invite_code_hash", "ALTER TABLE churches ADD COLUMN invite_code_hash VARCHAR(64)"),
    ]
    with engine.begin() as conn:
        table_names = set(insp.get_table_names())
        columns_by_table = {}
        for table, column, ddl in migrations:
            if table in table_names:
                columns = columns_by_table.setdefault(
                    table,
                    {c["name"] for c in insp.get_columns(table)},
                )
                if column not in columns:
                    conn.execute(text(ddl))
                    columns.add(column)
        if "users" in insp.get_table_names():
            conn.execute(text(
                "UPDATE users SET role = CASE WHEN church_id IS NULL "
                "THEN 'system_admin' ELSE 'church_admin' END WHERE role = 'super_admin'"
            ))


# Initialize FastAPI application
app = FastAPI(
    title=settings.app_name,
    version="1.0.0",
    lifespan=lifespan,
)

profile_photo_dir = auth.PROFILE_PHOTO_DIR
profile_photo_dir.mkdir(parents=True, exist_ok=True)
app.mount(
    "/api/uploads/profile-photos",
    StaticFiles(directory=profile_photo_dir),
    name="profile-photos",
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Register API routers
app.include_router(auth.router)
app.include_router(auth.users_router)
app.include_router(church.router)
app.include_router(members.router)
app.include_router(ministries.router)
app.include_router(events.router)
app.include_router(schedules.router)
app.include_router(attendance.router)
app.include_router(dashboard.router)
app.include_router(member.router)
app.include_router(access.router)
app.include_router(system.router)


# Root endpoint
@app.get("/")
def root():
    return {
        "message": "Welcome to Church Management System API",
        "status": "running",
        "application": settings.app_name,
    }


# Health check endpoint
@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "message": "Church Management API is healthy",
    }
