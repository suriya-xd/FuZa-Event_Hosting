import os
import re
import uuid
import json
import logging
from pathlib import Path
from typing import List, Optional
from datetime import datetime, timezone, timedelta
from fastapi import APIRouter, HTTPException, Depends, Query, status
from app.core.config import settings
from app.schemas.event import (
    EventCreate,
    EventUpdate,
    EventResponse,
    ParticipantInfo,
    EventInviteRequest,
    EventPassCreate,
    EventPassResponse
)
from app.core.supabase import get_supabase_admin, get_supabase_anon
from app.core.auth import Caller, current_user, has_role, optional_caller, require_role

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/events", tags=["Events"])
ORGANIZER = [Depends(require_role("organizer"))]

CACHE_DIR = Path(__file__).resolve().parent.parent.parent / "data"
CACHE_FILE = CACHE_DIR / "event_teams_cache.json"
INVITES_CACHE_FILE = CACHE_DIR / "event_invites_cache.json"
REMOVED_CACHE_FILE = CACHE_DIR / "event_removed_cache.json"
PASSES_CACHE_FILE = CACHE_DIR / "event_passes_cache.json"

def _load_json_cache(filepath: Path) -> dict:
    try:
        if filepath.exists():
            with open(filepath, "r", encoding="utf-8") as f:
                return json.load(f)
    except Exception as e:
        logger.warning(f"Could not load cache {filepath.name}: {e}")
    return {}

def _save_json_cache(filepath: Path, data: dict):
    try:
        filepath.parent.mkdir(parents=True, exist_ok=True)
        with open(filepath, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2)
    except Exception as e:
        logger.warning(f"Could not save cache {filepath.name}: {e}")

def load_teams_cache() -> dict:
    return _load_json_cache(CACHE_FILE)

def save_teams_cache(data: dict):
    _save_json_cache(CACHE_FILE, data)

def load_invites_cache() -> dict:
    return _load_json_cache(INVITES_CACHE_FILE)

def save_invites_cache(data: dict):
    _save_json_cache(INVITES_CACHE_FILE, data)

def load_removed_cache() -> dict:
    return _load_json_cache(REMOVED_CACHE_FILE)

def save_removed_cache(data: dict):
    _save_json_cache(REMOVED_CACHE_FILE, data)

def load_passes_cache() -> dict:
    return _load_json_cache(PASSES_CACHE_FILE)

def save_passes_cache(data: dict):
    _save_json_cache(PASSES_CACHE_FILE, data)

META_TAG_REGEX = re.compile(r'<!--fuza_meta:(.*?)-->', re.DOTALL)

def extract_meta_from_description(item: dict) -> dict:
    """Extracts hidden metadata embedded in description when remote DB lacks columns."""
    desc = item.get("description") or ""
    meta = {}
    if "<!--fuza_meta:" in desc:
        match = META_TAG_REGEX.search(desc)
        if match:
            try:
                meta = json.loads(match.group(1))
            except Exception:
                pass
            item["description"] = META_TAG_REGEX.sub("", desc).strip()
    return meta

def embed_meta_in_description(description: Optional[str], meta: dict) -> str:
    """Embeds JSON metadata cleanly into description string."""
    base_desc = META_TAG_REGEX.sub("", description or "").strip()
    clean_meta = {k: v for k, v in (meta or {}).items() if v is not None}
    if not clean_meta:
        return base_desc
    meta_json = json.dumps(clean_meta, separators=(',', ':'))
    return f"{base_desc}<!--fuza_meta:{meta_json}-->" if base_desc else f"<!--fuza_meta:{meta_json}-->"

def generate_slug(title: str) -> str:
    """Creates a URL-safe share slug from title with random suffix."""
    clean = re.sub(r'[^a-zA-Z0-9\s-]', '', title.lower()).strip()
    slug_base = re.sub(r'[\s-]+', '-', clean)
    random_suffix = uuid.uuid4().hex[:6]
    return f"{slug_base[:30]}-{random_suffix}"

# How much of the roster a caller may see:
#   "count"  anonymous visitors: only how many are playing (no profiles are loaded)
#   "public" signed-in players: who is playing, without contact details
#   "full"   organizers: everything, including email, phone and emergency contacts
ROSTER_SELECT = {
    "count": "id, user_id, status, registered_at",
    "public": "id, user_id, status, registered_at, profiles(id, name, username, display_picture_url, position)",
    "full": "id, user_id, status, registered_at, profiles(id, name, username, phone, emergency_contact_name, emergency_contact_phone, display_picture_url, position)",
}
PRIVATE_PARTICIPANT_FIELDS = ("email", "phone", "emergency_contact_name", "emergency_contact_phone", "notes", "invited_by")


