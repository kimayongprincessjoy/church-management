from datetime import datetime, timedelta
from io import BytesIO

from PIL import Image
from app.core.security import hash_password
from app.models import Church, ChurchInvitation, Member, User, UserRole


def test_health(client):
    assert client.get("/api/health").json()["status"] == "ok"


def test_setup_creates_church_and_admin(client):
    payload = {
        "name": "Test Church", "email": "t@t.org",
        "admin_username": "boss", "admin_email": "boss@t.org",
        "admin_password": "password123", "admin_full_name": "Boss",
    }
    resp = client.post("/api/church/setup", json=payload)
    assert resp.status_code == 201
    # second setup is rejected
    assert client.post("/api/church/setup", json=payload).status_code == 409


def test_public_church_registration_creates_church_and_admin(client, setup_church):
    payload = {
        "name": "Hope Chapel",
        "email": "office@hope.example",
        "admin_username": "hope_admin",
        "admin_email": "admin@hope.example",
        "admin_password": "hopepassword123",
        "admin_full_name": "Hope Admin",
    }
    registered = client.post("/api/church/register", json=payload)
    assert registered.status_code == 201, registered.text
    church = registered.json()
    assert church["name"] == "Hope Chapel"
    assert church["is_public"] is True

    login = client.post(
        "/api/auth/login/json",
        json={"username": "hope_admin", "password": "hopepassword123"},
    )
    assert login.status_code == 200
    headers = {"Authorization": f"Bearer {login.json()['access_token']}"}
    assert client.get("/api/church", headers=headers).json()["id"] == church["id"]
    assert client.post("/api/church/register", json=payload).status_code == 409


def test_member_signup_search_hides_private_church_and_allows_invite_code(
    client, setup_church, db_session
):
    registration = client.post(
        "/api/church/register",
        json={
            "name": "Private Hope Chapel",
            "admin_username": "private_admin",
            "admin_email": "private-admin@example.org",
            "admin_password": "privatepassword123",
            "admin_full_name": "Private Admin",
            "is_public": False,
        },
    )
    assert registration.status_code == 201
    church_id = registration.json()["id"]

    church_admin_login = client.post(
        "/api/auth/login/json",
        json={"username": "private_admin", "password": "privatepassword123"},
    )
    headers = {"Authorization": f"Bearer {church_admin_login.json()['access_token']}"}
    assert db_session.get(Church, church_id).is_public is False

    assert client.get("/api/church/options").json() == []
    assert client.get("/api/church/options", params={"q": "Private Hope"}).json() == []
    assert [option["name"] for option in client.get(
        "/api/church/options", params={"q": "Grace"}
    ).json()] == ["Grace Community Church"]

    invite = client.post("/api/church/invite-code", headers=headers)
    assert invite.status_code == 200
    code = invite.json()["code"]
    assert db_session.get(Church, church_id).invite_code_hash != code
    rotated = client.post("/api/church/invite-code", headers=headers)
    assert rotated.status_code == 200
    assert rotated.json()["code"] != code

    hidden_by_id = client.post(
        "/api/auth/register",
        json={
            "full_name": "New Member",
            "username": "new_member",
            "password": "memberpassword123",
            "church_id": church_id,
        },
    )
    assert hidden_by_id.status_code == 404

    joined_by_code = client.post(
        "/api/auth/register",
        json={
            "full_name": "New Member",
            "username": "new_member",
            "password": "memberpassword123",
            "church_invite_code": code.lower(),
        },
    )
    assert joined_by_code.status_code == 404
    joined_by_code = client.post(
        "/api/auth/register",
        json={
            "full_name": "New Member",
            "username": "new_member",
            "password": "memberpassword123",
            "church_invite_code": rotated.json()["code"].lower(),
        },
    )
    assert joined_by_code.status_code == 201
    member = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {joined_by_code.json()['access_token']}"},
    )
    assert member.json()["church_id"] == church_id


def test_non_admin_cannot_change_church_search_visibility(client, admin_token, db_session):
    church = db_session.query(Church).first()
    pastor = User(
        church_id=church.id,
        username="church_pastor",
        email="pastor@example.org",
        full_name="Church Pastor",
        hashed_password=hash_password("password123"),
        role=UserRole.PASTOR,
    )
    db_session.add(pastor)
    db_session.commit()
    login = client.post(
        "/api/auth/login/json",
        json={"username": "church_pastor", "password": "password123"},
    )
    pastor_headers = {"Authorization": f"Bearer {login.json()['access_token']}"}

    church_settings = client.get("/api/church", headers=admin_token).json()
    church_settings["is_public"] = not church_settings["is_public"]
    response = client.put("/api/church", headers=pastor_headers, json=church_settings)
    assert response.status_code == 403


