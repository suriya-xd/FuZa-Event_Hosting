import os
import re
import uuid
import json
import secrets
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
from app.core.supabase import get_supabase_admin
from app.core.auth import Caller, current_user, has_role, optional_caller, require_role
from app.core.rate_limit import rate_limit
from app.api.v1.registrations import raise_for_registration_error

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/events", tags=["Events"])
ORGANIZER = [Depends(require_role("organizer"))]

# Only non-sensitive layout settings are cached on disk (fallback for databases that predate
# the teams_per_session / game_format / team_allocations columns). Guest invites and VIP
# passes live in the event_guests / event_passes tables.
CACHE_DIR = Path(__file__).resolve().parent.parent.parent / "data"
CACHE_FILE = CACHE_DIR / "event_teams_cache.json"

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

META_TAG_REGEX = re.compile(r'<!--fuza_meta:(.*?)-->', re.DOTALL)
# Keys allowed in the description metadata. Anything else (e.g. legacy "passes" / "invites")
# is dropped on the next write so secrets and contact details never land in public text.
META_KEYS = ("teams_per_session", "game_format", "team_allocations")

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
    return meta if isinstance(meta, dict) else {}

def embed_meta_in_description(description: Optional[str], meta: dict) -> str:
    """Embeds JSON layout metadata cleanly into description string."""
    base_desc = META_TAG_REGEX.sub("", description or "").strip()
    clean_meta = {k: v for k, v in (meta or {}).items() if k in META_KEYS and v is not None}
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

def _as_uuid(value: Optional[str]) -> Optional[str]:
    try:
        return str(uuid.UUID(str(value)))
    except (ValueError, TypeError, AttributeError):
        return None

def _parse_dt(value) -> datetime:
    if isinstance(value, datetime):
        return value
    if isinstance(value, str):
        try:
            return datetime.fromisoformat(value.replace("Z", "+00:00"))
        except ValueError:
            pass
    return datetime.now(timezone.utc)

def _user_app_base() -> str:
    return os.getenv("USER_APP_URL", settings.USER_APP_URL).rstrip("/")

# How much of the roster a caller may see:
#   "count"  anonymous visitors: only how many are playing (no profiles are loaded)
#   "public" signed-in players: who is playing, without contact details
#   "full"   organizers: everything, including email, phone and emergency contacts
ROSTER_SELECT = {
    "count": "id, user_id, status, registered_at",
    "public": "id, user_id, status, registered_at, profiles(id, name, username, display_picture_url, position)",
    "full": "id, user_id, status, registered_at, profiles(id, name, username, phone, emergency_contact_name, emergency_contact_phone, display_picture_url, position)",
}
GUEST_SELECT = {
    "count": "id, user_id",
    "public": "id, user_id, name, position, invited_by, created_at",
    "full": "*",
}
PRIVATE_PARTICIPANT_FIELDS = ("email", "phone", "emergency_contact_name", "emergency_contact_phone", "notes", "invited_by")


def roster_detail_for(caller: Optional[Caller]) -> str:
    if caller is None:
        return "count"
    return "full" if has_role(caller, "organizer") else "public"


def fetch_email_map(supabase, user_ids) -> dict:
    """Emails for just these users (organizer roster view).

    Uses the get_user_emails() database function so only id + email cross the wire, instead
    of listing every auth user with their full metadata (which was also capped at one page).
    """
    ids = sorted({str(u) for u in user_ids if _as_uuid(u)})
    if not ids:
        return {}
    try:
        res = supabase.rpc("get_user_emails", {"p_user_ids": ids}).execute()
        return {str(r["id"]): r.get("email") for r in (res.data or [])}
    except Exception as e:
        logger.warning(f"Could not fetch user emails: {e}")
        return {}