def roster_detail_for(caller: Optional[Caller]) -> str:
    if caller is None:
        return "count"
    return "full" if has_role(caller, "organizer") else "public"


def fetch_email_map(supabase) -> dict:
    """Every auth user's email by id. Lists all users, so only call it for organizers."""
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
    return email_map


def resolve_event_participants(supabase, event_id: str, email_map: dict = None, detail: str = "full") -> List[ParticipantInfo]:
    """Combines confirmed registrations and personal guest invites, excluding any removed players.

    `detail` (see ROSTER_SELECT) limits which profile fields are loaded and returned.
    """
    if detail != "full":
        email_map = {}
    elif email_map is None:
        email_map = fetch_email_map(supabase)

    removed_cache = load_removed_cache()
    removed_ids = set(removed_cache.get(str(event_id), []))
    participants_map = {}

    # 1. Query remote confirmed registrations from database
    try:
        reg_res = supabase.table("registrations")\
            .select(ROSTER_SELECT[detail])\
            .eq("event_id", event_id)\
            .eq("status", "confirmed")\
            .order("registered_at", desc=False)\
            .execute()

        for reg in (reg_res.data or []):
            reg_id = str(reg.get("id"))
            u_id = str(reg.get("user_id"))
            if reg_id in removed_ids or u_id in removed_ids:
                continue

            profile = reg.get("profiles") or {}
            name_val = profile.get("name") or profile.get("username") or "Player"
            pos_val = profile.get("position") or "Midfielder"

            reg_at = reg.get("registered_at")
            if isinstance(reg_at, str):
                try:
                    reg_at_dt = datetime.fromisoformat(reg_at.replace("Z", "+00:00"))
                except Exception:
                    reg_at_dt = datetime.now(timezone.utc)
            else:
                reg_at_dt = reg_at or datetime.now(timezone.utc)

            participants_map[u_id] = ParticipantInfo(
                registration_id=reg_id,
                user_id=u_id,
                name=name_val,
                username=profile.get("username"),
                email=email_map.get(u_id) or profile.get("email"),
                phone=profile.get("phone"),
                emergency_contact_name=profile.get("emergency_contact_name"),
                emergency_contact_phone=profile.get("emergency_contact_phone"),
                display_picture_url=profile.get("display_picture_url"),
                position=pos_val,
                status=reg.get("status") or "confirmed",
                registered_at=reg_at_dt,
                is_invited=False,
                invited_by=None,
                notes=None
            )
    except Exception as e:
        logger.warning(f"Error querying remote registrations: {e}")

    # 2. Overlay personal guest invites from persistent cache
    invites_cache = load_invites_cache()
    cached_invites = invites_cache.get(str(event_id), [])
    if not cached_invites:
        try:
            ev_res = supabase.table("events").select("description").eq("id", event_id).execute()
            if not ev_res.data:
                ev_res = supabase.table("events").select("description").eq("share_slug", event_id).execute()
            if ev_res.data:
                meta = extract_meta_from_description({"description": ev_res.data[0].get("description") or ""})
                cached_invites = meta.get("invites", [])
                if cached_invites:
                    invites_cache[str(event_id)] = cached_invites
                    save_invites_cache(invites_cache)
        except Exception:
            pass
    for inv in cached_invites:
        u_id = str(inv.get("user_id"))
        reg_id = str(inv.get("registration_id"))
        if u_id in removed_ids or reg_id in removed_ids:
            continue

        reg_at = inv.get("registered_at")
        if isinstance(reg_at, str):
            try:
                reg_at_dt = datetime.fromisoformat(reg_at.replace("Z", "+00:00"))
            except Exception:
                reg_at_dt = datetime.now(timezone.utc)
        else:
            reg_at_dt = reg_at or datetime.now(timezone.utc)

        participants_map[u_id] = ParticipantInfo(
            registration_id=reg_id,
            user_id=u_id,
            name=inv.get("name") or "Invited Player",
            username=inv.get("username"),
            email=inv.get("email"),
            phone=inv.get("phone"),
            emergency_contact_name=inv.get("emergency_contact_name"),
            emergency_contact_phone=inv.get("emergency_contact_phone"),
            display_picture_url=inv.get("display_picture_url"),
            position=inv.get("position") or "Midfielder",
            status=inv.get("status") or "confirmed",
            registered_at=reg_at_dt,
            is_invited=True,
            invited_by=inv.get("invited_by") or "Admin",
            notes=inv.get("notes")
        )

    participants = list(participants_map.values())
    if detail != "full":
        # Guest invites carry contact details too; drop them for non-organizers.
        blank = {field: None for field in PRIVATE_PARTICIPANT_FIELDS}
        participants = [p.model_copy(update=blank) for p in participants]
    return participants