def test_login_and_me(client, admin_token):
    me = client.get("/api/auth/me", headers=admin_token)
    assert me.status_code == 200
    assert me.json()["username"] == "admin"
    assert me.json()["role"] == "church_admin"


def test_invitation_link_acceptance_and_revocation(
    client, setup_church, admin_token, db_session
):
    created = client.post(
        "/api/users/invitations",
        headers=admin_token,
        json={
            "email": "new.staff@example.org",
            "full_name": "New Staff",
            "role": "secretary",
        },
    )
    assert created.status_code == 201, created.text
    invitation = created.json()
    token = invitation["token"]
    assert len(token) >= 20
    assert "token_hash" not in invitation

    pending = client.get("/api/users/invitations", headers=admin_token)
    assert pending.status_code == 200
    assert [item["id"] for item in pending.json()] == [invitation["id"]]

    details = client.get(f"/api/auth/invitations/{token}")
    assert details.status_code == 200
    assert details.json()["church_name"] == setup_church["name"]
    accepted = client.post(
        "/api/auth/invitations/accept",
        json={"token": token, "username": "new_staff", "password": "staffpassword123"},
    )
    assert accepted.status_code == 201
    login = client.post(
        "/api/auth/login/json",
        json={"username": "new_staff", "password": "staffpassword123"},
    )
    assert login.status_code == 200
    staff_headers = {"Authorization": f"Bearer {login.json()['access_token']}"}
    assert client.get("/api/auth/me", headers=staff_headers).json()["role"] == "secretary"
    assert client.get(f"/api/auth/invitations/{token}").status_code == 410
    assert client.post(
        "/api/auth/invitations/accept",
        json={"token": token, "username": "another_user", "password": "staffpassword123"},
    ).status_code == 410

    revoked = client.post(
        "/api/users/invitations",
        headers=admin_token,
        json={
            "email": "revoked.staff@example.org",
            "full_name": "Revoked Staff",
            "role": "pastor",
        },
    )
    assert revoked.status_code == 201
    revoke_response = client.delete(
        f"/api/users/invitations/{revoked.json()['id']}",
        headers=admin_token,
    )
    assert revoke_response.status_code == 204
    assert client.get(f"/api/auth/invitations/{revoked.json()['token']}").status_code == 410

    expired = client.post(
        "/api/users/invitations",
        headers=admin_token,
        json={
            "email": "expired.staff@example.org",
            "full_name": "Expired Staff",
            "role": "secretary",
        },
    )
    assert expired.status_code == 201
    expired_record = db_session.get(ChurchInvitation, expired.json()["id"])
    expired_record.expires_at = datetime.utcnow() - timedelta(days=1)
    db_session.commit()
    assert client.get(f"/api/auth/invitations/{expired.json()['token']}").status_code == 410


def test_system_overview_reports_admins_invitations_and_member_activity(
    client, setup_church, admin_token, db_session
):
    db_session.add(Church(name="No Admin Church", is_public=True))
    db_session.add(
        Member(
            church_id=setup_church["id"],
            first_name="Recent",
            last_name="Member",
            created_at=datetime.utcnow(),
        )
    )
    db_session.add(
        User(
            church_id=None,
            username="platform",
            email="platform@example.org",
            full_name="Platform Admin",
            hashed_password=hash_password("password123"),
            role=UserRole.SYSTEM_ADMIN,
        )
    )
    db_session.commit()
    invitation = client.post(
        "/api/users/invitations",
        headers=admin_token,
        json={
            "email": "pending.staff@example.org",
            "full_name": "Pending Staff",
            "role": "pastor",
        },
    )
    assert invitation.status_code == 201

    login = client.post(
        "/api/auth/login/json",
        json={"username": "platform", "password": "password123"},
    )
    headers = {"Authorization": f"Bearer {login.json()['access_token']}"}
    overview = client.get("/api/system/overview", headers=headers)
    assert overview.status_code == 200, overview.text
    data = overview.json()
    assert data["churches_without_admin"] == [
        {"id": db_session.query(Church).filter_by(name="No Admin Church").one().id, "name": "No Admin Church"}
    ]
    assert [item["email"] for item in data["pending_invitations"]] == ["pending.staff@example.org"]
    assert data["recent_activity"][0]["message"] == "Grace Community Church added 1 member"
    assert client.get("/api/system/overview", headers=admin_token).status_code == 403


