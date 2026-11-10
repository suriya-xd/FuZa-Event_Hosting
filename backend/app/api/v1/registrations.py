from typing import List
from fastapi import APIRouter, HTTPException, Depends, status
from app.schemas.registration import RegistrationCreate, RegistrationResponse
from app.core.supabase import get_supabase_admin
from app.core.auth import Caller, current_user
from app.core.rate_limit import rate_limit

import logging

logger = logging.getLogger("app.registrations")
router = APIRouter(prefix="/registrations", tags=["Registrations"])

# Errors raised by the register_for_event_atomic / claim_event_pass stored procedures.
REGISTRATION_ERRORS = {
    "EVENT_NOT_FOUND": (404, "Event fixture not found"),
    "EVENT_CANCELLED": (400, "This fixture has been cancelled"),
    "EVENT_PAST": (400, "This fixture has already taken place"),
    "ALREADY_REGISTERED": (409, "You are already registered for this fixture."),
    "REGISTRATION_REMOVED": (403, "You were removed from this fixture. Contact the organizer."),
    "EVENT_FULL": (400, "This fixture is currently full."),
}


def raise_for_registration_error(err: Exception, extra: dict = None) -> None:
    """Turns a known stored-procedure error into an HTTPException; anything else becomes a generic 500."""
    msg = str(err)
    for code, (http_status, detail) in {**REGISTRATION_ERRORS, **(extra or {})}.items():
        if code in msg:
            raise HTTPException(status_code=http_status, detail=detail)
    logger.error(f"Registration procedure failed: {err}")
    raise HTTPException(status_code=500, detail="Registration failed. Please try again.")


def register_caller(supabase, event_id: str, user_id: str) -> dict:
    """Atomically creates (or returns the caller's existing pending) registration for an event."""
    try:
        res = supabase.rpc(
            "register_for_event_atomic",
            {"p_event_id": str(event_id), "p_user_id": user_id},
        ).execute()
    except Exception as e:
        raise_for_registration_error(e)
    if not res.data:
        raise HTTPException(status_code=500, detail="Failed to create registration record")
    return res.data


@router.post("", response_model=RegistrationResponse, status_code=status.HTTP_201_CREATED,
             dependencies=[Depends(rate_limit("register", 20, 60))])
def register_for_event(
    payload: RegistrationCreate,
    caller: Caller = Depends(current_user)
):
    """
    Atomically initiates or completes registration using a PostgreSQL stored procedure with row-level locking.
    """
    if payload.utm_source or payload.ref:
        logger.info(
            f"Registration for event {payload.event_id} from user {caller.id} with UTM attribution: "
            f"source={payload.utm_source}, medium={payload.utm_medium}, "
            f"campaign={payload.utm_campaign}, term={payload.utm_term}, ref={payload.ref}"
        )
    return RegistrationResponse(**register_caller(get_supabase_admin(), payload.event_id, caller.id))


@router.get("/my", response_model=List[dict])
def get_my_registrations(caller: Caller = Depends(current_user)):
    """The caller's confirmed registrations (ids only; fixture details come from /events).

    Called on every app load for signed-in players, so it deliberately doesn't embed
    event rows or payment details.
    """
    supabase = get_supabase_admin()
    try:
        res = supabase.table("registrations")\
            .select("id, event_id, status, registered_at")\
            .eq("user_id", caller.id)\
            .eq("status", "confirmed")\
            .order("registered_at", desc=True)\
            .execute()
        return res.data or []
    except Exception as e:
        logger.error(f"Failed to fetch registrations for {caller.id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch your registrations")
