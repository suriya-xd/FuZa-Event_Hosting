"""Who can see an event's roster: anonymous visitors see the event and the count,
signed-in players see who's playing, and only organizers see contact details."""
import json
import uuid
from types import SimpleNamespace
from unittest.mock import MagicMock

import pytest
from fastapi.testclient import TestClient

from app.main import app

EVENT_ID = str(uuid.uuid4())
PLAYER_ID = str(uuid.uuid4())

EVENT_ROW = {
    "id": EVENT_ID,
    "title": "Friday 7v7",
    "description": "Bring boots",
    "event_date": "2099-01-01T19:00:00+00:00",
    "venue_name": "Turf",
    "venue_address": "Bangalore",
    "max_participants": 14,
    "share_slug": "friday-7v7-abc123",
    "is_cancelled": False,
    "created_at": "2026-01-01T00:00:00+00:00",
    "updated_at": "2026-01-01T00:00:00+00:00",
    "team_allocations": {"team_0_fwd": {"user_id": PLAYER_ID, "number": 9}},
}

REGISTRATION_ROW = {
    "id": str(uuid.uuid4()),
    "user_id": PLAYER_ID,
    "status": "confirmed",
    "registered_at": "2026-01-02T00:00:00+00:00",
    "profiles": {
        "id": PLAYER_ID,
        "name": "Asha",
        "username": "asha9",
        "phone": "+91 90000 00000",
        "emergency_contact_name": "Ravi",
        "emergency_contact_phone": "+91 91111 11111",
        "display_picture_url": "https://img.example/asha.webp",
        "position": "Forward",
    },
}


@pytest.fixture
def supabase(monkeypatch):
    sb = MagicMock()
    sb.registrations_select = MagicMock()
    sb.guests = []

    def table(name):
        t = MagicMock()
        if name == "events":
            chain = t.select.return_value
            chain.eq.return_value.execute.return_value.data = [dict(EVENT_ROW)]
            chain.gte.return_value.order.return_value.limit.return_value.execute.return_value.data = [dict(EVENT_ROW)]
            chain.order.return_value.limit.return_value.execute.return_value.data = [dict(EVENT_ROW)]
        elif name == "registrations":
            t.select = sb.registrations_select
            q = t.select.return_value.eq.return_value.eq.return_value.order.return_value
            q.execute.return_value.data = [REGISTRATION_ROW]
            # list view: counts only
            t.select.return_value.in_.return_value.eq.return_value.execute.return_value.data = [{"event_id": EVENT_ID}]
        elif name == "event_guests":
            t.select.return_value.eq.return_value.execute.return_value.data = sb.guests
            t.select.return_value.in_.return_value.is_.return_value.execute.return_value.data = [
                {"event_id": EVENT_ID} for g in sb.guests if not g.get("user_id")]
        return t

    sb.table.side_effect = table
    sb.rpc.return_value.execute.return_value.data = [{"id": PLAYER_ID, "email": "asha@example.com"}]
    monkeypatch.setattr("app.api.v1.events.get_supabase_admin", lambda: sb)
    # Keep the on-disk layout cache out of these tests.
    monkeypatch.setattr("app.api.v1.events.load_teams_cache", lambda: {})
    return sb


@pytest.fixture
def client():
    return TestClient(app)


LIST = "/api/v1/events"
DETAIL = f"/api/v1/events/{EVENT_ID}"
ENDPOINTS = [LIST, DETAIL]


def _event(res):
    body = res.json()
    return body[0] if isinstance(body, list) else body


@pytest.mark.parametrize("path", ENDPOINTS)
def test_anonymous_sees_event_and_count_but_not_who(client, supabase, path):
    res = client.get(path)
    assert res.status_code == 200
    ev = _event(res)
    assert ev["title"] == "Friday 7v7"
    assert ev["participant_count"] == 1
    assert ev["participants"] == []
    assert ev["team_allocations"] == {}
    # No profiles loaded and no email lookup for anonymous visitors.
    assert "profiles" not in supabase.registrations_select.call_args.args[0]
    supabase.rpc.assert_not_called()