def roster_response_fields(participants: List[ParticipantInfo], team_allocations, detail: str) -> dict:
    """The roster part of an EventResponse. Anonymous callers get the count but not who's playing."""
    count = len(participants)
    if detail == "count":
        return {"participant_count": count, "participants": [], "team_allocations": {}}
    return {"participant_count": count, "participants": participants, "team_allocations": team_allocations}

@router.get("", response_model=List[EventResponse])
def list_events(
    include_past: bool = Query(False, description="Include past fixtures"),
    limit: int = Query(20, ge=1, le=100),
    caller: Optional[Caller] = Depends(optional_caller),
):
    """Lists events. Defaults to upcoming fixtures ordered by date.

    Anyone can list events; the roster is only included for signed-in callers.
    """
    supabase = get_supabase_admin()
    detail = roster_detail_for(caller)
    try:
        query = supabase.table("events").select("*")
        if not include_past:
            now_iso = datetime.now(timezone.utc).isoformat()
            query = query.gte("event_date", now_iso)
        query = query.order("event_date", desc=False).limit(limit)
        response = query.execute()
        events_data = response.data or []

        teams_cache = load_teams_cache()
        email_map = fetch_email_map(supabase) if detail == "full" else {}

        result = []
        for item in events_data:
            ev_id = str(item["id"])
            participants = resolve_event_participants(supabase, ev_id, email_map, detail=detail)
            count = len(participants)
            is_full = count >= item.get("max_participants", 14)

            # 1. Check if description has embedded metadata (resilient fallback for missing DB columns)
            meta = extract_meta_from_description(item)

            # 2. Overlay cached allocations if remote DB column not present
            cached_data = teams_cache.get(ev_id, {})
            if meta.get("team_allocations") and (not item.get("team_allocations") or item.get("team_allocations") == {}):
                item["team_allocations"] = meta["team_allocations"]
            elif (not item.get("team_allocations") or item.get("team_allocations") == {}) and cached_data.get("team_allocations"):
                item["team_allocations"] = cached_data["team_allocations"]

            if meta.get("game_format") and (not item.get("game_format") or item.get("game_format") == "5v5"):
                item["game_format"] = meta["game_format"]
            elif not item.get("game_format") and cached_data.get("game_format"):
                item["game_format"] = cached_data["game_format"]

            if meta.get("teams_per_session"):
                item["teams_per_session"] = meta["teams_per_session"]
            elif not item.get("teams_per_session") and cached_data.get("teams_per_session"):
                item["teams_per_session"] = cached_data["teams_per_session"]

            result.append(EventResponse(
                **{**item, **roster_response_fields(participants, item.get("team_allocations"), detail)},
                is_full=is_full
            ))
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch events: {str(e)}")

@router.get("/users/search", dependencies=ORGANIZER)
def search_users_to_invite(q: str = Query("", min_length=1)):
    """Search registered users to personally invite them to a game."""
    supabase = get_supabase_admin()
    try:
        res = supabase.table("profiles")\
            .select("id, name, username, phone, display_picture_url, position")\
            .or_(f"name.ilike.%{q}%,username.ilike.%{q}%,phone.ilike.%{q}%")\
            .limit(10)\
            .execute()
        return res.data or []
    except Exception as e:
        logger.warning(f"Error searching users: {e}")
        return []

