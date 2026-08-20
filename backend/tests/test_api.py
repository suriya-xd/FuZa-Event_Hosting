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
        currency="GBP",
        max_participants=16
    )
    assert event_in.title == "Sunday League Cup"
    assert event_in.cost_cents == 1000
    assert event_in.max_participants == 16

def test_football_position_enum():
    assert FootballPosition.GOALKEEPER.value == "Goalkeeper"
    assert FootballPosition.DEFENDER.value == "Defender"
    assert FootballPosition.MIDFIELDER.value == "Midfielder"
    assert FootballPosition.FORWARD.value == "Forward"
