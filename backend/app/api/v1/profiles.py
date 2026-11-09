from fastapi import APIRouter, HTTPException, Depends, status
from app.schemas.profile import ProfileResponse, ProfileUpdate, ProfilePublic
from app.core.supabase import get_supabase_admin
from app.core.auth import Caller, current_user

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
        raise HTTPException(status_code=500, detail=f"Failed to fetch profile: {str(e)}")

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
        raise HTTPException(status_code=500, detail=f"Failed to update profile: {str(e)}")

@router.get("/check-username/{username}")
def check_username(username: str):
    """Checks if a username is available for sign-up."""
    supabase = get_supabase_admin()
    try:
        res = supabase.table("profiles").select("id").ilike("username", username.strip()).execute()
        available = len(res.data) == 0
        return {"username": username, "available": available}
    except Exception as e:
        # Fallback to available if error in check
        return {"username": username, "available": True}

@router.get("/lookup-username/{username}")
def lookup_username(username: str):
    """Resolves a username to user's registered email for login."""
    supabase = get_supabase_admin()
    try:
        # Call RPC if available, or query profiles join auth users
        rpc_res = supabase.rpc("get_email_by_username", {"p_username": username.strip()}).execute()
        if rpc_res.data:
            return {"username": username, "email": rpc_res.data}
        
        # Alternative direct query fallback
        profile_res = supabase.table("profiles").select("id").ilike("username", username.strip()).execute()
        if profile_res.data and len(profile_res.data) > 0:
            user_id = profile_res.data[0]["id"]
            user_auth = supabase.auth.admin.get_user_by_id(user_id)
            if user_auth and hasattr(user_auth, 'user') and user_auth.user:
                return {"username": username, "email": user_auth.user.email}
        
        raise HTTPException(status_code=404, detail="Username not found")
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=404, detail=f"User not found for handle: {str(e)}")

@router.get("/check-email/{email}")
def check_email(email: str):
    """Checks if an email address already exists in the database for sign-up validation."""
    supabase = get_supabase_admin()
    clean_email = email.strip().lower()
    try:
        # Check via RPC check_email_exists
        rpc_res = supabase.rpc("check_email_exists", {"p_email": clean_email}).execute()
        if rpc_res.data is True:
            return {"email": clean_email, "exists": True}

        # Alternative fallback check via list_users
        users_res = supabase.auth.admin.list_users()
        if hasattr(users_res, 'users') and users_res.users:
            for u in users_res.users:
                if u.email and u.email.strip().lower() == clean_email:
                    return {"email": clean_email, "exists": True}

        return {"email": clean_email, "exists": False}
    except Exception as e:
        return {"email": clean_email, "exists": False}