@router.get("/{event_id_or_slug}", response_model=EventResponse)
def get_event(event_id_or_slug: str, caller: Optional[Caller] = Depends(optional_caller)):
    """Retrieves an event by UUID or share slug. The roster is only included for signed-in callers."""
    supabase = get_supabase_admin()
    detail = roster_detail_for(caller)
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
        event_id = str(event["id"])

        participants = resolve_event_participants(supabase, event_id, detail=detail)
        count = len(participants)
        is_full = count >= event.get("max_participants", 14)

        # 1. Check if description has embedded metadata (resilient fallback for missing DB columns)
        meta = extract_meta_from_description(event)

        # 2. Overlay cached allocations if remote DB column not present
        teams_cache = load_teams_cache()
        cached_data = teams_cache.get(event_id, {})
        if meta.get("team_allocations") and (not event.get("team_allocations") or event.get("team_allocations") == {}):
            event["team_allocations"] = meta["team_allocations"]
        elif (not event.get("team_allocations") or event.get("team_allocations") == {}) and cached_data.get("team_allocations"):
            event["team_allocations"] = cached_data["team_allocations"]

        if meta.get("game_format") and (not event.get("game_format") or event.get("game_format") == "5v5"):
            event["game_format"] = meta["game_format"]
        elif not event.get("game_format") and cached_data.get("game_format"):
            event["game_format"] = cached_data["game_format"]

        if meta.get("teams_per_session"):
            event["teams_per_session"] = meta["teams_per_session"]
        elif not event.get("teams_per_session") and cached_data.get("teams_per_session"):
            event["teams_per_session"] = cached_data["teams_per_session"]

        return EventResponse(
            **{**event, **roster_response_fields(participants, event.get("team_allocations"), detail)},
            is_full=is_full
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch event: {str(e)}")

@router.post("", response_model=EventResponse, status_code=status.HTTP_201_CREATED, dependencies=ORGANIZER)
def create_event(payload: EventCreate):
    """Admin endpoint to create a new fixture."""
    supabase = get_supabase_admin()
    try:
        slug = payload.share_slug or generate_slug(payload.title)
        event_dict = payload.model_dump(mode='json')
        event_dict["share_slug"] = slug

        meta_to_embed = {
            "teams_per_session": payload.teams_per_session,
            "game_format": payload.game_format,
            "team_allocations": payload.team_allocations
        }
        # Embed metadata inside description so Supabase holds it persistently even without migrations
        event_dict["description"] = embed_meta_in_description(event_dict.get("description"), meta_to_embed)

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
        extract_meta_from_description(created)

        ev_id_str = str(created["id"])
        teams_cache = load_teams_cache()
        teams_cache[ev_id_str] = {
            "teams_per_session": payload.teams_per_session or 2,
            "game_format": payload.game_format or "5v5",
            "team_allocations": payload.team_allocations or {}
        }
        save_teams_cache(teams_cache)

        if "teams_per_session" not in created or not created.get("teams_per_session"):
            created["teams_per_session"] = payload.teams_per_session or 2
        if "team_allocations" not in created or not created.get("team_allocations"):
            created["team_allocations"] = payload.team_allocations or {}
        if "game_format" not in created or not created.get("game_format"):
            created["game_format"] = payload.game_format or "5v5"
        return EventResponse(**created, participant_count=0, participants=[], is_full=False)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to create event: {str(e)}")

@router.put("/{event_id}", response_model=EventResponse, dependencies=ORGANIZER)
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

        # Embed metadata in description for persistent fallback in Supabase
        meta_to_embed = {}
        if payload.teams_per_session is not None:
            meta_to_embed["teams_per_session"] = payload.teams_per_session
        elif "teams_per_session" in cached_ev:
            meta_to_embed["teams_per_session"] = cached_ev["teams_per_session"]
        if payload.game_format is not None:
            meta_to_embed["game_format"] = payload.game_format
        elif "game_format" in cached_ev:
            meta_to_embed["game_format"] = cached_ev["game_format"]
        if payload.team_allocations is not None:
            meta_to_embed["team_allocations"] = payload.team_allocations
        elif "team_allocations" in cached_ev:
            meta_to_embed["team_allocations"] = cached_ev["team_allocations"]

        if meta_to_embed:
            existing_desc = payload.description
            if existing_desc is None:
                curr_res = supabase.table("events").select("description").eq("id", event_id).execute()
                if curr_res.data:
                    existing_desc = curr_res.data[0].get("description") or ""
            update_data["description"] = embed_meta_in_description(existing_desc, meta_to_embed)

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


@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT, dependencies=ORGANIZER)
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


@router.post("/{event_id}/cancel", status_code=status.HTTP_200_OK, dependencies=ORGANIZER)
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

