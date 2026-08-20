import re
import uuid
from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, HTTPException, Depends, Query, status
from app.schemas.event import EventCreate, EventUpdate, EventResponse, ParticipantInfo
from app.core.supabase import get_supabase_admin, get_supabase_anon

router = APIRouter(prefix="/events", tags=["Events"])

def generate_slug(title: str) -> str:
    """Creates a URL-safe share slug from title with random suffix."""
    clean = re.sub(r'[^a-zA-Z0-9\s-]', '', title.lower()).strip()
    slug_base = re.sub(r'[\s-]+', '-', clean)
    random_suffix = uuid.uuid4().hex[:6]
    return f"{slug_base[:30]}-{random_suffix}"

@router.get("", response_model=List[EventResponse])
def list_events(
    include_past: bool = Query(False, description="Include past fixtures"),
    limit: int = Query(20, ge=1, le=100)
):
    """Lists events. Defaults to upcoming fixtures ordered by date."""
    supabase = get_supabase_admin()
    try:
        query = supabase.table("events").select("*")
        if not include_past:
            now_iso = datetime.utcnow().isoformat()
            query = query.gte("event_date", now_iso)
        query = query.order("event_date", desc=False).limit(limit)
        response = query.execute()
        events_data = response.data or []

        result = []
        for item in events_data:
            # Query confirmed participant count
            reg_count = supabase.table("registrations")\
                .select("id", count="exact")\
                .eq("event_id", item["id"])\
                .eq("status", "confirmed")\
                .execute()
            
            count = reg_count.count if reg_count.count is not None else 0
            is_full = count >= item.get("max_participants", 14)
            result.append(EventResponse(
                **item,
                participant_count=count,
                is_full=is_full
            ))
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch events: {str(e)}")

@router.get("/{event_id_or_slug}", response_model=EventResponse)
def get_event(event_id_or_slug: str):
    """Retrieves an event by UUID or share slug with participant roster."""
    supabase = get_supabase_admin()
    try:
        # Check if UUID
        is_uuid = False
        try:
            uuid.UUID(event_id_or_slug)
            is_uuid = True
        except ValueError:
            is_uuid = False

        if is_uuid:
            res = supabase.table("events").select("*").eq("id", event_id_or_slug).execute()
        else:
            res = supabase.table("events").select("*").eq("share_slug", event_id_or_slug).execute()

        if not res.data or len(res.data) == 0:
            raise HTTPException(status_code=404, detail="Event fixture not found")

        event = res.data[0]
        event_id = event["id"]

        # Fetch confirmed participants with profile information
        reg_res = supabase.table("registrations")\
            .select("id, user_id, status, registered_at, profiles(id, name, username, display_picture_url, position)")\
            .eq("event_id", event_id)\
            .eq("status", "confirmed")\
            .order("registered_at", desc=False)\
            .execute()

        participants: List[ParticipantInfo] = []
        for reg in (reg_res.data or []):
            profile = reg.get("profiles") or {}
            participants.append(ParticipantInfo(
                registration_id=reg["id"],
                user_id=reg["user_id"],
                name=profile.get("name", "Player"),
                username=profile.get("username"),
                display_picture_url=profile.get("display_picture_url"),
                position=profile.get("position", "Midfielder"),
                registered_at=reg["registered_at"]
            ))

        count = len(participants)
        is_full = count >= event.get("max_participants", 14)

        return EventResponse(
            **event,
            participant_count=count,
            participants=participants,
            is_full=is_full
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch event: {str(e)}")

@router.post("", response_model=EventResponse, status_code=status.HTTP_201_CREATED)
def create_event(payload: EventCreate):
    """Admin endpoint to create a new fixture."""
    supabase = get_supabase_admin()
    try:
        slug = payload.share_slug or generate_slug(payload.title)
        event_dict = payload.model_dump(mode='json')
        event_dict["share_slug"] = slug

        res = supabase.table("events").insert(event_dict).execute()
        if not res.data:
            raise HTTPException(status_code=400, detail="Failed to create event")
        
        created = res.data[0]
        return EventResponse(**created, participant_count=0, participants=[], is_full=False)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to create event: {str(e)}")

@router.put("/{event_id}", response_model=EventResponse)
def update_event(event_id: str, payload: EventUpdate):
    """Admin endpoint to update fixture details."""
    supabase = get_supabase_admin()
    try:
        update_data = {k: v for k, v in payload.model_dump(mode='json').items() if v is not None}
        if not update_data:
            raise HTTPException(status_code=400, detail="No fields provided for update")

        res = supabase.table("events").update(update_data).eq("id", event_id).execute()
        if not res.data:
            raise HTTPException(status_code=404, detail="Event not found")
        
        return get_event(event_id)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to update event: {str(e)}")
