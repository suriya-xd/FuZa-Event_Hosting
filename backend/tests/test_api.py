from datetime import datetime, timedelta
import pytest
from app.services.calendar_service import calendar_service
from app.schemas.event import EventCreate, EventResponse
from app.schemas.profile import FootballPosition

def test_calendar_service_generation():
    event_id = "test-123"
    title = "Friday 7v7 Test Match"
    description = "Test description"
    start_time = datetime(2026, 9, 1, 19, 30)
    venue_name = "Wembley Park"
    venue_address = "London HA9 0TH"

    ics_content = calendar_service.generate_ics_for_event(
        event_id=event_id,
        title=title,
        description=description,
        start_time=start_time,
        venue_name=venue_name,
        venue_address=venue_address
    )

    ics_str = ics_content.decode("utf-8")
    assert "BEGIN:VCALENDAR" in ics_str
    assert "BEGIN:VEVENT" in ics_str
    assert "Friday 7v7 Test Match" in ics_str
    assert "Wembley Park" in ics_str
    assert "END:VCALENDAR" in ics_str

def test_event_schema_validation():
    event_in = EventCreate(
        title="Sunday League Cup",
        description="Exciting tournament",
        event_date=datetime.now() + timedelta(days=3),
        venue_name="Battersea Arena",
        venue_address="Battersea Park, London",
        cost_cents=1000,
        currency="INR",
        max_participants=16,
        teams_per_session=3
    )
    assert event_in.title == "Sunday League Cup"
    assert event_in.cost_cents == 1000
    assert event_in.max_participants == 16
    assert event_in.teams_per_session == 3

    # Default teams_per_session should be 2
    default_event = EventCreate(
        title="Standard 7v7",
        event_date=datetime.now() + timedelta(days=1),
        venue_name="Turf",
        venue_address="Bangalore"
    )
    assert default_event.teams_per_session == 2

def test_football_position_enum():
    assert FootballPosition.GOALKEEPER.value == "Goalkeeper"
    assert FootballPosition.DEFENDER.value == "Defender"
    assert FootballPosition.MIDFIELDER.value == "Midfielder"
    assert FootballPosition.FORWARD.value == "Forward"

def test_event_create_json_serialization():
    event_in = EventCreate(
        title="Late Night 5v5 Turf",
        description="Quick game",
        event_date=datetime(2026, 10, 15, 20, 0),
        venue_name="Powerleague Pitch",
        venue_address="Central Park",
        cost_cents=1500,
        currency="INR",
        max_participants=10
    )
    dumped = event_in.model_dump(mode="json")
    assert isinstance(dumped["event_date"], str)
    assert dumped["event_date"].startswith("2026-10-15T20:00:00")

def test_participant_info_complete_schema():
    from app.schemas.event import ParticipantInfo

    registered_time = datetime(2026, 10, 27, 20, 30)
    p = ParticipantInfo(
        registration_id="reg-123",
        user_id="usr-789",
        name="Alex Turner",
        username="alex_fwd",
        email="alex@example.com",
        phone="+919876543210",
        emergency_contact_name="Sarah Turner",
        emergency_contact_phone="+919876543219",
        display_picture_url="https://images.unsplash.com/photo-1534528741775-53994a69daeb",
        position="Forward",
        status="confirmed",
        registered_at=registered_time
    )

    dumped = p.model_dump(mode="json")
    assert dumped["registration_id"] == "reg-123"
    assert dumped["user_id"] == "usr-789"
    assert dumped["name"] == "Alex Turner"
    assert dumped["username"] == "alex_fwd"
    assert dumped["email"] == "alex@example.com"
    assert dumped["phone"] == "+919876543210"
    assert dumped["emergency_contact_name"] == "Sarah Turner"
    assert dumped["emergency_contact_phone"] == "+919876543219"
    assert dumped["position"] == "Forward"
    assert dumped["status"] == "confirmed"

def test_metadata_extraction_and_embedding():
    from app.api.v1.events import extract_meta_from_description, embed_meta_in_description

    item = {
        "description": "Saturday morning turf game<!--fuza_meta:{\"teams_per_session\":3,\"game_format\":\"7v7\"}-->"
    }
    meta = extract_meta_from_description(item)
    assert meta["teams_per_session"] == 3
    assert meta["game_format"] == "7v7"
    assert item["description"] == "Saturday morning turf game"

    re_embedded = embed_meta_in_description(item["description"], meta)
    assert "Saturday morning turf game<!--fuza_meta:{" in re_embedded
    assert '"teams_per_session":3' in re_embedded or '"teams_per_session": 3' in re_embedded




