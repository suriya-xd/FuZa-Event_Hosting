import logging
import re
from datetime import datetime
from fastapi import APIRouter, HTTPException, Response
from app.services.calendar_service import calendar_service
from app.core.supabase import get_supabase_admin
from app.api.v1.events import extract_meta_from_description

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/calendar", tags=["Calendar"])

@router.get("/event/{event_id}.ics")
def download_event_calendar_ics(event_id: str):
    """
    Generates and returns an RFC 5545 .ics calendar file for an event fixture.
    Can be imported into Apple Calendar, Google Calendar, Outlook, etc.
    """
    supabase = get_supabase_admin()
    try:
        res = supabase.table("events")\
            .select("id, title, description, event_date, venue_name, venue_address, share_slug")\
            .eq("id", event_id).execute()
        if not res.data or len(res.data) == 0:
            raise HTTPException(status_code=404, detail="Event not found")
        
        event = res.data[0]
        # Strip the hidden layout metadata block; only the human-written description is published.
        extract_meta_from_description(event)
        # Parse ISO datetime
        event_dt = datetime.fromisoformat(event["event_date"].replace("Z", "+00:00"))
        
        ics_bytes = calendar_service.generate_ics_for_event(
            event_id=event["id"],
            title=event["title"],
            description=event.get("description") or "Football match",
            start_time=event_dt,
            venue_name=event["venue_name"],
            venue_address=event["venue_address"],
            duration_minutes=90
        )

        filename = re.sub(r"[^A-Za-z0-9_-]", "", event.get("share_slug") or "") or "fixture"
        filename = f"{filename}.ics"
        return Response(
            content=ics_bytes,
            media_type="text/calendar",
            headers={
                "Content-Disposition": f'attachment; filename="{filename}"',
                "Content-Type": "text/calendar; charset=utf-8"
            }
        )
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to generate calendar file for {event_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to generate calendar file")
