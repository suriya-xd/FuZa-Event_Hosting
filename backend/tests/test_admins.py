from unittest.mock import MagicMock

import pytest
from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)

SUPER_ID = "aaaaaaaa-0000-0000-0000-000000000001"


@pytest.fixture
def sb(monkeypatch):
    mock = MagicMock()
    monkeypatch.setattr("app.api.v1.admins.get_supabase_admin", lambda: mock)
    return mock


def _invite_row(**over):
    row = {
        "id": "inv-1", "email": "jordan.h@fuza.com", "name": "Jordan Henderson", "role": "organizer",
        "token": "fuza_inv_abc", "status": "pending", "invited_by_name": "Suriya",
        "custom_message": None, "expires_at": "2026-12-01T00:00:00+00:00",
        "created_at": "2026-11-01T00:00:00+00:00",
    }
    row.update(over)
    return row


def test_list_admins_reads_roles_from_profiles(sb, act_as):
    act_as(role="super_admin", user_id=SUPER_ID)
    sb.table.return_value.select.return_value.in_.return_value.execute.return_value.data = [
        {"id": "p1", "name": "Head Organizer", "role": "organizer"},  # name no longer implies super admin
    ]
    sb.table.return_value.select.return_value.eq.return_value.order.return_value.execute.return_value.data = [_invite_row()]
    sb.auth.admin.get_user_by_id.return_value.user.email = "o@fuza.com"

    res = client.get("/api/v1/admins")
    assert res.status_code == 200
    data = res.json()
    assert data["admins"][0]["role"] == "organizer"
    assert data["admins"][0]["email"] == "o@fuza.com"
    assert data["invitations"][0]["invite_url"].endswith("/accept-invite?token=fuza_inv_abc")
    sb.table.return_value.select.return_value.in_.assert_called_with("role", ["media_manager", "organizer", "super_admin"])


def test_invite_records_the_inviter(sb, act_as):
    act_as(role="super_admin", user_id=SUPER_ID)
    sb.table.return_value.select.return_value.eq.return_value.limit.return_value.execute.return_value.data = [{"name": "Suriya"}]
    sb.table.return_value.insert.return_value.execute.return_value.data = [_invite_row()]

    res = client.post("/api/v1/admins/invite", json={"name": "Jordan Henderson", "email": "Jordan.H@fuza.com", "role": "organizer"})
    assert res.status_code == 201
    inserted = sb.table.return_value.insert.call_args[0][0]
    assert inserted["invited_by"] == SUPER_ID
    assert inserted["invited_by_name"] == "Suriya"
    assert inserted["email"] == "jordan.h@fuza.com"


def test_invite_rejects_unknown_role(sb, act_as):
    act_as(role="super_admin")
    res = client.post("/api/v1/admins/invite", json={"name": "X", "email": "x@fuza.com", "role": "admin"})
    assert res.status_code == 422


def test_role_update_writes_profile(sb, act_as):
    act_as(role="super_admin", user_id=SUPER_ID)
    sb.table.return_value.update.return_value.eq.return_value.execute.return_value.data = [{"id": "p1"}]
    res = client.patch("/api/v1/admins/p1/role", json={"role": "media_manager"})
    assert res.status_code == 200
    sb.table.return_value.update.assert_called_with({"role": "media_manager"})


def test_super_admin_cannot_change_own_role(sb, act_as):
    act_as(role="super_admin", user_id=SUPER_ID)
    assert client.patch(f"/api/v1/admins/{SUPER_ID}/role", json={"role": "user"}).status_code == 400
    assert client.delete(f"/api/v1/admins/{SUPER_ID}").status_code == 400


def test_accept_invite_passes_caller_identity(sb, act_as):
    act_as(role="user", user_id="u-9", email="jordan.h@fuza.com")
    sb.rpc.return_value.execute.return_value.data = "organizer"
    res = client.post("/api/v1/admins/invite/fuza_inv_abc/accept")
    assert res.status_code == 200
    assert res.json() == {"role": "organizer"}
    sb.rpc.assert_called_with("accept_admin_invitation", {
        "p_token": "fuza_inv_abc", "p_user_id": "u-9", "p_email": "jordan.h@fuza.com",
    })


@pytest.mark.parametrize("db_error,expected", [
    ("INVITE_EMAIL_MISMATCH", 403),
    ("INVITE_EXPIRED", 410),
    ("INVITE_NOT_PENDING", 409),
    ("INVITE_NOT_FOUND", 404),
])
def test_accept_invite_maps_refusals(sb, act_as, db_error, expected):
    act_as(role="user")
    sb.rpc.return_value.execute.side_effect = Exception(f"P0001: {db_error}")
    assert client.post("/api/v1/admins/invite/t/accept").status_code == expected


def test_accept_invite_requires_sign_in():
    assert client.post("/api/v1/admins/invite/t/accept").status_code == 401