def roster_counts(supabase, event_ids) -> dict:
    """Players per event for list views, without loading any profiles.

    Same rule as resolve_event_participants: confirmed registrations plus walk-in guests
    (guests with an account are already counted through their registration).
    """
    ids = [str(i) for i in event_ids]
    counts = {i: 0 for i in ids}
    if not ids:
        return counts
    try:
        regs = supabase.table("registrations").select("event_id")\
            .in_("event_id", ids).eq("status", "confirmed").execute()
        for r in regs.data or []:
            counts[str(r["event_id"])] = counts.get(str(r["event_id"]), 0) + 1
        guests = supabase.table("event_guests").select("event_id")\
            .in_("event_id", ids).is_("user_id", "null").execute()
        for g in guests.data or []:
            counts[str(g["event_id"])] = counts.get(str(g["event_id"]), 0) + 1
    except Exception as e:
        logger.warning(f"Could not count rosters: {e}")
    return counts


def guest_participant(guest: dict, profile: Optional[dict] = None) -> ParticipantInfo:
    """A ParticipantInfo for an event_guests row. Walk-in guests get a `guest_<id>` user id."""
    profile = profile or {}
    guest_id = str(guest.get("id"))
    return ParticipantInfo(
        registration_id=guest_id,
        user_id=str(guest["user_id"]) if guest.get("user_id") else f"guest_{guest_id}",
        name=guest.get("name") or profile.get("name") or "Invited Player",
        username=profile.get("username"),
        email=guest.get("email"),
        phone=guest.get("phone") or profile.get("phone"),
        emergency_contact_name=guest.get("emergency_contact_name") or profile.get("emergency_contact_name"),
        emergency_contact_phone=guest.get("emergency_contact_phone") or profile.get("emergency_contact_phone"),
        display_picture_url=profile.get("display_picture_url"),
        position=guest.get("position") or profile.get("position") or "Midfielder",
        status="confirmed",
        registered_at=_parse_dt(guest.get("created_at")),
        is_invited=True,
        invited_by=guest.get("invited_by") or "Admin",
        notes=guest.get("notes"),
    )


def resolve_event_participants(supabase, event_id: str, detail: str = "full") -> List[ParticipantInfo]:
    """Combines confirmed registrations and personal guest invites for one event.

    `detail` (see ROSTER_SELECT) limits which profile fields are loaded and returned.
    """
    participants_map = {}
    profiles_by_user = {}

    # 1. Confirmed registrations
    try:
        reg_res = supabase.table("registrations")\
            .select(ROSTER_SELECT[detail])\
            .eq("event_id", event_id)\
            .eq("status", "confirmed")\
            .order("registered_at", desc=False)\
            .execute()

        for reg in (reg_res.data or []):
            u_id = str(reg.get("user_id"))
            profile = reg.get("profiles") or {}
            profiles_by_user[u_id] = profile
            participants_map[u_id] = ParticipantInfo(
                registration_id=str(reg.get("id")),
                user_id=u_id,
                name=profile.get("name") or profile.get("username") or "Player",
                username=profile.get("username"),
                email=None,
                phone=profile.get("phone"),
                emergency_contact_name=profile.get("emergency_contact_name"),
                emergency_contact_phone=profile.get("emergency_contact_phone"),
                display_picture_url=profile.get("display_picture_url"),
                position=profile.get("position") or "Midfielder",
                status=reg.get("status") or "confirmed",
                registered_at=_parse_dt(reg.get("registered_at")),
                is_invited=False,
                invited_by=None,
                notes=None
            )
    except Exception as e:
        logger.warning(f"Error querying registrations for {event_id}: {e}")

    if detail == "full" and participants_map:
        emails = fetch_email_map(supabase, participants_map.keys())
        for u_id, p in participants_map.items():
            if emails.get(u_id):
                participants_map[u_id] = p.model_copy(update={"email": emails[u_id]})

    # 2. Personal guest invites. A guest with an account only counts while their
    #    registration is confirmed (organizer removal cancels it).
    try:
        guest_res = supabase.table("event_guests").select(GUEST_SELECT[detail]).eq("event_id", event_id).execute()
        for guest in (guest_res.data or []):
            u_id = str(guest["user_id"]) if guest.get("user_id") else None
            if u_id and u_id not in participants_map:
                continue
            p = guest_participant(guest, profiles_by_user.get(u_id))
            if u_id:
                p = p.model_copy(update={"registration_id": participants_map[u_id].registration_id})
            participants_map[p.user_id] = p
    except Exception as e:
        logger.warning(f"Error querying guests for {event_id}: {e}")

    participants = list(participants_map.values())
    if detail != "full":
        blank = {field: None for field in PRIVATE_PARTICIPANT_FIELDS}
        participants = [p.model_copy(update=blank) for p in participants]
    return participants


