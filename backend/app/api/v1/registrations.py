from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, HTTPException, Depends, Header, status
from app.schemas.registration import RegistrationCreate, RegistrationResponse, RegistrationStatus
from app.core.supabase import get_supabase_admin

import logging

logger = logging.getLogger("app.registrations")
router = APIRouter(prefix="/registrations", tags=["Registrations"])

@router.post("", response_model=RegistrationResponse, status_code=status.HTTP_201_CREATED)
def register_for_event(
    payload: RegistrationCreate,
    x_user_id: str = Header(..., description="User ID from authenticated session")
):
    """
    Atomically initiates or completes registration using a PostgreSQL stored procedure with row-level locking.
    """
    if payload.utm_source or payload.ref:
        logger.info(
            f"Registration for event {payload.event_id} from user {x_user_id} with UTM attribution: "
            f"source={payload.utm_source}, medium={payload.utm_medium}, "
            f"campaign={payload.utm_campaign}, term={payload.utm_term}, ref={payload.ref}"
        )

    supabase = get_supabase_admin()
    try:
        res = supabase.rpc(
            "register_for_event_atomic",
            {
                "p_event_id": str(payload.event_id),
                "p_user_id": x_user_id
            }
        ).execute()

        if not res.data:
            raise HTTPException(status_code=500, detail="Failed to create registration record")

        return RegistrationResponse(**res.data)
    except HTTPException:
        raise
    except Exception as e:
        err_str = str(e)
        if "EVENT_NOT_FOUND" in err_str:
            raise HTTPException(status_code=404, detail="Event fixture not found")
        elif "EVENT_CANCELLED" in err_str:
            raise HTTPException(status_code=400, detail="This fixture has been cancelled")
        elif "ALREADY_REGISTERED" in err_str:
            raise HTTPException(status_code=409, detail="You are already registered for this fixture.")
        elif "EVENT_FULL" in err_str:
            raise HTTPException(status_code=400, detail="This fixture is currently full.")
        else:
            raise HTTPException(status_code=500, detail=f"Registration error: {err_str}")

@router.get("/my", response_model=List[dict])
def get_my_registrations(
    x_user_id: str = Header(..., description="User ID from authenticated session")
):
    """Returns the current user's registered events split into upcoming and past."""
    supabase = get_supabase_admin()
    try:
        res = supabase.table("registrations")\
            .select("*, events(*), payments(*)")\
            .eq("user_id", x_user_id)\
            .eq("status", "confirmed")\
            .order("registered_at", desc=True)\
            .execute()
        
        return res.data or []
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch user registrations: {str(e)}")
