import re
import uuid
import json
import logging
from pathlib import Path
from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, HTTPException, Depends, Query, status
from app.schemas.event import EventCreate, EventUpdate, EventResponse, ParticipantInfo
from app.core.supabase import get_supabase_admin, get_supabase_anon

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/events", tags=["Events"])

CACHE_FILE = Path(__file__).resolve().parent.parent.parent / "data" / "event_teams_cache.json"

def load_teams_cache() -> dict:
    try:
        if CACHE_FILE.exists():
            with open(CACHE_FILE, "r", encoding="utf-8") as f:
                return json.load(f)
    except Exception as e:
        logger.warning(f"Could not load teams cache: {e}")
    return {}

def save_teams_cache(data: dict):
    try:
        CACHE_FILE.parent.mkdir(parents=True, exist_ok=True)
        with open(CACHE_FILE, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2)
    except Exception as e:
        logger.warning(f"Could not save teams cache: {e}")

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

        email_map = {}
        teams_cache = load_teams_cache()
        try:
            auth_users = supabase.auth.admin.list_users()
            user_list = getattr(auth_users, 'users', auth_users)
            if isinstance(user_list, list):
                for u in user_list:
                    if hasattr(u, 'id') and hasattr(u, 'email'):
                        email_map[str(u.id)] = u.email
        except Exception as e:
            logger.warning(f"Could not fetch auth user emails: {e}")

        result = []
        for item in events_data:
            # Query confirmed participants with profile information
            reg_res = supabase.table("registrations")\
                .select("id, user_id, status, registered_at, profiles(id, name, username, phone, emergency_contact_name, emergency_contact_phone, display_picture_url, position)")\
                .eq("event_id", item["id"])\
                .eq("status", "confirmed")\
                .order("registered_at", desc=False)\
                .execute()
            
            participants: List[ParticipantInfo] = []
            for reg in (reg_res.data or []):
                profile = reg.get("profiles") or {}
                name_val = profile.get("name") or profile.get("username") or "Player"
                pos_val = profile.get("position") or "Midfielder"
                user_id_str = str(reg.get("user_id", ""))
                participants.append(ParticipantInfo(
                    registration_id=reg["id"],
                    user_id=reg["user_id"],
                    name=name_val,
                    username=profile.get("username"),
                    email=email_map.get(user_id_str) or profile.get("email"),
                    phone=profile.get("phone"),
                    emergency_contact_name=profile.get("emergency_contact_name"),
                    emergency_contact_phone=profile.get("emergency_contact_phone"),
                    display_picture_url=profile.get("display_picture_url"),
                    position=pos_val,
                    status=reg.get("status") or "confirmed",
                    registered_at=reg["registered_at"]
                ))

            count = len(participants)
            is_full = count >= item.get("max_participants", 14)

            # Overlay cached allocations if remote DB column not present
            ev_id = str(item.get("id"))
            cached_data = teams_cache.get(ev_id, {})
            if (not item.get("team_allocations") or item.get("team_allocations") == {}) and cached_data.get("team_allocations"):
                item["team_allocations"] = cached_data["team_allocations"]
            if not item.get("game_format") and cached_data.get("game_format"):
                item["game_format"] = cached_data["game_format"]
            if not item.get("teams_per_session") and cached_data.get("teams_per_session"):
                item["teams_per_session"] = cached_data["teams_per_session"]

            result.append(EventResponse(
                **item,
                participant_count=count,
                participants=participants,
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
            .select("id, user_id, status, registered_at, profiles(id, name, username, phone, emergency_contact_name, emergency_contact_phone, display_picture_url, position)")\
            .eq("event_id", event_id)\
            .eq("status", "confirmed")\
            .order("registered_at", desc=False)\
            .execute()

        email_map = {}
        try:
            auth_users = supabase.auth.admin.list_users()
            user_list = getattr(auth_users, 'users', auth_users)
            if isinstance(user_list, list):
                for u in user_list:
                    if hasattr(u, 'id') and hasattr(u, 'email'):
                        email_map[str(u.id)] = u.email
        except Exception as e:
            logger.warning(f"Could not fetch auth user emails: {e}")

        participants: List[ParticipantInfo] = []
        for reg in (reg_res.data or []):
            profile = reg.get("profiles") or {}
            name_val = profile.get("name") or profile.get("username") or "Player"
            pos_val = profile.get("position") or "Midfielder"
            user_id_str = str(reg.get("user_id", ""))
            participants.append(ParticipantInfo(
                registration_id=reg["id"],
                user_id=reg["user_id"],
                name=name_val,
                username=profile.get("username"),
                email=email_map.get(user_id_str) or profile.get("email"),
                phone=profile.get("phone"),
                emergency_contact_name=profile.get("emergency_contact_name"),
                emergency_contact_phone=profile.get("emergency_contact_phone"),
                display_picture_url=profile.get("display_picture_url"),
                position=pos_val,
                status=reg.get("status") or "confirmed",
                registered_at=reg["registered_at"]
            ))

        count = len(participants)
        is_full = count >= event.get("max_participants", 14)

        # Overlay cached allocations if remote DB column not present
        teams_cache = load_teams_cache()
        ev_id = str(event.get("id"))
        cached_data = teams_cache.get(ev_id, {})
        if (not event.get("team_allocations") or event.get("team_allocations") == {}) and cached_data.get("team_allocations"):
            event["team_allocations"] = cached_data["team_allocations"]
        if not event.get("game_format") and cached_data.get("game_format"):
            event["game_format"] = cached_data["game_format"]
        if not event.get("teams_per_session") and cached_data.get("teams_per_session"):
            event["teams_per_session"] = cached_data["teams_per_session"]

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

        try:
            res = supabase.table("events").insert(event_dict).execute()
        except Exception as insert_err:
            err_str = str(insert_err)
            if "teams_per_session" in err_str or "team_allocations" in err_str or "game_format" in err_str:
                logger.warning("new columns missing in remote DB, inserting without them")
                fallback_dict = {k: v for k, v in event_dict.items() if k not in ("teams_per_session", "team_allocations", "game_format")}
                res = supabase.table("events").insert(fallback_dict).execute()
            else:
                raise insert_err

        if not res.data:
            raise HTTPException(status_code=400, detail="Failed to create event")
        
        created = res.data[0]
        if "teams_per_session" not in created:
            created["teams_per_session"] = payload.teams_per_session or 2
        if "team_allocations" not in created:
            created["team_allocations"] = payload.team_allocations or {}
        if "game_format" not in created:
            created["game_format"] = payload.game_format or "5v5"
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

        # Save team allocations to persistent cache
        teams_cache = load_teams_cache()
        ev_id_str = str(event_id)
        cached_ev = teams_cache.get(ev_id_str, {})
        if payload.team_allocations is not None:
            cached_ev["team_allocations"] = payload.team_allocations
        if payload.game_format is not None:
            cached_ev["game_format"] = payload.game_format
        if payload.teams_per_session is not None:
            cached_ev["teams_per_session"] = payload.teams_per_session
        teams_cache[ev_id_str] = cached_ev
        save_teams_cache(teams_cache)

        try:
            res = supabase.table("events").update(update_data).eq("id", event_id).execute()
        except Exception as update_err:
            err_str = str(update_err)
            if "teams_per_session" in err_str or "team_allocations" in err_str or "game_format" in err_str:
                logger.warning("new columns missing in remote DB, updating without them")
                fallback_dict = {k: v for k, v in update_data.items() if k not in ("teams_per_session", "team_allocations", "game_format")}
                if fallback_dict:
                    res = supabase.table("events").update(fallback_dict).eq("id", event_id).execute()
                else:
                    res = type("DummyRes", (), {"data": [True]})()
            else:
                raise update_err

        if not res.data:
            raise HTTPException(status_code=404, detail="Event not found")
        
        return get_event(event_id)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to update event: {str(e)}")


@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_event(event_id: str):
    """Admin endpoint to permanently delete a fixture."""
    supabase = get_supabase_admin()
    try:
        # Verify event exists first
        res = supabase.table("events").select("id").eq("id", event_id).execute()
        if not res.data:
            raise HTTPException(status_code=404, detail="Event not found")

        supabase.table("events").delete().eq("id", event_id).execute()
        logger.info(f"Event {event_id} permanently deleted")
        return None
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to delete event: {str(e)}")


@router.post("/{event_id}/cancel", status_code=status.HTTP_200_OK)
def cancel_event(event_id: str):
    """
    Admin endpoint to cancel a fixture.
    - Marks the event as cancelled (is_cancelled=True).
    - Initiates Razorpay refunds for all confirmed paid registrations.
    - Updates payment status to 'refunded' and registration status to 'cancelled'.
    Returns a summary of refund results.
    """
    from app.services.razorpay_service import razorpay_service
    supabase = get_supabase_admin()
    try:
        # Verify event exists and is not already cancelled
        event_res = supabase.table("events").select("*").eq("id", event_id).execute()
        if not event_res.data:
            raise HTTPException(status_code=404, detail="Event not found")

        event = event_res.data[0]
        if event.get("is_cancelled"):
            raise HTTPException(status_code=409, detail="Event is already cancelled")

        # Mark event as cancelled
        supabase.table("events").update({"is_cancelled": True}).eq("id", event_id).execute()
        logger.info(f"Event {event_id} marked as cancelled")

        # Fetch all confirmed registrations for this event
        regs_res = supabase.table("registrations") \
            .select("id, user_id, status") \
            .eq("event_id", event_id) \
            .eq("status", "confirmed") \
            .execute()

        registrations = regs_res.data or []
        refund_results = []

        for reg in registrations:
            reg_id = reg["id"]
            refund_info = {"registration_id": reg_id, "status": "skipped", "refund_id": None, "error": None}

            try:
                # Fetch the succeeded payment for this registration
                pay_res = supabase.table("payments") \
                    .select("id, razorpay_payment_id, amount_cents, currency, status") \
                    .eq("registration_id", reg_id) \
                    .eq("status", "succeeded") \
                    .execute()

                if pay_res.data and pay_res.data[0].get("razorpay_payment_id"):
                    payment = pay_res.data[0]
                    payment_id = payment["razorpay_payment_id"]
                    amount_cents = payment.get("amount_cents", 0)

                    # Initiate Razorpay refund
                    refund_response = None
                    if razorpay_service.client and payment_id and not payment_id.startswith("pay_mock"):
                        try:
                            refund_response = razorpay_service.client.payment.refund(
                                payment_id,
                                {"amount": amount_cents, "speed": "normal"}
                            )
                            refund_id = refund_response.get("id")
                            logger.info(f"Razorpay refund initiated: {refund_id} for payment {payment_id}")
                            refund_info["status"] = "refunded"
                            refund_info["refund_id"] = refund_id
                        except Exception as rp_err:
                            logger.warning(f"Razorpay refund failed for payment {payment_id}: {rp_err}")
                            refund_info["status"] = "refund_failed"
                            refund_info["error"] = str(rp_err)
                    else:
                        # Mock / dev mode — no live payment to refund
                        refund_info["status"] = "refunded_mock"
                        logger.info(f"Mock refund for registration {reg_id} (dev mode or mock payment)")

                    # Update payment record to refunded
                    supabase.table("payments").update({
                        "status": "refunded",
                        "refund_id": refund_info.get("refund_id")
                    }).eq("id", payment["id"]).execute()

                # Cancel the registration regardless
                supabase.table("registrations").update({"status": "cancelled"}).eq("id", reg_id).execute()
                if refund_info["status"] == "skipped":
                    refund_info["status"] = "registration_cancelled"

            except Exception as inner_err:
                logger.error(f"Error processing refund for registration {reg_id}: {inner_err}")
                refund_info["status"] = "error"
                refund_info["error"] = str(inner_err)

            refund_results.append(refund_info)

        successful_refunds = sum(1 for r in refund_results if r["status"] in ("refunded", "refunded_mock"))
        failed_refunds = sum(1 for r in refund_results if r["status"] == "refund_failed")

        return {
            "event_id": event_id,
            "is_cancelled": True,
            "total_registrations": len(registrations),
            "refunds_initiated": successful_refunds,
            "refunds_failed": failed_refunds,
            "refund_details": refund_results
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to cancel event {event_id}: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to cancel event: {str(e)}")