def test_system_admin_can_manage_selected_churches_without_cross_tenant_leaks(
    client, setup_church, admin_token, db_session
):
    system_admin = User(
        church_id=None,
        username="platform",
        email="platform@example.org",
        full_name="Platform Admin",
        hashed_password=hash_password("password123"),
        role=UserRole.SYSTEM_ADMIN,
    )
    db_session.add(system_admin)
    db_session.commit()
    login = client.post(
        "/api/auth/login/json",
        json={"username": "platform", "password": "password123"},
    )
    assert login.status_code == 200
    headers = {"Authorization": f"Bearer {login.json()['access_token']}"}

    assert client.get("/api/system/churches", headers=admin_token).status_code == 403
    first_church_id = setup_church["id"]
    directory = client.get("/api/system/churches", headers=headers)
    assert directory.status_code == 200
    assert len(directory.json()) == 1

    created = client.post(
        "/api/system/churches",
        headers=headers,
        json={
            "name": "Hope Chapel",
            "admin_username": "hope_admin",
            "admin_email": "hope@example.org",
            "admin_password": "password123",
            "admin_full_name": "Hope Administrator",
        },
    )
    assert created.status_code == 201, created.text
    second_church_id = created.json()["id"]
    updated = client.put(
        f"/api/system/churches/{second_church_id}",
        headers=headers,
        json={"name": "Hope Chapel Updated"},
    )
    assert updated.status_code == 200
    assert updated.json()["name"] == "Hope Chapel Updated"

    assert client.get("/api/members", headers=headers).status_code == 400
    first_context = {**headers, "X-Church-ID": str(first_church_id)}
    second_context = {**headers, "X-Church-ID": str(second_church_id)}
    first_member = client.post(
        "/api/members", headers=first_context, json={"first_name": "First"}
    )
    second_member = client.post(
        "/api/members", headers=second_context, json={"first_name": "Second"}
    )
    assert first_member.status_code == 201
    assert second_member.status_code == 201
    assert [m["first_name"] for m in client.get("/api/members", headers=first_context).json()] == ["First"]
    assert [m["first_name"] for m in client.get("/api/members", headers=second_context).json()] == ["Second"]
    own_members = client.get("/api/members", headers=admin_token).json()
    assert [member["first_name"] for member in own_members] == ["First"]
    spoofed_members = client.get(
        "/api/members",
        headers={**admin_token, "X-Church-ID": str(second_church_id)},
    ).json()
    assert [member["first_name"] for member in spoofed_members] == ["First"]

    assert client.post(
        "/api/auth/register",
        json={
            "full_name": "Portal Member",
            "username": "portal_member",
            "password": "password123",
        },
    ).status_code == 400
    signup = client.post(
        "/api/auth/register",
        json={
            "full_name": "Portal Member",
            "username": "portal_member",
            "password": "password123",
            "church_id": second_church_id,
        },
    )
    assert signup.status_code == 201
    member_me = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {signup.json()['access_token']}"},
    )
    assert member_me.json()["church_id"] == second_church_id
    db_session.get(Church, second_church_id).is_public = False
    db_session.commit()
    privacy_preserved = client.put(
        f"/api/system/churches/{second_church_id}",
        headers=headers,
        json={"name": "Hope Chapel Updated"},
    )
    assert privacy_preserved.json()["is_public"] is False


def test_public_setup_is_closed_after_system_admin_bootstrap(client, db_session):
    db_session.add(
        User(
            church_id=None,
            username="platform",
            email="platform@example.org",
            full_name="Platform Admin",
            hashed_password=hash_password("password123"),
            role=UserRole.SYSTEM_ADMIN,
        )
    )
    db_session.commit()
    payload = {
        "name": "Unclaimed Church",
        "admin_username": "owner",
        "admin_email": "owner@example.org",
        "admin_password": "password123",
        "admin_full_name": "Church Owner",
    }
    response = client.post(
        "/api/church/setup",
        json=payload,
    )
    assert response.status_code == 403
    assert client.post("/api/church/register", json=payload).status_code == 201


def test_protected_route_requires_auth(client):
    assert client.get("/api/members").status_code == 401


def test_member_crud(client, admin_token):
    h = admin_token
    resp = client.post("/api/members", headers=h, json={
        "first_name": "John", "last_name": "Doe", "category": "youth",
        "phone": "0801", "status": "active",
    })
    assert resp.status_code == 201, resp.text
    member = resp.json()
    assert member["full_name"] == "John Doe"
    assert member["qr_token"]

    mid = member["id"]
    resp = client.put(f"/api/members/{mid}", headers=h, json={"first_name": "Johnny"})
    assert resp.status_code == 200
    assert resp.json()["first_name"] == "Johnny"

    resp = client.get("/api/members?search=Doe", headers=h)
    assert resp.status_code == 200
    assert len(resp.json()) == 1

    # invalid category rejected
    resp = client.post("/api/members", headers=h, json={"first_name": "X", "category": "bogus"})
    assert resp.status_code == 400