@router.post("/{event_id}/invite", response_model=ParticipantInfo, status_code=status.HTTP_201_CREATED, dependencies=ORGANIZER)
def invite_to_event(event_id: str, payload: EventInviteRequest):
    """Admin endpoint to personally invite a player to a game without payment."""
    supabase = get_supabase_admin()
    
    # Check event exists
    res = supabase.table("events").select("*").eq("id", event_id).execute()
    if not res.data:
        raise HTTPException(status_code=404, detail="Event not found")
    event = res.data[0]
    if event.get("is_cancelled"):
        raise HTTPException(status_code=400, detail="Cannot invite to a cancelled fixture")

    guest_id = payload.user_id or f"guest_{uuid.uuid4().hex[:10]}"
    reg_id = f"reg_inv_{uuid.uuid4().hex[:10]}"
    now_dt = datetime.now(timezone.utc)
    now_iso = now_dt.isoformat()
    ev_id_str = str(event_id)

    # Clear any previous removed flag for this user on this event
    removed_cache = load_removed_cache()
    if ev_id_str in removed_cache:
        removed_cache[ev_id_str] = [rid for rid in removed_cache[ev_id_str] if rid not in (guest_id, reg_id)]
        save_removed_cache(removed_cache)

    new_participant_data = {
        "registration_id": reg_id,
        "user_id": guest_id,
        "name": payload.name.strip(),
        "username": None,
        "email": payload.email.strip() if payload.email else None,
        "phone": payload.phone.strip() if payload.phone else None,
        "emergency_contact_name": payload.emergency_contact_name,
        "emergency_contact_phone": payload.emergency_contact_phone,
        "display_picture_url": None,
        "position": payload.position or "Midfielder",
        "status": "confirmed",
        "registered_at": now_dt,
        "is_invited": True,
        "invited_by": "Admin",
        "notes": payload.notes
    }

    # If payload.user_id was provided from an existing profile, enrich from profile
    if payload.user_id:
        try:
            prof_res = supabase.table("profiles").select("*").eq("id", payload.user_id).execute()
            if prof_res.data and len(prof_res.data) > 0:
                p = prof_res.data[0]
                new_participant_data["name"] = p.get("name") or new_participant_data["name"]
                new_participant_data["username"] = p.get("username")
                new_participant_data["display_picture_url"] = p.get("display_picture_url")
                if not new_participant_data["phone"]:
                    new_participant_data["phone"] = p.get("phone")
                if not new_participant_data["emergency_contact_name"]:
                    new_participant_data["emergency_contact_name"] = p.get("emergency_contact_name")
                if not new_participant_data["emergency_contact_phone"]:
                    new_participant_data["emergency_contact_phone"] = p.get("emergency_contact_phone")
        except Exception as e:
            logger.warning(f"Could not enrich user profile: {e}")

    # Persist in invites cache
    invites_cache = load_invites_cache()
    if ev_id_str not in invites_cache:
        invites_cache[ev_id_str] = []
    # Avoid duplicate
    invites_cache[ev_id_str] = [i for i in invites_cache[ev_id_str] if i.get("user_id") != guest_id]
    cache_record = {**new_participant_data, "registered_at": now_iso}
    invites_cache[ev_id_str].append(cache_record)
    save_invites_cache(invites_cache)

    # Insert/update into Supabase registrations table as confirmed
    if payload.user_id:
        try:
            existing_reg = supabase.table("registrations")\
                .select("id")\
                .eq("event_id", str(event["id"]))\
                .eq("user_id", payload.user_id)\
                .execute()
            if existing_reg.data and len(existing_reg.data) > 0:
                supabase.table("registrations")\
                    .update({"status": "confirmed"})\
                    .eq("id", existing_reg.data[0]["id"])\
                    .execute()
                new_participant_data["registration_id"] = str(existing_reg.data[0]["id"])
            else:
                new_reg = supabase.table("registrations").insert({
                    "event_id": str(event["id"]),
                    "user_id": payload.user_id,
                    "status": "confirmed"
                }).execute()
                if new_reg.data and len(new_reg.data) > 0:
                    new_participant_data["registration_id"] = str(new_reg.data[0]["id"])
        except Exception as db_err:
            logger.warning(f"Remote registration insert/update fallback: {db_err}")

    # Persist in Supabase description fuza_meta so guest invites survive restarts
    try:
        ev_desc = event.get("description") or ""
        meta = extract_meta_from_description({"description": ev_desc})
        meta["invites"] = invites_cache.get(ev_id_str, [])
        new_desc = embed_meta_in_description(ev_desc, meta)
        supabase.table("events").update({"description": new_desc}).eq("id", ev_id_str).execute()
    except Exception as e:
        logger.warning(f"Could not persist invites in event description: {e}")

    logger.info(f"Admin invited participant {new_participant_data['name']} to event {event_id} (free of charge)")
    return ParticipantInfo(**new_participant_data)