def roster_response_fields(participants: List[ParticipantInfo], team_allocations, detail: str) -> dict:
    """The roster part of an EventResponse. Anonymous callers get the count but not who's playing."""
    count = len(participants)
    if detail == "count":
        return {"participant_count": count, "participants": [], "team_allocations": {}}
    return {"participant_count": count, "participants": participants, "team_allocations": team_allocations}


def _apply_layout_meta(item: dict, cached_data: dict) -> None:
    """Fills team layout fields from description metadata or the on-disk cache when the columns are empty."""
    meta = extract_meta_from_description(item)
    if meta.get("team_allocations") and not item.get("team_allocations"):
        item["team_allocations"] = meta["team_allocations"]
    elif not item.get("team_allocations") and cached_data.get("team_allocations"):
        item["team_allocations"] = cached_data["team_allocations"]

    if meta.get("game_format") and (not item.get("game_format") or item.get("game_format") == "5v5"):
        item["game_format"] = meta["game_format"]
    elif not item.get("game_format") and cached_data.get("game_format"):
        item["game_format"] = cached_data["game_format"]

    if meta.get("teams_per_session"):
        item["teams_per_session"] = meta["teams_per_session"]
    elif not item.get("teams_per_session") and cached_data.get("teams_per_session"):
        item["teams_per_session"] = cached_data["teams_per_session"]


@router.get("", response_model=List[EventResponse])
def list_events(
    include_past: bool = Query(False, description="Include past fixtures"),
    limit: int = Query(20, ge=1, le=100),
    caller: Optional[Caller] = Depends(optional_caller),
):
    """Lists events. Defaults to upcoming fixtures ordered by date.

    Lists carry only how many are playing, never who: the full roster comes from
    GET /events/{id}. Signed-in callers also get the team allocations (to show their own team).
    """
    supabase = get_supabase_admin()
    try:
        query = supabase.table("events").select("*")
        if include_past:
            # The newest `limit` fixtures (all upcoming plus the latest past ones), returned
            # oldest first. Taking the oldest `limit` instead would hide new fixtures once
            # more than `limit` had ever been created.
            events_data = query.order("event_date", desc=True).limit(limit).execute().data or []
            events_data.reverse()
        else:
            query = query.gte("event_date", datetime.now(timezone.utc).isoformat())
            events_data = query.order("event_date", desc=False).limit(limit).execute().data or []

        teams_cache = load_teams_cache()
        counts = roster_counts(supabase, [item["id"] for item in events_data])

        result = []
        for item in events_data:
            ev_id = str(item["id"])
            count = counts.get(ev_id, 0)
            _apply_layout_meta(item, teams_cache.get(ev_id, {}))
            result.append(EventResponse(
                **{
                    **item,
                    "participant_count": count,
                    "participants": [],
                    "team_allocations": item.get("team_allocations") if caller else {},
                },
                is_full=count >= item.get("max_participants", 14),
            ))
        return result
    except Exception as e:
        logger.error(f"Failed to list events: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch events")

# PostgREST treats these as syntax inside an or=(...) filter.
_FILTER_SYNTAX = re.compile(r"[,()*\\:\"']")

