"""Personal invites, removals and VIP passes. Guests and passes live in their own tables
(never in the public event description), and a pass only ever opens its own fixture."""
import uuid
from datetime import datetime, timezone, timedelta
from unittest.mock import MagicMock

import pytest
from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)

EVENT_ID = str(uuid.uuid4())
USER_ID = "22222222-2222-2222-2222-222222222222"
NOW = datetime.now(timezone.utc)


@pytest.fixture
def sb(monkeypatch):
    tables = {}

    def table(name):
        if name not in tables:
            t = MagicMock(name=name)
            if name == "events":
                t.select.return_value.eq.return_value.execute.return_value.data = [{
                    "id": EVENT_ID, "share_slug": "weekend-derby-789", "is_cancelled": False,
                    "team_allocations": {},
                }]
            tables[name] = t
        return tables[name]

    mock = MagicMock()
    mock.table.side_effect = table
    mock.tables = tables
    monkeypatch.setattr("app.api.v1.events.get_supabase_admin", lambda: mock)
    monkeypatch.setattr("app.api.v1.events.load_teams_cache", lambda: {})
    monkeypatch.setattr("app.api.v1.events.save_teams_cache", lambda data: None)
    return mock


def test_walk_in_guest_invite_is_stored_in_guest_table(sb, act_as):
    act_as(role="organizer")
    guest_id = str(uuid.uuid4())
    sb.table("event_guests").insert.return_value.execute.return_value.data = [{
        "id": guest_id, "event_id": EVENT_ID, "user_id": None, "name": "Marcus Rashford",
        "phone": "+919876543210", "email": "marcus@example.com", "position": "Forward",
        "notes": "VIP organizer guest", "invited_by": "Admin", "created_at": NOW.isoformat(),
    }]

    res = client.post(f"/api/v1/events/{EVENT_ID}/invite", json={
        "name": "Marcus Rashford", "position": "Forward", "phone": "+919876543210",
        "email": "marcus@example.com", "notes": "VIP organizer guest",
    })

    assert res.status_code == 201
    body = res.json()
    assert body["is_invited"] is True and body["status"] == "confirmed"
    assert body["user_id"] == f"guest_{guest_id}"
    written = sb.table("event_guests").insert.call_args.args[0]
    assert written["event_id"] == EVENT_ID and written["user_id"] is None
    # Contact details never go into the publicly readable event row.
    sb.table("events").update.assert_not_called()


def test_invite_rejects_non_uuid_user_id(sb, act_as):
    act_as(role="organizer")
    res = client.post(f"/api/v1/events/{EVENT_ID}/invite", json={"name": "X Y", "user_id": "guest_abc"})
    assert res.status_code == 400


def test_removing_a_guest_deletes_only_that_guest(sb, act_as):
    act_as(role="organizer")
    guest_id = str(uuid.uuid4())
    res = client.delete(f"/api/v1/events/{EVENT_ID}/participants/guest_{guest_id}")
    assert res.status_code == 200
    sb.table("registrations").update.assert_not_called()
    delete_chain = sb.table("event_guests").delete.return_value.eq
    delete_chain.assert_called_with("event_id", EVENT_ID)
    delete_chain.return_value.eq.assert_any_call("id", guest_id)


def test_removing_a_player_uses_plain_filters(sb, act_as):
    """The participant id is matched with eq() filters, never spliced into an or=() string (L3)."""
    act_as(role="organizer")
    res = client.delete(f"/api/v1/events/{EVENT_ID}/participants/{USER_ID}")
    assert res.status_code == 200
    update = sb.table("registrations").update
    update.assert_called_with({"status": "cancelled"})
    update.return_value.eq.return_value.eq.assert_any_call("user_id", USER_ID)
    update.return_value.eq.return_value.or_.assert_not_called()


