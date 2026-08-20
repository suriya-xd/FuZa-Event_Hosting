from datetime import datetime, timedelta, timezone
from icalendar import Calendar, Event as ICalEvent, vText
import uuid

class CalendarService:
    @staticmethod
    def generate_ics_for_event(
        event_id: str,
        title: str,
        description: str,
        start_time: datetime,
        venue_name: str,
        venue_address: str,
        duration_minutes: int = 90
    ) -> bytes:
        """Generates a standard RFC 5545 .ics calendar file for a football fixture."""
        cal = Calendar()
        cal.add('prodid', '-//FuZa Football Event Management//fuzasports.com//EN')
        cal.add('version', '2.0')
        cal.add('calscale', 'GREGORIAN')
        cal.add('method', 'PUBLISH')

        cal_event = ICalEvent()
        cal_event.add('summary', f"⚽ {title}")
        
        full_desc = f"{description}\n\nVenue: {venue_name}\nAddress: {venue_address}\nOrganized via FuZa Football."
        cal_event.add('description', full_desc)
        cal_event.add('location', vText(f"{venue_name}, {venue_address}"))
        cal_event.add('dtstart', start_time)
        cal_event.add('dtend', start_time + timedelta(minutes=duration_minutes))
        cal_event.add('dtstamp', datetime.now(timezone.utc))
        cal_event.add('uid', f"fuza-event-{event_id}@fuzasports.com")
        cal_event.add('status', 'CONFIRMED')
        cal_event.add('transp', 'OPAQUE')

        cal.add_component(cal_event)
        return cal.to_ical()

calendar_service = CalendarService()