@router.get("/users/search", dependencies=ORGANIZER)
def search_users_to_invite(q: str = Query("", min_length=1, max_length=64)):
    """Search registered users to personally invite them to a game."""
    term = _FILTER_SYNTAX.sub(" ", q).strip()
    if not term:
        return []
    supabase = get_supabase_admin()
    try:
        res = supabase.table("profiles")\
            .select("id, name, username, phone, display_picture_url, position")\
            .or_(f"name.ilike.%{term}%,username.ilike.%{term}%,phone.ilike.%{term}%")\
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
        column = "id" if _as_uuid(event_id_or_slug) else "share_slug"
        res = supabase.table("events").select("*").eq(column, event_id_or_slug).execute()
        if not res.data:
            raise HTTPException(status_code=404, detail="Event fixture not found")

        event = res.data[0]
        event_id = str(event["id"])
        participants = resolve_event_participants(supabase, event_id, detail=detail)
        is_full = len(participants) >= event.get("max_participants", 14)
        _apply_layout_meta(event, load_teams_cache().get(event_id, {}))

        return EventResponse(
            **{**event, **roster_response_fields(participants, event.get("team_allocations"), detail)},
            is_full=is_full
        )
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to fetch event {event_id_or_slug}: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch event")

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

        if not created.get("teams_per_session"):
            created["teams_per_session"] = payload.teams_per_session or 2
        if not created.get("team_allocations"):
            created["team_allocations"] = payload.team_allocations or {}
        if not created.get("game_format"):
            created["game_format"] = payload.game_format or "5v5"
        return EventResponse(**created, participant_count=0, participants=[], is_full=False)
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to create event: {e}")
        raise HTTPException(status_code=500, detail="Failed to create event")

