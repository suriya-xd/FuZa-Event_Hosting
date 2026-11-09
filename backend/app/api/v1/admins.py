import os
import logging
import secrets
from datetime import datetime, timedelta, timezone
from typing import List

from fastapi import APIRouter, Depends, HTTPException, status

from app.core.auth import ADMIN_ROLES, Caller, current_user, require_role
from app.core.supabase import get_supabase_admin
from app.schemas.admin import (
    AdminUserResponse,
    AdminInviteCreate,
    AdminInviteResponse,
    AdminRoleUpdate,
    AdminListResponse,
    AdminInviteAcceptResponse,
)

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/admins", tags=["Admin User Management"])
SUPER_ADMIN = [Depends(require_role("super_admin"))]


def _build_invite_url(token: str) -> str:
    base = os.getenv("ADMIN_APP_URL", os.getenv("USER_APP_URL", "https://fuza.vercel.app")).rstrip("/")
    return f"{base}/accept-invite?token={token}"


def _invite_response(row: dict) -> AdminInviteResponse:
    return AdminInviteResponse(
        id=row["id"],
        email=row["email"],
        name=row["name"],
        role=row.get("role", "organizer"),
        token=row["token"],
        invite_url=_build_invite_url(row["token"]),
        status=row.get("status", "pending"),
        invited_by_name=row.get("invited_by_name"),
        custom_message=row.get("custom_message"),
        expires_at=row["expires_at"],
        created_at=row["created_at"],
    )


@router.get("", response_model=AdminListResponse, dependencies=SUPER_ADMIN)
def list_admins():
    """List admins (any Role above user) and pending Admin invitations."""
    supabase = get_supabase_admin()
    admins: List[AdminUserResponse] = []
    try:
        res = supabase.table("profiles").select("*").in_("role", list(ADMIN_ROLES)).execute()
        for p in res.data or []:
            email = ""
            try:
                user_auth = supabase.auth.admin.get_user_by_id(p["id"])
                email = user_auth.user.email or ""
            except Exception:
                pass
            admins.append(AdminUserResponse(
                id=p["id"],
                name=p.get("name") or "Admin",
                email=email,
                username=p.get("username"),
                role=p["role"],
                display_picture_url=p.get("display_picture_url"),
                two_factor_enabled=False,
                status="active",
                created_at=p.get("created_at"),
                last_active=None,
            ))

        inv_res = supabase.table("admin_invitations").select("*").eq("status", "pending").order("created_at", desc=True).execute()
        invitations = [_invite_response(inv) for inv in inv_res.data or []]
    except Exception as e:
        logger.error(f"Failed to list admins: {e}")
        raise HTTPException(status_code=500, detail="Failed to load admins")

    return AdminListResponse(
        admins=admins,
        invitations=invitations,
        total_admins=len(admins),
        pending_invitations_count=len(invitations),
    )


@router.post("/invite", response_model=AdminInviteResponse, status_code=status.HTTP_201_CREATED)
def invite_admin(payload: AdminInviteCreate, caller: Caller = Depends(require_role("super_admin"))):
    """Creates an Admin invitation and returns its link."""
    supabase = get_supabase_admin()
    now = datetime.now(timezone.utc)

    inviter_name = "FuZa"
    try:
        prof = supabase.table("profiles").select("name").eq("id", caller.id).limit(1).execute()
        if prof.data and prof.data[0].get("name"):
            inviter_name = prof.data[0]["name"]
    except Exception:
        pass

    record = {
        "email": payload.email.strip().lower(),
        "name": payload.name.strip(),
        "role": payload.role,
        "token": f"fuza_inv_{secrets.token_hex(16)}",
        "status": "pending",
        "invited_by": caller.id,
        "invited_by_name": inviter_name,
        "custom_message": payload.custom_message,
        "expires_at": (now + timedelta(days=payload.expiry_days)).isoformat(),
        "created_at": now.isoformat(),
    }
    try:
        res = supabase.table("admin_invitations").insert(record).execute()
    except Exception as e:
        logger.error(f"Failed to create admin invitation: {e}")
        raise HTTPException(status_code=500, detail="Failed to create invitation")
    if not res.data:
        raise HTTPException(status_code=500, detail="Failed to create invitation")
    return _invite_response(res.data[0])