@router.delete("/{event_id}/participants/{participant_id}", status_code=status.HTTP_200_OK, dependencies=ORGANIZER)
def remove_participant_from_event(event_id: str, participant_id: str):
    """Admin endpoint to remove a participant from a game."""
    supabase = get_supabase_admin()
    ev_id_str = str(event_id)

    # 1. Update remote Supabase registration if exists
    try:
        supabase.table("registrations")\
            .update({"status": "cancelled"})\
            .eq("event_id", event_id)\
            .or_(f"id.eq.{participant_id},user_id.eq.{participant_id}")\
            .execute()
    except Exception as e:
        logger.warning(f"Could not cancel remote registration: {e}")

    # 2. Add to removed cache so it's immediately filtered out
    removed_cache = load_removed_cache()
    if ev_id_str not in removed_cache:
        removed_cache[ev_id_str] = []
    if participant_id not in removed_cache[ev_id_str]:
        removed_cache[ev_id_str].append(participant_id)
    save_removed_cache(removed_cache)

    # 3. Clean from invites cache
    invites_cache = load_invites_cache()
    if ev_id_str in invites_cache:
        invites_cache[ev_id_str] = [
            i for i in invites_cache[ev_id_str]
            if i.get("user_id") != participant_id and i.get("registration_id") != participant_id
        ]
        save_invites_cache(invites_cache)

        try:
            ev_res = supabase.table("events").select("description").eq("id", event_id).execute()
            if ev_res.data:
                ev_desc = ev_res.data[0].get("description") or ""
                meta = extract_meta_from_description({"description": ev_desc})
                meta["invites"] = invites_cache[ev_id_str]
                new_desc = embed_meta_in_description(ev_desc, meta)
                supabase.table("events").update({"description": new_desc}).eq("id", event_id).execute()
        except Exception:
            pass

    # 4. Clean from tactical pitch team allocations
    teams_cache = load_teams_cache()
    cached_ev = teams_cache.get(ev_id_str, {})
    allocs = cached_ev.get("team_allocations", {})
    updated_allocs = {
        k: v for k, v in allocs.items()
        if v.get("user_id") != participant_id
    }
    if len(updated_allocs) != len(allocs):
        cached_ev["team_allocations"] = updated_allocs
        teams_cache[ev_id_str] = cached_ev
        save_teams_cache(teams_cache)
        try:
            supabase.table("events").update({"team_allocations": updated_allocs}).eq("id", event_id).execute()
        except Exception:
            pass

    logger.info(f"Participant {participant_id} removed from event {event_id} by admin")
    return {
        "success": True,
        "message": "Participant removed from game",
        "event_id": event_id,
        "removed_id": participant_id
    }

@router.post("/{event_id}/passes", response_model=EventPassResponse, status_code=status.HTTP_201_CREATED, dependencies=ORGANIZER)
def create_event_pass(event_id: str, payload: EventPassCreate):
    """Admin creates a personal free VIP pass link for a game."""
    supabase = get_supabase_admin()
    res = supabase.table("events").select("id, title, share_slug, description").eq("id", event_id).execute()
    if not res.data:
        res = supabase.table("events").select("id, title, share_slug, description").eq("share_slug", event_id).execute()
        if not res.data:
            raise HTTPException(status_code=404, detail="Event fixture not found")
    event = res.data[0]
    real_event_id = str(event["id"])
    slug = event.get("share_slug") or real_event_id

    token = f"pass_{uuid.uuid4().hex[:12]}"
    pass_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc)
    expires_at = now + timedelta(days=payload.expiry_days)

    user_app_base = os.getenv("USER_APP_URL", getattr(settings, "USER_APP_URL", "https://fuza.vercel.app")).rstrip("/")
    pass_obj = {
        "id": pass_id,
        "event_id": real_event_id,
        "token": token,
        "recipient_name": payload.recipient_name,
        "pass_url": f"{user_app_base}/event/{slug}?vip_pass={token}",
        "max_uses": payload.max_uses,
        "times_used": 0,
        "status": "active",
        "notes": payload.notes,
        "expires_at": expires_at.isoformat(),
        "created_at": now.isoformat()
    }

    passes_cache = load_passes_cache()
    if real_event_id not in passes_cache:
        passes_cache[real_event_id] = []
    passes_cache[real_event_id].append(pass_obj)
    save_passes_cache(passes_cache)

    # Persist in Supabase description fuza_meta so pass survives Render restarts
    try:
        ev_desc = event.get("description") or ""
        meta = extract_meta_from_description({"description": ev_desc})
        meta_passes = meta.get("passes", [])
        meta_passes.append(pass_obj)
        meta["passes"] = meta_passes
        new_desc = embed_meta_in_description(ev_desc, meta)
        supabase.table("events").update({"description": new_desc}).eq("id", real_event_id).execute()
    except Exception as e:
        logger.warning(f"Could not persist pass in event description: {e}")

    return EventPassResponse(**pass_obj)

