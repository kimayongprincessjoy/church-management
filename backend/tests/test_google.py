from jose import jwt

from app.api import auth as auth_module
from app.config import settings
from app.models import Church, User


class FakeResponse:
    status_code = 200

    def __init__(self, claims):
        self._claims = claims

    def json(self):
        return {"id_token": jwt.encode(self._claims, "irrelevant", algorithm="HS256")}


def _patch_google(monkeypatch, email, verified=True, aud="test-client"):
    monkeypatch.setattr(settings, "google_client_id", "test-client")
    monkeypatch.setattr(settings, "google_client_secret", "test-secret")
    claims = {
        "iss": "https://accounts.google.com", "aud": aud,
        "email": email, "email_verified": verified, "name": "Gina Google",
    }
    monkeypatch.setattr(auth_module.httpx, "post", lambda *a, **k: FakeResponse(claims))


BODY = {"code": "c", "code_verifier": "v", "redirect_uri": "http://127.0.0.1:5555"}


def test_google_not_configured(client, monkeypatch):
    monkeypatch.setattr(settings, "google_client_id", "")
    assert client.post("/api/auth/google", json=BODY).status_code == 503


def test_google_login_existing_user(client, admin_token, db_session, monkeypatch):
    user = db_session.query(User).first()
    _patch_google(monkeypatch, user.email.upper())
    res = client.post("/api/auth/google", json=BODY)
    assert res.status_code == 200
    assert res.json()["access_token"]
    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {res.json()['access_token']}"})
    assert me.json()["id"] == user.id


def test_google_rejects_wrong_audience_and_unverified(client, monkeypatch):
    _patch_google(monkeypatch, "a@example.com", aud="someone-else")
    assert client.post("/api/auth/google", json=BODY).status_code == 401
    _patch_google(monkeypatch, "a@example.com", verified=False)
    assert client.post("/api/auth/google", json=BODY).status_code == 401


def test_google_signup_flow(client, setup_church, db_session, monkeypatch):
    church = db_session.query(Church).first()
    church.is_public = True
    db_session.commit()
    _patch_google(monkeypatch, "gina@example.com")
    first = client.post("/api/auth/google", json=BODY).json()
    assert first["needs_signup"] and first["email"] == "gina@example.com" and not first["access_token"]

    bad = client.post("/api/auth/register", json={
        "full_name": "Gina", "google_signup_token": "garbage", "church_id": church.id})
    assert bad.status_code == 400

    done = client.post("/api/auth/register", json={
        "full_name": first["full_name"], "google_signup_token": first["signup_token"],
        "church_id": church.id})
    assert done.status_code == 201
    created = db_session.query(User).filter(User.email == "gina@example.com").one()
    assert created.role == "member" and created.username

    again = client.post("/api/auth/google", json=BODY).json()
    assert again["access_token"] and not again["needs_signup"]


def test_register_still_requires_password(client, setup_church, db_session):
    church = db_session.query(Church).first()
    church.is_public = True
    db_session.commit()
    res = client.post("/api/auth/register", json={
        "full_name": "No Pass", "username": "nopass", "church_id": church.id})
    assert res.status_code == 422
