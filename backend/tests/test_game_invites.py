from datetime import datetime, timezone, timedelta
import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.schemas.event import EventInviteRequest, EventPassCreate

client = TestClient(app)

def test_game_invite_and_remove_flow(monkeypatch, act_as):
    """Test inviting a player to an event without paying, and later removing them."""
    event_id = "test-fixture-123"

    # Mock supabase to return a fake event
    from unittest.mock import MagicMock
    mock_supabase = MagicMock()
    mock_supabase.table.return_value.select.return_value.eq.return_value.execute.return_value.data = [{
        "id": event_id,
        "title": "Championship 5v5",
        "description": "Friendly match",
        "event_date": (datetime.now(timezone.utc) + timedelta(days=2)).isoformat(),
        "venue_name": "Decathlon Turf",
        "venue_address": "Koramangala, Bangalore",
        "cost_cents": 50000,
        "currency": "INR",
        "max_participants": 10,
        "teams_per_session": 2,
        "game_format": "5v5",
        "share_slug": "champ-5v5-xyz",
        "is_cancelled": False,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat()
    }]
    mock_supabase.auth.admin.list_users.return_value = []
    
    # Also mock registrations table query
    def mock_table(table_name):
        mock_tbl = MagicMock()
        if table_name == "events":
            mock_tbl.select.return_value.eq.return_value.execute.return_value.data = [{
                "id": event_id,
                "title": "Championship 5v5",
                "description": "Friendly match",
                "event_date": (datetime.now(timezone.utc) + timedelta(days=2)).isoformat(),
                "venue_name": "Decathlon Turf",
                "venue_address": "Koramangala, Bangalore",
                "cost_cents": 50000,
                "currency": "INR",
                "max_participants": 10,
                "teams_per_session": 2,
                "game_format": "5v5",
                "share_slug": "champ-5v5-xyz",
                "is_cancelled": False,
                "created_at": datetime.now(timezone.utc).isoformat(),
                "updated_at": datetime.now(timezone.utc).isoformat()
            }]
        elif table_name == "registrations":
            mock_tbl.select.return_value.eq.return_value.eq.return_value.order.return_value.execute.return_value.data = []
            mock_tbl.update.return_value.eq.return_value.or_.return_value.execute.return_value.data = []
        elif table_name == "profiles":
            mock_tbl.select.return_value.eq.return_value.execute.return_value.data = []
        return mock_tbl

    mock_supabase.table.side_effect = mock_table

    from app.core import supabase
    monkeypatch.setattr(supabase, "get_supabase_admin", lambda: mock_supabase)
    monkeypatch.setattr("app.api.v1.events.get_supabase_admin", lambda: mock_supabase)

    act_as(role="organizer")

    # 1. Admin personally invites Marcus for free
    invite_payload = {
        "name": "Marcus Rashford",
        "position": "Forward",
        "phone": "+919876543210",
        "email": "marcus@example.com",
        "notes": "VIP organizer guest"
    }

    res_invite = client.post(f"/api/v1/events/{event_id}/invite", json=invite_payload)
    assert res_invite.status_code == 201
    invited_data = res_invite.json()
    assert invited_data["name"] == "Marcus Rashford"
    assert invited_data["position"] == "Forward"
    assert invited_data["is_invited"] is True
    assert invited_data["status"] == "confirmed"
    participant_user_id = invited_data["user_id"]

    # 2. Verify event details now include the invited player
    res_get = client.get(f"/api/v1/events/{event_id}")
    assert res_get.status_code == 200
    event_data = res_get.json()
    assert event_data["participant_count"] >= 1
    found = any(p["user_id"] == participant_user_id for p in event_data["participants"])
    assert found is True

    # 3. Admin removes Marcus from the game
    res_remove = client.delete(f"/api/v1/events/{event_id}/participants/{participant_user_id}")
    assert res_remove.status_code == 200
    assert res_remove.json()["success"] is True

    # 4. Verify Marcus is no longer in the game roster
    res_get_after = client.get(f"/api/v1/events/{event_id}")
    assert res_get_after.status_code == 200
    assert not any(p["user_id"] == participant_user_id for p in res_get_after.json()["participants"])

def test_event_vip_pass_flow(monkeypatch, act_as):
    """Test generating a personal VIP free pass for a game and claiming it."""
    event_id = "test-fixture-456"

    from unittest.mock import MagicMock
    mock_supabase = MagicMock()
    mock_tbl = MagicMock()
    mock_tbl.select.return_value.eq.return_value.execute.return_value.data = [{
        "id": event_id,
        "title": "Weekend Derbies",
        "share_slug": "weekend-derby-789",
        "is_cancelled": False,
        "max_participants": 12,
        "teams_per_session": 2,
        "game_format": "5v5",
        "event_date": (datetime.now(timezone.utc) + timedelta(days=1)).isoformat(),
        "venue_name": "Turf Ground",
        "venue_address": "MG Road",
        "cost_cents": 35000,
        "currency": "INR",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat()
    }]
    mock_supabase.table.return_value = mock_tbl
    mock_supabase.auth.admin.list_users.return_value = []

    from app.core import supabase
    monkeypatch.setattr(supabase, "get_supabase_admin", lambda: mock_supabase)
    monkeypatch.setattr("app.api.v1.events.get_supabase_admin", lambda: mock_supabase)

    act_as(role="organizer")

    # 1. Create a VIP Pass
    pass_res = client.post(f"/api/v1/events/{event_id}/passes", json={
        "recipient_name": "Kylian Mbappé",
        "notes": "Free match pass for star player",
        "max_uses": 1,
        "expiry_days": 5
    })
    assert pass_res.status_code == 201
    pass_data = pass_res.json()
    assert pass_data["token"].startswith("pass_")
    assert pass_data["recipient_name"] == "Kylian Mbappé"
    assert "vip_pass=" in pass_data["pass_url"]

    # 2. List passes
    list_res = client.get(f"/api/v1/events/{event_id}/passes")
    assert list_res.status_code == 200
    assert any(p["token"] == pass_data["token"] for p in list_res.json())

    # 3. Claim the pass
    # The claimer is the signed-in Caller; a user_id in the query string is ignored.
    act_as(role="user", user_id="user-kylian")
    claim_res = client.post(f"/api/v1/events/{event_id}/claim-pass?pass_token={pass_data['token']}&user_id=someone-else")
    assert claim_res.status_code in (200, 201)
    claimed = claim_res.json()
    assert claimed["name"] == "Kylian Mbappé"
    assert claimed["is_invited"] is True
    assert claimed["user_id"] == "user-kylian"
