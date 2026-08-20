from datetime import datetime
from fastapi import APIRouter, HTTPException, Response
from app.services.calendar_service import calendar_service
from app.core.supabase import get_supabase_admin

router = APIRouter(prefix="/calendar", tags=["Calendar"])

@router.get("/event/{event_id}.ics")
def download_event_calendar_ics(event_id: str):
    """
    Generates and returns an RFC 5545 .ics calendar file for an event fixture.
    Can be imported into Apple Calendar, Google Calendar, Outlook, etc.
    """
    supabase = get_supabase_admin()
    try:
        res = supabase.table("events").select("*").eq("id", event_id).execute()
        if not res.data or len(res.data) == 0:
            raise HTTPException(status_code=404, detail="Event not found")
        
        event = res.data[0]
        # Parse ISO datetime
        event_dt = datetime.fromisoformat(event["event_date"].replace("Z", "+00:00"))
        
        ics_bytes = calendar_service.generate_ics_for_event(
            event_id=event["id"],
            title=event["title"],
            description=event.get("description", "Football match"),
            start_time=event_dt,
            venue_name=event["venue_name"],
            venue_address=event["venue_address"],
            duration_minutes=90
        )

        filename = f"{event.get('share_slug', 'fixture')}.ics"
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
        raise HTTPException(status_code=500, detail=f"Failed to generate calendar file: {str(e)}")