@pytest.mark.parametrize("path", ENDPOINTS)
def test_invalid_token_is_treated_as_anonymous(client, supabase, path):
    res = client.get(path, headers={"Authorization": "Bearer not-a-real-token"})
    assert res.status_code == 200
    assert _event(res)["participants"] == []


def test_signed_in_player_sees_roster_without_contact_details(client, supabase, act_as):
    act_as("user")
    ev = _event(client.get(DETAIL))
    [p] = ev["participants"]
    assert p["name"] == "Asha"
    assert p["display_picture_url"] == "https://img.example/asha.webp"
    for field in ("email", "phone", "emergency_contact_name", "emergency_contact_phone"):
        assert p[field] is None
    assert ev["team_allocations"] == EVENT_ROW["team_allocations"]
    supabase.rpc.assert_not_called()


def test_organizer_sees_contact_details(client, supabase, act_as):
    act_as("organizer")
    [p] = _event(client.get(DETAIL))["participants"]
    assert p["email"] == "asha@example.com"
    assert p["phone"] == "+91 90000 00000"
    assert p["emergency_contact_phone"] == "+91 91111 11111"


GUEST_ID = str(uuid.uuid4())
GUEST_ROW = {
    "id": GUEST_ID, "event_id": EVENT_ID, "user_id": None, "name": "Guest",
    "phone": "+91 92222 22222", "email": "guest@example.com", "notes": "pays cash",
    "position": "Defender", "invited_by": "Admin", "created_at": "2026-01-03T00:00:00+00:00",
}


def test_guest_invite_contacts_hidden_from_players(client, supabase, act_as):
    supabase.guests = [dict(GUEST_ROW)]
    act_as("user")
    participants = _event(client.get(f"/api/v1/events/{EVENT_ID}"))["participants"]
    guest = next(p for p in participants if p["name"] == "Guest")
    assert guest["user_id"] == f"guest_{GUEST_ID}"
    assert guest["phone"] is None and guest["email"] is None and guest["notes"] is None


def test_guest_invite_contacts_visible_to_organizers(client, supabase, act_as):
    supabase.guests = [dict(GUEST_ROW)]
    act_as("organizer")
    participants = _event(client.get(f"/api/v1/events/{EVENT_ID}"))["participants"]
    guest = next(p for p in participants if p["name"] == "Guest")
    assert guest["phone"] == "+91 92222 22222" and guest["notes"] == "pays cash"
    assert _event(client.get(f"/api/v1/events/{EVENT_ID}"))["participant_count"] == 2


def test_guest_with_account_only_counts_while_registered(client, supabase, act_as):
    """An invited account whose registration was cancelled (removed) drops off the roster."""
    supabase.guests = [dict(GUEST_ROW, user_id=str(uuid.uuid4()))]
    act_as("organizer")
    assert _event(client.get(f"/api/v1/events/{EVENT_ID}"))["participant_count"] == 1


def test_description_metadata_never_carries_passes_or_invites():
    from app.api.v1.events import embed_meta_in_description
    out = embed_meta_in_description("Hi", {"game_format": "7v7", "passes": [{"token": "pass_x"}], "invites": [{"phone": "1"}]})
    assert "pass_x" not in out and "invites" not in out and '"game_format":"7v7"' in out


def test_saving_allocations_keeps_the_stored_game_format(supabase, act_as, monkeypatch):
    """Saving only the team allocations must not wipe the format and team count
    embedded in the description, even when the on-disk cache is empty (e.g. after a redeploy)."""
    monkeypatch.setattr("app.api.v1.events.save_teams_cache", lambda data: None)
    stored = dict(EVENT_ROW, description='Bring boots<!--fuza_meta:{"teams_per_session":3,"game_format":"7v7"}-->')
    events_table = MagicMock()
    events_table.select.return_value.eq.return_value.execute.return_value.data = [stored]
    events_table.update.return_value.eq.return_value.execute.return_value.data = [stored]
    original = supabase.table.side_effect
    supabase.table.side_effect = lambda name: events_table if name == "events" else original(name)
    act_as("organizer")

    allocations = {"team_2_mid_l": {"user_id": PLAYER_ID, "number": 7}}
    TestClient(app).put(f"/api/v1/events/{EVENT_ID}", json={"team_allocations": allocations})

    written = events_table.update.call_args.args[0]["description"]
    assert written.startswith("Bring boots<!--fuza_meta:")
    meta = json.loads(written.split("<!--fuza_meta:")[1].removesuffix("-->"))
    assert meta == {"teams_per_session": 3, "game_format": "7v7", "team_allocations": allocations}