@router.get("/{event_id}/passes", response_model=List[EventPassResponse], dependencies=ORGANIZER)
def list_event_passes(event_id: str):
    """Lists all free passes created for an event fixture."""
    passes_cache = load_passes_cache()
    passes = passes_cache.get(str(event_id), [])
    
    # If not in cache (e.g. Render restarted), recover from Supabase description fuza_meta
    if not passes:
        try:
            supabase = get_supabase_admin()
            res = supabase.table("events").select("id, description").eq("id", event_id).execute()
            if not res.data:
                res = supabase.table("events").select("id, description").eq("share_slug", event_id).execute()
            if res.data:
                ev = res.data[0]
                meta = extract_meta_from_description({"description": ev.get("description") or ""})
                meta_passes = meta.get("passes", [])
                if meta_passes:
                    passes = meta_passes
                    passes_cache[str(ev["id"])] = passes
                    save_passes_cache(passes_cache)
        except Exception:
            pass

    user_app_base = os.getenv("USER_APP_URL", getattr(settings, "USER_APP_URL", "https://fuza.vercel.app")).rstrip("/")
    normalized_passes = []
    for p in passes:
        item = dict(p)
        if "pass_url" in item and ("fuza.app" in item["pass_url"] or "fu-za-event-hosting" in item["pass_url"]):
            tok = item.get("token")
            item["pass_url"] = f"{user_app_base}/event/{event_id}?vip_pass={tok}"
        normalized_passes.append(EventPassResponse(**item))

    return normalized_passes

@router.delete("/{event_id}/passes/{pass_id}", status_code=status.HTTP_200_OK, dependencies=ORGANIZER)
def revoke_event_pass(event_id: str, pass_id: str):
    """Admin revokes a free VIP match pass."""
    passes_cache = load_passes_cache()
    ev_id_str = str(event_id)
    if ev_id_str in passes_cache:
        passes_cache[ev_id_str] = [
            p for p in passes_cache[ev_id_str]
            if p.get("id") != pass_id and p.get("token") != pass_id
        ]
        save_passes_cache(passes_cache)

    try:
        supabase = get_supabase_admin()
        res = supabase.table("events").select("id, description").eq("id", event_id).execute()
        if not res.data:
            res = supabase.table("events").select("id, description").eq("share_slug", event_id).execute()
        if res.data:
            ev = res.data[0]
            real_id = str(ev["id"])
            ev_desc = ev.get("description") or ""
            meta = extract_meta_from_description({"description": ev_desc})
            meta_passes = [p for p in meta.get("passes", []) if p.get("id") != pass_id and p.get("token") != pass_id]
            meta["passes"] = meta_passes
            new_desc = embed_meta_in_description(ev_desc, meta)
            supabase.table("events").update({"description": new_desc}).eq("id", real_id).execute()
    except Exception:
        pass

    return {"success": True, "message": "Pass revoked successfully"}

@router.get("/{event_id}/validate-pass")
def validate_event_pass(event_id: str, pass_token: str = Query(...)):
    """Validates if a VIP pass token is active and valid for this fixture."""
    passes_cache = load_passes_cache()
    supabase = get_supabase_admin()

    # Resolve event
    res = supabase.table("events").select("id, title, share_slug, description").eq("id", event_id).execute()
    if not res.data:
        res = supabase.table("events").select("id, title, share_slug, description").eq("share_slug", event_id).execute()
        if not res.data:
            return {"valid": False, "reason": "not_found", "message": "Event fixture not found"}
    event = res.data[0]
    real_event_id = str(event["id"])

    # Load passes from Supabase description fuza_meta
    ev_desc = event.get("description") or ""
    meta = extract_meta_from_description({"description": ev_desc})
    meta_passes = meta.get("passes", [])
    if meta_passes:
        current_list = passes_cache.get(real_event_id, [])
        tokens_in_cache = {p["token"] for p in current_list if "token" in p}
        for mp in meta_passes:
            if mp.get("token") not in tokens_in_cache:
                current_list.append(mp)
        passes_cache[real_event_id] = current_list

    # Search for matching pass
    matched_pass = None
    for key in (real_event_id, str(event_id)):
        for p in passes_cache.get(key, []):
            if p.get("token") == pass_token:
                matched_pass = p
                break
        if matched_pass:
            break

    if not matched_pass:
        for ev_k, plist in passes_cache.items():
            for p in plist:
                if p.get("token") == pass_token:
                    matched_pass = p
                    break
            if matched_pass:
                break

    if not matched_pass:
        return {"valid": False, "reason": "not_found", "message": "Invalid VIP pass link."}

    # Check expiration
    if matched_pass.get("expires_at"):
        try:
            exp_dt = datetime.fromisoformat(matched_pass["expires_at"].replace("Z", "+00:00"))
            if datetime.now(timezone.utc) > exp_dt:
                matched_pass["status"] = "expired"
                save_passes_cache(passes_cache)
                return {"valid": False, "reason": "expired", "message": "This VIP pass link has expired."}
        except Exception:
            pass

    if matched_pass.get("status") != "active":
        return {"valid": False, "reason": matched_pass.get("status"), "message": f"This VIP pass is no longer active ({matched_pass.get('status')})."}

    if (matched_pass.get("times_used") or 0) >= matched_pass.get("max_uses", 1):
        return {"valid": False, "reason": "claimed", "message": "This VIP pass has already been claimed."}

    return {
        "valid": True,
        "token": pass_token,
        "recipient_name": matched_pass.get("recipient_name") or "VIP Guest",
        "notes": matched_pass.get("notes"),
        "status": "active"
    }