@pytest.mark.parametrize("bad", ["x,status.eq.confirmed", "guest_not-a-uuid", "id.neq.0"])
def test_removing_with_a_malformed_id_is_rejected(sb, act_as, bad):
    act_as(role="organizer")
    assert client.delete(f"/api/v1/events/{EVENT_ID}/participants/{bad}").status_code == 400
    sb.table("registrations").update.assert_not_called()


def test_creating_a_pass_writes_the_pass_table_not_the_description(sb, act_as):
    act_as(role="organizer")
    sb.table("event_passes").insert.return_value.execute.side_effect = lambda: MagicMock(
        data=[{**sb.table("event_passes").insert.call_args.args[0], "id": str(uuid.uuid4())}]
    )

    res = client.post(f"/api/v1/events/{EVENT_ID}/passes", json={
        "recipient_name": "Kylian Mbappé", "notes": "Free match pass", "max_uses": 1, "expiry_days": 5,
    })

    assert res.status_code == 201
    data = res.json()
    assert data["token"].startswith("pass_") and len(data["token"]) > 20
    assert data["pass_url"].endswith(f"/event/weekend-derby-789?vip_pass={data['token']}")
    sb.table("events").update.assert_not_called()


def test_claiming_a_pass_is_scoped_to_the_url_event(sb, act_as):
    act_as(role="user", user_id=USER_ID)
    sb.rpc.return_value.execute.return_value.data = {
        "id": str(uuid.uuid4()), "event_id": EVENT_ID, "user_id": USER_ID, "name": "Kylian Mbappé",
        "position": "Forward", "invited_by": "VIP Pass", "notes": "Claimed VIP pass",
        "created_at": NOW.isoformat(),
    }

    res = client.post(f"/api/v1/events/{EVENT_ID}/claim-pass?pass_token=pass_abc&user_id=someone-else")

    assert res.status_code == 200
    body = res.json()
    assert body["name"] == "Kylian Mbappé" and body["is_invited"] is True
    assert body["user_id"] == USER_ID
    sb.rpc.assert_called_once_with("claim_event_pass", {
        "p_event_id": EVENT_ID, "p_token": "pass_abc", "p_user_id": USER_ID,
    })


@pytest.mark.parametrize("error, status_code", [
    ("PASS_NOT_FOUND", 400), ("PASS_USED", 400), ("PASS_EXPIRED", 400),
    ("EVENT_FULL", 400), ("EVENT_PAST", 400), ("ALREADY_REGISTERED", 409),
])
def test_claim_errors_are_mapped(sb, act_as, error, status_code):
    act_as(role="user", user_id=USER_ID)
    sb.rpc.return_value.execute.side_effect = Exception(f"{{'message': '{error}'}}")
    res = client.post(f"/api/v1/events/{EVENT_ID}/claim-pass?pass_token=pass_abc")
    assert res.status_code == status_code
    assert error not in res.text


def test_validate_pass_does_not_reveal_notes(sb):
    sb.table("event_passes").select.return_value.eq.return_value.eq.return_value.limit.return_value\
        .execute.return_value.data = [{
            "recipient_name": "Kylian", "status": "active", "times_used": 0, "max_uses": 1,
            "expires_at": (NOW + timedelta(days=1)).isoformat(),
        }]
    res = client.get(f"/api/v1/events/{EVENT_ID}/validate-pass?pass_token=pass_abc")
    assert res.json()["valid"] is True
    assert "notes" not in res.json()
    sb.table("event_passes").select.return_value.eq.assert_called_with("event_id", EVENT_ID)


def test_claim_pass_is_rate_limited(sb, act_as):
    act_as(role="user", user_id=USER_ID)
    sb.rpc.return_value.execute.side_effect = Exception("PASS_NOT_FOUND")
    codes = [client.post(f"/api/v1/events/{EVENT_ID}/claim-pass?pass_token=pass_{i}").status_code for i in range(12)]
    assert codes[:10] == [400] * 10
    assert codes[-1] == 429
