import pytest
from datetime import datetime
from fastapi.testclient import TestClient
from app.main import app
from app.schemas.admin import AdminInviteCreate, AdminInviteResponse, AdminUserResponse

client = TestClient(app)

def test_list_admins_endpoint():
    response = client.get("/api/v1/admins")
    assert response.status_code == 200
    data = response.json()
    assert "admins" in data
    assert "invitations" in data
    assert isinstance(data["admins"], list)
    assert isinstance(data["invitations"], list)

def test_invite_admin_and_revoke_flow():
    # 1. Create Invite
    payload = {
        "name": "Jordan Henderson",
        "email": "jordan.h@fuza.com",
        "role": "organizer",
        "custom_message": "Welcome to the team!",
        "expiry_days": 14
    }
    invite_res = client.post("/api/v1/admins/invite", json=payload)
    assert invite_res.status_code == 201
    invite_data = invite_res.json()
    assert invite_data["email"] == "jordan.h@fuza.com"
    assert invite_data["name"] == "Jordan Henderson"
    assert invite_data["role"] == "organizer"
    assert "token" in invite_data
    assert "invite_url" in invite_data
    invite_id = invite_data["id"]

    # 2. Resend Invite
    resend_res = client.post(f"/api/v1/admins/invite/{invite_id}/resend")
    assert resend_res.status_code == 200
    assert resend_res.json()["id"] == invite_id

    # 3. Revoke Invite
    delete_res = client.delete(f"/api/v1/admins/invite/{invite_id}")
    assert delete_res.status_code == 204

def test_admin_role_update_endpoint():
    update_res = client.patch("/api/v1/admins/admin-001/role", json={"role": "super_admin"})
    assert update_res.status_code == 200
    assert update_res.json()["role"] == "super_admin"