@router.post("/invite/{invite_id}/resend", response_model=AdminInviteResponse, dependencies=SUPER_ADMIN)
def resend_invite(invite_id: str):
    """Extends a pending Admin invitation by 7 days."""
    supabase = get_supabase_admin()
    now = datetime.now(timezone.utc)
    res = supabase.table("admin_invitations").update({
        "expires_at": (now + timedelta(days=7)).isoformat(),
        "updated_at": now.isoformat(),
    }).eq("id", invite_id).eq("status", "pending").execute()
    if not res.data:
        raise HTTPException(status_code=404, detail="Invitation not found")
    return _invite_response(res.data[0])


@router.delete("/invite/{invite_id}", status_code=status.HTTP_204_NO_CONTENT, dependencies=SUPER_ADMIN)
def revoke_invite(invite_id: str):
    """Revokes a pending Admin invitation."""
    get_supabase_admin().table("admin_invitations").delete().eq("id", invite_id).execute()
    return None


_ACCEPT_ERRORS = {
    "INVITE_NOT_FOUND": (404, "This invitation link is not valid."),
    "INVITE_NOT_PENDING": (409, "This invitation has already been used or revoked."),
    "INVITE_EXPIRED": (410, "This invitation has expired. Ask for a new one."),
    "INVITE_EMAIL_MISMATCH": (403, "This invitation was sent to a different email address. Sign in with that email."),
    "INVITE_BAD_ROLE": (400, "This invitation has an unknown role."),
    "PROFILE_NOT_FOUND": (404, "Your profile was not found."),
}


@router.post("/invite/{token}/accept", response_model=AdminInviteAcceptResponse)
def accept_invite(token: str, caller: Caller = Depends(current_user)):
    """The signed-in Caller accepts an Admin invitation sent to their email."""
    if not caller.email:
        raise HTTPException(status_code=403, detail="Your account has no email address.")
    try:
        res = get_supabase_admin().rpc("accept_admin_invitation", {
            "p_token": token,
            "p_user_id": caller.id,
            "p_email": caller.email,
        }).execute()
    except Exception as e:
        msg = str(e)
        for code, (http_status, detail) in _ACCEPT_ERRORS.items():
            if code in msg:
                raise HTTPException(status_code=http_status, detail=detail)
        logger.error(f"accept_admin_invitation failed: {e}")
        raise HTTPException(status_code=500, detail="Failed to accept invitation")
    return AdminInviteAcceptResponse(role=res.data)


@router.patch("/{admin_id}/role")
def update_admin_role(admin_id: str, payload: AdminRoleUpdate, caller: Caller = Depends(require_role("super_admin"))):
    """Changes another person's Role."""
    if admin_id == caller.id:
        raise HTTPException(status_code=400, detail="You can't change your own role.")
    res = get_supabase_admin().table("profiles").update({"role": payload.role}).eq("id", admin_id).execute()
    if not res.data:
        raise HTTPException(status_code=404, detail="Admin not found")
    return {"admin_id": admin_id, "role": payload.role, "status": "updated"}


@router.delete("/{admin_id}")
def remove_admin(admin_id: str, caller: Caller = Depends(require_role("super_admin"))):
    """Returns an admin to the user Role."""
    if admin_id == caller.id:
        raise HTTPException(status_code=400, detail="You can't remove yourself.")
    res = get_supabase_admin().table("profiles").update({"role": "user"}).eq("id", admin_id).execute()
    if not res.data:
        raise HTTPException(status_code=404, detail="Admin not found")
    return {"admin_id": admin_id, "status": "revoked"}