def test_list_media_selects_explicit_columns(monkeypatch):
    from unittest.mock import MagicMock
    from fastapi.testclient import TestClient
    from app.main import app

    sb = MagicMock()
    sb.table.return_value.select.return_value.order.return_value.limit.return_value.execute.return_value.data = [{
        "id": "m1", "event_id": None, "storage_path": "general/a.webp",
        "media_url": "https://p.supabase.co/storage/v1/object/public/event-media/general/a.webp",
        "thumbnail_url": None, "uploaded_by": None, "uploaded_at": "2026-11-01T10:00:00Z", "events": None,
    }]
    monkeypatch.setattr("app.api.v1.media.get_supabase_admin", lambda: sb)

    res = TestClient(app).get("/api/v1/media")
    assert res.status_code == 200
    assert res.json()[0]["thumbnail_url"] is None
    columns = sb.table.return_value.select.call_args.args[0]
    assert "*" not in columns and "thumbnail_url" in columns


EVENT_ID = "0f8fad5b-d9cb-469f-a165-70867728950e"


@pytest.mark.parametrize("path", [
    f"{EVENT_ID}/1731000000-ab12.webp",
    "general/1731000000-ab12.jpg",
])
def test_media_create_accepts_bucket_paths(path):
    from app.schemas.media import MediaCreate
    assert MediaCreate(storage_path=path).storage_path == path


@pytest.mark.parametrize("path", [
    "data:image/jpeg;base64,/9j/4AAQ",
    "https://evil.example/x.webp",
    "photos/match.jpg",
    "general/../avatars/x.webp",
    "general/a.gif",
    "general/a_thumb.webp",
    f"{EVENT_ID}/" + "a" * 81 + ".webp",
])
def test_media_create_rejects_anything_but_bucket_paths(path):
    from pydantic import ValidationError
    from app.schemas.media import MediaCreate
    with pytest.raises(ValidationError):
        MediaCreate(storage_path=path)


def test_save_media_builds_storage_urls_server_side(monkeypatch, act_as):
    from unittest.mock import MagicMock
    from fastapi.testclient import TestClient
    from app.main import app
    from app.core.config import settings

    act_as("media_manager", user_id="22222222-2222-2222-2222-222222222222")
    monkeypatch.setattr(settings, "SUPABASE_URL", "https://proj.supabase.co")
    sb = MagicMock()
    sb.table.return_value.insert.side_effect = lambda row: MagicMock(
        execute=lambda: MagicMock(data=[{**row, "id": "m1", "uploaded_at": "2026-11-01T10:00:00Z"}]))
    monkeypatch.setattr("app.api.v1.media.get_supabase_admin", lambda: sb)

    res = TestClient(app).post("/api/v1/media", json={
        "event_id": EVENT_ID, "storage_path": f"{EVENT_ID}/1731-ab.webp",
        "media_url": "data:image/jpeg;base64,AAAA",  # ignored: the server builds the links
    })
    assert res.status_code == 201
    row = sb.table.return_value.insert.call_args.args[0]
    base = "https://proj.supabase.co/storage/v1/object/public/event-media/"
    assert row["media_url"] == f"{base}{EVENT_ID}/1731-ab.webp"
    assert row["thumbnail_url"] == f"{base}{EVENT_ID}/1731-ab_thumb.webp"
    assert row["uploaded_by"] == "22222222-2222-2222-2222-222222222222"


def test_delete_media_removes_photo_and_thumbnail(monkeypatch, act_as):
    from unittest.mock import MagicMock
    from fastapi.testclient import TestClient
    from app.main import app

    act_as("media_manager")
    sb = MagicMock()
    sb.table.return_value.select.return_value.eq.return_value.execute.return_value.data = [{"storage_path": "general/x.webp"}]
    monkeypatch.setattr("app.api.v1.media.get_supabase_admin", lambda: sb)

    assert TestClient(app).delete("/api/v1/media/m1").status_code == 204
    sb.storage.from_.assert_called_with("event-media")
    sb.storage.from_.return_value.remove.assert_called_once_with(["general/x.webp", "general/x_thumb.webp"])


def test_profile_update_rejects_inline_base64_pictures():
    from pydantic import ValidationError
    from app.schemas.profile import ProfileUpdate

    with pytest.raises(ValidationError):
        ProfileUpdate(display_picture_url="data:image/jpeg;base64,/9j/4AAQ")
    with pytest.raises(ValidationError):
        ProfileUpdate(display_picture_url="https://x.example/" + "a" * 3000)
    assert ProfileUpdate(display_picture_url="https://abc.supabase.co/storage/v1/object/public/avatars/u/1.webp")
    assert ProfileUpdate(display_picture_url="").display_picture_url == ""
