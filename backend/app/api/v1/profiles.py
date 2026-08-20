from fastapi import APIRouter, HTTPException, Header, status
from app.schemas.profile import ProfileResponse, ProfileUpdate, ProfilePublic
from app.core.supabase import get_supabase_admin

router = APIRouter(prefix="/profiles", tags=["Profiles"])

@router.get("/me", response_model=ProfileResponse)
def get_my_profile(x_user_id: str = Header(..., description="User ID")):
    """Returns the profile of the current authenticated user."""
    supabase = get_supabase_admin()
    try:
        res = supabase.table("profiles").select("*").eq("id", x_user_id).execute()
        if not res.data or len(res.data) == 0:
            raise HTTPException(status_code=404, detail="Profile not found")
        return ProfileResponse(**res.data[0])
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch profile: {str(e)}")

@router.put("/me", response_model=ProfileResponse)
def update_my_profile(payload: ProfileUpdate, x_user_id: str = Header(..., description="User ID")):
    """Updates editable profile fields (name, username, display_picture, position, emergency contact)."""
    supabase = get_supabase_admin()
    try:
        update_data = {k: v for k, v in payload.model_dump().items() if v is not None}
        if not update_data:
            raise HTTPException(status_code=400, detail="No fields provided for update")

        res = supabase.table("profiles").update(update_data).eq("id", x_user_id).execute()
        if not res.data or len(res.data) == 0:
            raise HTTPException(status_code=404, detail="Profile not found")
        return ProfileResponse(**res.data[0])
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to update profile: {str(e)}")