def test_event_and_attendance_flow(client, admin_token):
    h = admin_token
    member = client.post("/api/members", headers=h, json={
        "first_name": "Jane", "last_name": "Smith",
    }).json()
    start = (datetime.utcnow() + timedelta(days=1)).isoformat()
    event = client.post("/api/events", headers=h, json={
        "title": "Sunday Service", "category": "worship",
        "start_at": start, "venue": "Main Hall",
    }).json()
    assert event["id"]

    # manual attendance mark
    resp = client.post("/api/attendance/mark", headers=h, json={
        "event_id": event["id"], "member": str(member["id"]), "status": "present",
    })
    assert resp.status_code == 201, resp.text

    # QR scan duplicate is rejected
    resp = client.post("/api/attendance/qr-scan", headers=h, json={
        "event_id": event["id"], "member": member["qr_token"], "status": "present",
    })
    assert resp.status_code == 409

    # QR scan by token works for a second member
    member2 = client.post("/api/members", headers=h, json={"first_name": "Bob"}).json()
    resp = client.post("/api/attendance/qr-scan", headers=h, json={
        "event_id": event["id"], "member": member2["qr_token"], "status": "present",
    })
    assert resp.status_code == 201

    summary = client.get(f"/api/attendance/summary/{event['id']}", headers=h).json()
    assert summary["present"] == 2
    assert summary["total"] == 2

    # visitor
    resp = client.post("/api/attendance/visitor", headers=h, json={
        "event_id": event["id"], "visitor_name": "Visitor Vic",
    })
    assert resp.status_code == 201
    summary = client.get(f"/api/attendance/summary/{event['id']}", headers=h).json()
    assert summary["visitors"] == 1


def test_ministry_membership(client, admin_token):
    h = admin_token
    member = client.post("/api/members", headers=h, json={"first_name": "Min", "last_name": "Member"}).json()
    ministry = client.post("/api/ministries", headers=h, json={"name": "Youth Ministry"}).json()
    resp = client.post(f"/api/ministries/{ministry['id']}/members", headers=h, json={
        "member_id": member["id"], "role_in_ministry": "Leader",
    })
    assert resp.status_code == 201
    members = client.get(f"/api/ministries/{ministry['id']}/members", headers=h).json()
    assert members[0]["member_name"] == "Min Member"


def test_schedules_and_occurrences(client, admin_token):
    h = admin_token
    resp = client.post("/api/schedules", headers=h, json={
        "name": "Sunday Worship", "day_of_week": 6, "recurrence": "weekly",
        "start_time": "09:00:00", "location": "Main Hall", "is_active": True,
    })
    assert resp.status_code == 201, resp.text
    occ = client.get("/api/schedules/occurrences?days=14", headers=h).json()
    assert len(occ) >= 2
    assert all(o["name"] == "Sunday Worship" for o in occ)


def test_dashboard_stats(client, admin_token):
    h = admin_token
    client.post("/api/members", headers=h, json={"first_name": "A", "status": "active"})
    stats = client.get("/api/dashboard/stats", headers=h).json()
    assert stats["total_members"] == 1
    assert stats["active_members"] == 1
    assert "attendance_today" in stats


def test_profile_photo_upload_and_removal(client, admin_token, tmp_path, monkeypatch):
    from app.api import auth

    monkeypatch.setattr(auth, "PROFILE_PHOTO_DIR", tmp_path)
    image = BytesIO()
    Image.new("RGB", (20, 20), color="blue").save(image, format="PNG")

    uploaded = client.post(
        "/api/auth/me/profile-photo",
        headers=admin_token,
        files={"file": ("profile.png", image.getvalue(), "image/png")},
    )
    assert uploaded.status_code == 200
    photo_url = uploaded.json()["profile_photo_url"]
    assert photo_url.startswith("/api/uploads/profile-photos/")
    photo_path = tmp_path / photo_url.rsplit("/", 1)[-1]
    assert photo_path.is_file()
    assert Image.open(photo_path).format == "JPEG"

    removed = client.delete("/api/auth/me/profile-photo", headers=admin_token)
    assert removed.status_code == 200
    assert removed.json()["profile_photo_url"] is None
    assert not photo_path.exists()


def test_profile_photo_rejects_non_image_upload(client, admin_token):
    response = client.post(
        "/api/auth/me/profile-photo",
        headers=admin_token,
        files={"file": ("profile.png", b"not an image", "image/png")},
    )
    assert response.status_code == 400
