
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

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

    yield

    logger.info("Church Management API shutting down")


def _migrate_columns():
    """Add columns introduced after the initial schema to existing databases."""
    from sqlalchemy import inspect, text

    insp = inspect(engine)
    migrations = [
        ("users", "member_id", "ALTER TABLE users ADD COLUMN member_id INTEGER"),
        ("members", "email", "ALTER TABLE members ADD COLUMN email VARCHAR(200)"),
    ]
    with engine.begin() as conn:
        for table, column, ddl in migrations:
            if table in insp.get_table_names():
                cols = {c["name"] for c in insp.get_columns(table)}
                if column not in cols:
                    conn.execute(text(ddl))


# Initialize FastAPI application
app = FastAPI(
    title=settings.app_name,
    version="1.0.0",
    lifespan=lifespan,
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