@router.post("/{event_id}/claim-pass")
def claim_event_pass(event_id: str, pass_token: str = Query(...), caller: Caller = Depends(current_user)):
    """User claims a free VIP match pass to join without paying."""
    passes_cache = load_passes_cache()
    supabase = get_supabase_admin()

    # Resolve event
    res = supabase.table("events").select("id, title, share_slug, description").eq("id", event_id).execute()
    if not res.data:
        res = supabase.table("events").select("id, title, share_slug, description").eq("share_slug", event_id).execute()
        if not res.data:
            raise HTTPException(status_code=404, detail="Event fixture not found")
    event = res.data[0]
    real_event_id = str(event["id"])

    # Load passes from Supabase description fuza_meta
    ev_desc = event.get("description") or ""
    meta = extract_meta_from_description({"description": ev_desc})
    meta_passes = meta.get("passes", [])
    if meta_passes:
        current_list = passes_cache.get(real_event_id, [])
        tokens_in_cache = {p["token"] for p in current_list if "token" in p}
        for mp in meta_passes:
            if mp.get("token") not in tokens_in_cache:
                current_list.append(mp)
        passes_cache[real_event_id] = current_list

    # Search for matching pass under real_event_id or across all events
    matched_pass = None
    matched_ev_key = real_event_id

    for key in (real_event_id, str(event_id)):
        for p in passes_cache.get(key, []):
            if p.get("token") == pass_token:
                matched_pass = p
                matched_ev_key = key
                break
        if matched_pass:
            break

    if not matched_pass:
        for ev_k, plist in passes_cache.items():
            for p in plist:
                if p.get("token") == pass_token:
                    matched_pass = p
                    matched_ev_key = ev_k
                    break
            if matched_pass:
                break

    if not matched_pass:
        raise HTTPException(status_code=400, detail="Invalid, expired, or already claimed pass token")

    # Check expiration
    if matched_pass.get("expires_at"):
        try:
            exp_dt = datetime.fromisoformat(matched_pass["expires_at"].replace("Z", "+00:00"))
            if datetime.now(timezone.utc) > exp_dt:
                matched_pass["status"] = "expired"
                save_passes_cache(passes_cache)
                raise HTTPException(status_code=400, detail="This VIP pass link has expired")
        except HTTPException:
            raise
        except Exception:
            pass

    if matched_pass.get("status") != "active":
        raise HTTPException(status_code=400, detail=f"This VIP pass is no longer active (status: {matched_pass.get('status')})")

    # Mark pass as used / claimed
    matched_pass["times_used"] = (matched_pass.get("times_used") or 0) + 1
    if matched_pass["times_used"] >= matched_pass.get("max_uses", 1):
        matched_pass["status"] = "claimed"
    
    # Ensure real_event_id in passes_cache has the updated matched_pass
    ev_passes = passes_cache.get(real_event_id, [])
    found = False
    for i, p in enumerate(ev_passes):
        if p.get("token") == pass_token:
            ev_passes[i] = matched_pass
            found = True
            break
    if not found:
        ev_passes.append(matched_pass)
    passes_cache[real_event_id] = ev_passes
    save_passes_cache(passes_cache)

    # Persist updated pass status in Supabase event description
    try:
        updated_passes = passes_cache.get(real_event_id, [])
        meta["passes"] = updated_passes
        new_desc = embed_meta_in_description(ev_desc, meta)
        supabase.table("events").update({"description": new_desc}).eq("id", real_event_id).execute()
    except Exception as e:
        logger.warning(f"Could not persist pass claim in event description: {e}")

    # Register user as confirmed participant
    return invite_to_event(
        event_id=real_event_id,
        payload=EventInviteRequest(
            name=matched_pass.get("recipient_name") or "VIP Guest",
            user_id=caller.id,
            notes=f"Claimed VIP Pass: {pass_token}"
        )
    )