def test_saving_allocations_returns_the_updated_event(supabase, act_as, monkeypatch):
    """PUT must answer 200 with the saved lineup, not 500 after writing it (regression)."""
    monkeypatch.setattr("app.api.v1.events.save_teams_cache", lambda data: None)
    allocations = {"team_0_gk": {"user_id": PLAYER_ID, "number": 1}}
    saved = dict(EVENT_ROW, team_allocations=allocations)
    events_table = MagicMock()
    events_table.select.return_value.eq.return_value.execute.return_value.data = [saved]
    events_table.update.return_value.eq.return_value.execute.return_value.data = [saved]
    original = supabase.table.side_effect
    supabase.table.side_effect = lambda name: events_table if name == "events" else original(name)
    act_as("organizer")

    res = TestClient(app).put(f"/api/v1/events/{EVENT_ID}", json={"team_allocations": allocations})

    assert res.status_code == 200
    assert res.json()["team_allocations"] == allocations
    assert res.json()["participants"][0]["phone"] == "+91 90000 00000"  # organizer view


def test_signed_in_player_sees_saved_lineup(client, supabase, act_as):
    """What the user app reads after a save: the allocations come back for signed-in players."""
    act_as("user")
    ev = client.get(f"/api/v1/events/{EVENT_ID}").json()
    assert ev["team_allocations"] == EVENT_ROW["team_allocations"]



# --- Egress: list views carry counts, not rosters -----------------------------------------------

@pytest.mark.parametrize("role", [None, "user", "organizer"])
def test_list_returns_counts_without_loading_profiles(client, supabase, act_as, role):
    if role:
        act_as(role)
    ev = _event(client.get(LIST))
    assert ev["participant_count"] == 1 and ev["participants"] == []
    for call in supabase.registrations_select.call_args_list:
        assert "profiles" not in call.args[0]
    supabase.rpc.assert_not_called()
    supabase.auth.admin.list_users.assert_not_called()
    assert ev["team_allocations"] == (EVENT_ROW["team_allocations"] if role else {})


def test_list_counts_walk_in_guests(client, supabase, act_as):
    supabase.guests = [{"id": "g1", "user_id": None}, {"id": "g2", "user_id": PLAYER_ID}]
    assert _event(client.get(LIST))["participant_count"] == 2


def test_organizer_emails_are_fetched_only_for_the_roster(client, supabase, act_as):
    act_as("organizer")
    client.get(DETAIL)
    supabase.rpc.assert_called_once_with("get_user_emails", {"p_user_ids": [PLAYER_ID]})
    supabase.auth.admin.list_users.assert_not_called()


def test_list_with_past_takes_the_newest_fixtures(client, supabase):
    """Ordering newest-first before the limit keeps new fixtures visible once there are many."""
    chain = MagicMock()
    chain.order.return_value.limit.return_value.execute.return_value.data = [
        dict(EVENT_ROW, id=str(uuid.uuid4()), title="Newer", event_date="2099-02-01T00:00:00+00:00"),
        dict(EVENT_ROW, id=str(uuid.uuid4()), title="Older", event_date="2099-01-01T00:00:00+00:00"),
    ]
    events_table = MagicMock()
    events_table.select.return_value = chain
    original = supabase.table.side_effect
    supabase.table.side_effect = lambda name: events_table if name == "events" else original(name)

    body = client.get(f"{LIST}?include_past=true").json()

    chain.order.assert_called_with("event_date", desc=True)
    assert [e["title"] for e in body] == ["Older", "Newer"]