@router.put("/{event_id}", response_model=EventResponse)
def update_event(event_id: str, payload: EventUpdate, caller: Caller = Depends(require_role("organizer"))):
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

        # Embed metadata in description for persistent fallback in Supabase.
        # Start from the metadata already stored on the row: the on-disk cache is wiped on
        # every redeploy, so rebuilding from it alone would silently drop the game format and
        # team count whenever only the allocations are saved.
        curr_res = supabase.table("events").select("description").eq("id", event_id).execute()
        stored_desc = (curr_res.data[0].get("description") or "") if curr_res.data else ""
        meta_to_embed = extract_meta_from_description({"description": stored_desc})
        for key in META_KEYS:
            if getattr(payload, key) is not None:
                meta_to_embed[key] = getattr(payload, key)
            elif key in cached_ev and key not in meta_to_embed:
                meta_to_embed[key] = cached_ev[key]

        if meta_to_embed:
            base_desc = payload.description if payload.description is not None else stored_desc
            update_data["description"] = embed_meta_in_description(base_desc, meta_to_embed)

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

        # Pass the caller explicitly: called directly, get_event's Depends() default would be used
        # as the caller and the request would fail after the update had already been written.
        return get_event(event_id, caller)
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to update event {event_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to update event")


@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT, dependencies=ORGANIZER)
def delete_event(event_id: str):
    """Admin endpoint to permanently delete a fixture."""
    supabase = get_supabase_admin()
    try:
        res = supabase.table("events").select("id").eq("id", event_id).execute()
        if not res.data:
            raise HTTPException(status_code=404, detail="Event not found")

        supabase.table("events").delete().eq("id", event_id).execute()
        logger.info(f"Event {event_id} permanently deleted")
        return None
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to delete event {event_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to delete event")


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
        event_res = supabase.table("events").select("*").eq("id", event_id).execute()
        if not event_res.data:
            raise HTTPException(status_code=404, detail="Event not found")

        event = event_res.data[0]
        if event.get("is_cancelled"):
            raise HTTPException(status_code=409, detail="Event is already cancelled")

        supabase.table("events").update({"is_cancelled": True}).eq("id", event_id).execute()
        logger.info(f"Event {event_id} marked as cancelled")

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
                pay_res = supabase.table("payments") \
                    .select("id, razorpay_payment_id, amount_cents, currency, status") \
                    .eq("registration_id", reg_id) \
                    .eq("status", "succeeded") \
                    .execute()

                if pay_res.data and pay_res.data[0].get("razorpay_payment_id"):
                    payment = pay_res.data[0]
                    payment_id = payment["razorpay_payment_id"]
                    amount_cents = payment.get("amount_cents", 0)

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
                            refund_info["error"] = "Refund could not be initiated with Razorpay"
                    else:
                        refund_info["status"] = "refunded_mock"
                        logger.info(f"Mock refund for registration {reg_id} (dev mode or mock payment)")

                    supabase.table("payments").update({
                        "status": "refunded",
                        "refund_id": refund_info.get("refund_id")
                    }).eq("id", payment["id"]).execute()

                supabase.table("registrations").update({"status": "cancelled"}).eq("id", reg_id).execute()
                if refund_info["status"] == "skipped":
                    refund_info["status"] = "registration_cancelled"

            except Exception as inner_err:
                logger.error(f"Error processing refund for registration {reg_id}: {inner_err}")
                refund_info["status"] = "error"
                refund_info["error"] = "Could not process this registration"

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
        raise HTTPException(status_code=500, detail="Failed to cancel event")


@router.post("/{event_id}/invite", response_model=ParticipantInfo, status_code=status.HTTP_201_CREATED, dependencies=ORGANIZER)
def invite_to_event(event_id: str, payload: EventInviteRequest):
    """Admin endpoint to personally invite a player to a game without payment."""
    supabase = get_supabase_admin()

    res = supabase.table("events").select("id, is_cancelled").eq("id", event_id).execute()
    if not res.data:
        raise HTTPException(status_code=404, detail="Event not found")
    event = res.data[0]
    if event.get("is_cancelled"):
        raise HTTPException(status_code=400, detail="Cannot invite to a cancelled fixture")
    real_event_id = str(event["id"])

    user_id = None
    profile = {}
    if payload.user_id:
        user_id = _as_uuid(payload.user_id)
        if not user_id:
            raise HTTPException(status_code=400, detail="user_id must be a valid user id")
        prof_res = supabase.table("profiles").select("*").eq("id", user_id).execute()
        if not prof_res.data:
            raise HTTPException(status_code=404, detail="User not found")
        profile = prof_res.data[0]

    guest_row = {
        "event_id": real_event_id,
        "user_id": user_id,
        "name": profile.get("name") or payload.name.strip(),
        "email": payload.email.strip() if payload.email else None,
        "phone": (payload.phone.strip() if payload.phone else None) or profile.get("phone"),
        "emergency_contact_name": payload.emergency_contact_name or profile.get("emergency_contact_name"),
        "emergency_contact_phone": payload.emergency_contact_phone or profile.get("emergency_contact_phone"),
        "position": payload.position or profile.get("position") or "Midfielder",
        "notes": payload.notes,
        "invited_by": "Admin",
    }

    try:
        if user_id:
            guest_res = supabase.table("event_guests").upsert(guest_row, on_conflict="event_id,user_id").execute()
            supabase.table("registrations").upsert(
                {"event_id": real_event_id, "user_id": user_id, "status": "confirmed"},
                on_conflict="event_id,user_id",
            ).execute()
        else:
            guest_res = supabase.table("event_guests").insert(guest_row).execute()
    except Exception as e:
        logger.error(f"Failed to invite participant to {event_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to invite participant")

    saved = (guest_res.data or [None])[0]
    if not saved:
        raise HTTPException(status_code=500, detail="Failed to invite participant")
    logger.info(f"Admin invited participant {saved.get('name')} to event {event_id} (free of charge)")
    return guest_participant(saved, profile)


@router.delete("/{event_id}/participants/{participant_id}", status_code=status.HTTP_200_OK, dependencies=ORGANIZER)
def remove_participant_from_event(event_id: str, participant_id: str):
    """Admin endpoint to remove a participant (registered player or guest) from a game.

    `participant_id` is a user id, registration id, guest id, or `guest_<guest id>`.
    """
    target = _as_uuid(participant_id.removeprefix("guest_"))
    if not target:
        raise HTTPException(status_code=400, detail="Invalid participant id")
    supabase = get_supabase_admin()

    try:
        if not participant_id.startswith("guest_"):
            for column in ("id", "user_id"):
                supabase.table("registrations").update({"status": "cancelled"})\
                    .eq("event_id", event_id).eq(column, target).execute()
        for column in ("id", "user_id"):
            supabase.table("event_guests").delete().eq("event_id", event_id).eq(column, target).execute()
    except Exception as e:
        logger.error(f"Failed to remove participant {participant_id} from {event_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to remove participant")

    # Clean from tactical pitch team allocations
    try:
        ev_res = supabase.table("events").select("team_allocations").eq("id", event_id).execute()
        stored = (ev_res.data[0].get("team_allocations") if ev_res.data else None) or {}
    except Exception:
        stored = {}
    teams_cache = load_teams_cache()
    cached_ev = teams_cache.get(str(event_id), {})
    allocs = stored if isinstance(stored, dict) and stored else cached_ev.get("team_allocations", {})
    removed_ids = {participant_id, target}
    updated_allocs = {k: v for k, v in allocs.items() if not (isinstance(v, dict) and v.get("user_id") in removed_ids)}
    if len(updated_allocs) != len(allocs):
        cached_ev["team_allocations"] = updated_allocs
        teams_cache[str(event_id)] = cached_ev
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


def _resolve_event(supabase, event_id_or_slug: str, columns: str = "id, share_slug") -> dict:
    column = "id" if _as_uuid(event_id_or_slug) else "share_slug"
    res = supabase.table("events").select(columns).eq(column, event_id_or_slug).execute()
    if not res.data:
        raise HTTPException(status_code=404, detail="Event fixture not found")
    return res.data[0]


def _pass_response(row: dict, slug: str) -> EventPassResponse:
    return EventPassResponse(
        id=str(row["id"]),
        event_id=str(row["event_id"]),
        token=row["token"],
        recipient_name=row.get("recipient_name"),
        pass_url=f"{_user_app_base()}/event/{slug}?vip_pass={row['token']}",
        max_uses=row.get("max_uses", 1),
        times_used=row.get("times_used", 0),
        status=row.get("status", "active"),
        notes=row.get("notes"),
        expires_at=row["expires_at"],
        created_at=row["created_at"],
    )


@router.post("/{event_id}/passes", response_model=EventPassResponse, status_code=status.HTTP_201_CREATED, dependencies=ORGANIZER)
def create_event_pass(event_id: str, payload: EventPassCreate):
    """Admin creates a personal free VIP pass link for a game."""
    supabase = get_supabase_admin()
    event = _resolve_event(supabase, event_id)
    now = datetime.now(timezone.utc)
    row = {
        "event_id": str(event["id"]),
        "token": f"pass_{secrets.token_urlsafe(18)}",
        "recipient_name": payload.recipient_name,
        "notes": payload.notes,
        "max_uses": payload.max_uses,
        "times_used": 0,
        "status": "active",
        "expires_at": (now + timedelta(days=payload.expiry_days)).isoformat(),
        "created_at": now.isoformat(),
    }
    try:
        res = supabase.table("event_passes").insert(row).execute()
    except Exception as e:
        logger.error(f"Failed to create pass for {event_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to create VIP pass")
    if not res.data:
        raise HTTPException(status_code=500, detail="Failed to create VIP pass")
    return _pass_response(res.data[0], event.get("share_slug") or event["id"])


@router.get("/{event_id}/passes", response_model=List[EventPassResponse], dependencies=ORGANIZER)
def list_event_passes(event_id: str):
    """Lists all free passes created for an event fixture."""
    supabase = get_supabase_admin()
    event = _resolve_event(supabase, event_id)
    try:
        res = supabase.table("event_passes").select("*").eq("event_id", str(event["id"]))\
            .order("created_at", desc=True).execute()
    except Exception as e:
        logger.error(f"Failed to list passes for {event_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to load VIP passes")
    slug = event.get("share_slug") or event["id"]
    return [_pass_response(row, slug) for row in (res.data or [])]


@router.delete("/{event_id}/passes/{pass_id}", status_code=status.HTTP_200_OK, dependencies=ORGANIZER)
def revoke_event_pass(event_id: str, pass_id: str):
    """Admin revokes a free VIP match pass (by pass id or token)."""
    supabase = get_supabase_admin()
    event = _resolve_event(supabase, event_id)
    column = "id" if _as_uuid(pass_id) else "token"
    try:
        supabase.table("event_passes").update({"status": "revoked"})\
            .eq("event_id", str(event["id"])).eq(column, pass_id).execute()
    except Exception as e:
        logger.error(f"Failed to revoke pass {pass_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to revoke VIP pass")
    return {"success": True, "message": "Pass revoked successfully"}


@router.get("/{event_id}/validate-pass", dependencies=[Depends(rate_limit("validate_pass", 30, 60))])
def validate_event_pass(event_id: str, pass_token: str = Query(..., max_length=128)):
    """Validates if a VIP pass token is active and valid for this fixture."""
    supabase = get_supabase_admin()
    try:
        event = _resolve_event(supabase, event_id)
    except HTTPException:
        return {"valid": False, "reason": "not_found", "message": "Event fixture not found"}

    res = supabase.table("event_passes").select("recipient_name, status, times_used, max_uses, expires_at")\
        .eq("event_id", str(event["id"])).eq("token", pass_token).limit(1).execute()
    if not res.data:
        return {"valid": False, "reason": "not_found", "message": "Invalid VIP pass link."}
    p = res.data[0]

    if datetime.now(timezone.utc) > _parse_dt(p.get("expires_at")):
        return {"valid": False, "reason": "expired", "message": "This VIP pass link has expired."}
    if p.get("status") != "active" or (p.get("times_used") or 0) >= p.get("max_uses", 1):
        return {"valid": False, "reason": "claimed", "message": "This VIP pass has already been claimed or is no longer active."}

    return {
        "valid": True,
        "token": pass_token,
        "recipient_name": p.get("recipient_name") or "VIP Guest",
        "status": "active"
    }


_PASS_ERRORS = {
    "PASS_NOT_FOUND": (400, "Invalid, expired, or already claimed pass token"),
    "PASS_EXPIRED": (400, "This VIP pass link has expired"),
    "PASS_USED": (400, "This VIP pass has already been claimed or is no longer active"),
}


@router.post("/{event_id}/claim-pass", response_model=ParticipantInfo,
             dependencies=[Depends(rate_limit("claim_pass", 10, 60))])
def claim_event_pass(event_id: str, pass_token: str = Query(..., max_length=128), caller: Caller = Depends(current_user)):
    """The signed-in caller claims a free VIP pass for this fixture (and only this fixture)."""
    supabase = get_supabase_admin()
    event = _resolve_event(supabase, event_id)
    try:
        res = supabase.rpc("claim_event_pass", {
            "p_event_id": str(event["id"]),
            "p_token": pass_token,
            "p_user_id": caller.id,
        }).execute()
    except Exception as e:
        raise_for_registration_error(e, _PASS_ERRORS)
    if not res.data:
        raise HTTPException(status_code=500, detail="Failed to claim VIP pass")
    return guest_participant(res.data)
