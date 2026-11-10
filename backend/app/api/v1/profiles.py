import logging
from fastapi import APIRouter, HTTPException, Depends, Path
from app.schemas.profile import ProfileResponse, ProfileUpdate
from app.core.supabase import get_supabase_admin
from app.core.auth import Caller, current_user
from app.core.rate_limit import rate_limit

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/profiles", tags=["Profiles"])

@router.get("/me", response_model=ProfileResponse)
def get_my_profile(caller: Caller = Depends(current_user)):
    """Returns the profile of the current authenticated user."""
    supabase = get_supabase_admin()
    try:
        res = supabase.table("profiles").select("*").eq("id", caller.id).execute()
        if not res.data or len(res.data) == 0:
            raise HTTPException(status_code=404, detail="Profile not found")
        return ProfileResponse(**res.data[0])
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to fetch profile {caller.id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch profile")

@router.put("/me", response_model=ProfileResponse)
def update_my_profile(payload: ProfileUpdate, caller: Caller = Depends(current_user)):
    """Updates editable profile fields (name, username, display_picture, position, emergency contact)."""
    supabase = get_supabase_admin()
    try:
        update_data = {k: v for k, v in payload.model_dump(mode='json').items() if v is not None}
        if not update_data:
            raise HTTPException(status_code=400, detail="No fields provided for update")

        # Check existing profile to prevent altering permanent username
        res_current = supabase.table("profiles").select("username").eq("id", caller.id).execute()
        if res_current.data and len(res_current.data) > 0:
            existing_username = res_current.data[0].get("username")
            if existing_username:
                if "username" in update_data and update_data["username"] != existing_username:
                    raise HTTPException(
                        status_code=400,
                        detail="Username cannot be changed."
                    )
                # Strip username from update payload to preserve immutability
                update_data.pop("username", None)

        if not update_data:
            return ProfileResponse(**supabase.table("profiles").select("*").eq("id", caller.id).execute().data[0])

        res = supabase.table("profiles").update(update_data).eq("id", caller.id).execute()
        if not res.data or len(res.data) == 0:
            raise HTTPException(status_code=404, detail="Profile not found")
        return ProfileResponse(**res.data[0])
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to update profile {caller.id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to update profile")

@router.get("/check-username/{username}", dependencies=[Depends(rate_limit("check_username", 30, 60))])
def check_username(username: str = Path(..., min_length=1, max_length=40)):
    """Checks if a username is available for sign-up. Usernames are public, so this reveals nothing private."""
    try:
        res = get_supabase_admin().rpc("check_username_available", {"p_username": username.strip()}).execute()
        return {"username": username, "available": bool(res.data)}
    except Exception as e:
        logger.error(f"Username availability check failed: {e}")
        raise HTTPException(status_code=503, detail="Could not check that username right now")
