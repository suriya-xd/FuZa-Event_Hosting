from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, HTTPException, Depends, Header, status
from app.schemas.registration import RegistrationCreate, RegistrationResponse, RegistrationStatus
from app.core.supabase import get_supabase_admin

router = APIRouter(prefix="/registrations", tags=["Registrations"])

@router.post("", response_model=RegistrationResponse, status_code=status.HTTP_201_CREATED)
def register_for_event(
    payload: RegistrationCreate,
    x_user_id: str = Header(..., description="User ID from authenticated session")
):
    """
    Initiates or completes registration. 
    - Verifies event exists & is not cancelled.
    - Verifies event is not full.
    - Prevents double registration for the same user.
    - For free events (cost = 0), immediately marks status as 'confirmed'.
    - For paid events, marks as 'pending' awaiting Razorpay payment.
    """
    supabase = get_supabase_admin()
    try:
        # 1. Fetch event
        event_res = supabase.table("events").select("*").eq("id", payload.event_id).execute()
        if not event_res.data or len(event_res.data) == 0:
            raise HTTPException(status_code=404, detail="Event fixture not found")
        
        event = event_res.data[0]
        if event.get("is_cancelled"):
            raise HTTPException(status_code=400, detail="This fixture has been cancelled")

        # 2. Check if already registered
        existing_reg = supabase.table("registrations")\
            .select("*")\
            .eq("event_id", payload.event_id)\
            .eq("user_id", x_user_id)\
            .execute()
        
        if existing_reg.data and len(existing_reg.data) > 0:
            existing = existing_reg.data[0]
            if existing["status"] == "confirmed":
                raise HTTPException(status_code=409, detail="You are already registered for this fixture.")
            # Return existing pending registration if any
            return RegistrationResponse(**existing)

        # 3. Check capacity
        confirmed_count_res = supabase.table("registrations")\
            .select("id", count="exact")\
            .eq("event_id", payload.event_id)\
            .eq("status", "confirmed")\
            .execute()
        
        current_count = confirmed_count_res.count or 0
        if current_count >= event["max_participants"]:
            raise HTTPException(status_code=400, detail="This fixture is currently full.")

        # 4. Determine status: if free, confirm immediately
        initial_status = RegistrationStatus.CONFIRMED if event.get("cost_cents", 0) == 0 else RegistrationStatus.PENDING

        reg_data = {
            "event_id": payload.event_id,
            "user_id": x_user_id,
            "status": initial_status.value
        }

        insert_res = supabase.table("registrations").insert(reg_data).execute()
        if not insert_res.data:
            raise HTTPException(status_code=500, detail="Failed to create registration record")

        return RegistrationResponse(**insert_res.data[0])
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Registration error: {str(e)}")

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
