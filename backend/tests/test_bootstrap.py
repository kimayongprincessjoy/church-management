from contextlib import contextmanager

from app import database, main
from app.config import settings
from app.core.security import verify_password
from app.models import User, UserRole


def _use_session(monkeypatch, db_session):
    @contextmanager
    def factory():
        yield db_session

    monkeypatch.setattr(database, "SessionLocal", factory)


def test_bootstrap_creates_admin_once(db_session, monkeypatch):
    _use_session(monkeypatch, db_session)
    monkeypatch.setattr(settings, "first_admin_username", "boss")
    monkeypatch.setattr(settings, "first_admin_password", "supersecret1")
    main.bootstrap_system_admin()
    main.bootstrap_system_admin()
    admins = db_session.query(User).filter(User.role == UserRole.SYSTEM_ADMIN).all()
    assert len(admins) == 1
    assert verify_password("supersecret1", admins[0].hashed_password)


def test_bootstrap_skipped_without_settings_or_short_password(db_session, monkeypatch):
    _use_session(monkeypatch, db_session)
    monkeypatch.setattr(settings, "first_admin_username", "boss")
    monkeypatch.setattr(settings, "first_admin_password", "short")
    main.bootstrap_system_admin()
    monkeypatch.setattr(settings, "first_admin_username", "")
    monkeypatch.setattr(settings, "first_admin_password", "supersecret1")
    main.bootstrap_system_admin()
    assert db_session.query(User).count() == 0
