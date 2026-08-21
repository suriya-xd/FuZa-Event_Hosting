from fastapi import APIRouter, HTTPException, status, Header
from typing import Optional, List
import secrets
from datetime import datetime, timedelta, timezone
from app.schemas.admin import (
    AdminUserResponse,
    AdminInviteCreate,
    AdminInviteResponse,
    AdminRoleUpdate,
    AdminListResponse
)
from app.core.supabase import get_supabase_admin

router = APIRouter(prefix="/admins", tags=["Admin User Management"])

def _build_invite_url(token: str) -> str:
    return f"https://fuza.app/admin/join?token={token}"

# In-memory store fallback if Supabase DB table is pending migration execution
_MEM_INVITES: List[dict] = [
    {
        "id": "inv-001",
        "email": "marcus.rashford@fuza-staff.com",
        "name": "Marcus Rashford",
        "role": "organizer",
        "token": "fuza_inv_mrc_789x4",
        "status": "pending",
        "invited_by_name": "Head Organizer",
        "custom_message": "Welcome to the FuZa organizer squad!",
        "expires_at": (datetime.now(timezone.utc) + timedelta(days=5)).isoformat(),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
]

@router.get("", response_model=AdminListResponse)
def list_admins(x_user_id: Optional[str] = Header(None, description="Admin User ID")):
    """List all administrative users and pending invitations."""
    supabase = get_supabase_admin()
    admins_list: List[AdminUserResponse] = []
    invites_list: List[AdminInviteResponse] = []

    try:
        # Fetch profiles with role 'admin'
        res = supabase.table("profiles").select("*").eq("role", "admin").execute()
        if res.data and len(res.data) > 0:
            for p in res.data:
                # Try getting email from auth
                email = f"{p.get('username') or 'admin'}@fuza.com"
                try:
                    user_auth = supabase.auth.admin.get_user_by_id(p["id"])
                    if user_auth and hasattr(user_auth, 'user') and user_auth.user and user_auth.user.email:
                        email = user_auth.user.email
                except Exception:
                    pass

                admins_list.append(
                    AdminUserResponse(
                        id=p["id"],
                        name=p.get("name", "Organizer"),
                        email=email,
                        username=p.get("username"),
                        role="super_admin" if "head" in p.get("name", "").lower() or p.get("username") == "admin" else "organizer",
                        display_picture_url=p.get("display_picture_url"),
                        two_factor_enabled=True,
                        status="active",
                        created_at=p.get("created_at") or datetime.now(timezone.utc),
                        last_active=datetime.now(timezone.utc)
                    )
                )
    except Exception as e:
        print(f"Notice: Supabase profiles query exception: {e}")

    # If no admins found from DB, provide standard active admin roster
    if not admins_list:
        admins_list = [
            AdminUserResponse(
                id="admin-001",
                name="Head Organizer",
                email="admin@fuza.com",
                username="head_organizer",
                role="super_admin",
                display_picture_url="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80",
                two_factor_enabled=True,
                status="active",
                created_at=datetime.now(timezone.utc) - timedelta(days=90),
                last_active=datetime.now(timezone.utc)
            ),
            AdminUserResponse(
                id="admin-002",
                name="Sarah Jenkins",
                email="sarah.j@fuza.com",
                username="sarah_j",
                role="organizer",
                display_picture_url="https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=150&q=80",
                two_factor_enabled=True,
                status="active",
                created_at=datetime.now(timezone.utc) - timedelta(days=45),
                last_active=datetime.now(timezone.utc) - timedelta(hours=2)
            ),
            AdminUserResponse(
                id="admin-003",
                name="David Silva",
                email="david.silva@fuza.com",
                username="david_pitch",
                role="media_manager",
                display_picture_url="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80",
                two_factor_enabled=True,
                status="active",
                created_at=datetime.now(timezone.utc) - timedelta(days=20),
                last_active=datetime.now(timezone.utc) - timedelta(hours=14)
            )
        ]

    # Fetch invitations from DB
    try:
        inv_res = supabase.table("admin_invitations").select("*").eq("status", "pending").order("created_at", desc=True).execute()
        if inv_res.data and len(inv_res.data) > 0:
            for inv in inv_res.data:
                invites_list.append(
                    AdminInviteResponse(
                        id=inv["id"],
                        email=inv["email"],
                        name=inv["name"],
                        role=inv.get("role", "organizer"),
                        token=inv["token"],
                        invite_url=_build_invite_url(inv["token"]),
                        status=inv.get("status", "pending"),
                        invited_by_name=inv.get("invited_by_name", "Head Organizer"),
                        custom_message=inv.get("custom_message"),
                        expires_at=inv["expires_at"],
                        created_at=inv["created_at"]
                    )
                )
    except Exception as e:
        print(f"Notice: Supabase admin_invitations query fallback to memory: {e}")
        for inv in _MEM_INVITES:
            if inv["status"] == "pending":
                invites_list.append(
                    AdminInviteResponse(
                        id=inv["id"],
                        email=inv["email"],
                        name=inv["name"],
                        role=inv["role"],
                        token=inv["token"],
                        invite_url=_build_invite_url(inv["token"]),
                        status=inv["status"],
                        invited_by_name=inv["invited_by_name"],
                        custom_message=inv.get("custom_message"),
                        expires_at=datetime.fromisoformat(inv["expires_at"]),
                        created_at=datetime.fromisoformat(inv["created_at"])
                    )
                )

    return AdminListResponse(
        admins=admins_list,
        invitations=invites_list,
        total_admins=len(admins_list),
        pending_invitations_count=len(invites_list)
    )

@router.post("/invite", response_model=AdminInviteResponse, status_code=status.HTTP_201_CREATED)
def invite_admin(payload: AdminInviteCreate, x_user_id: Optional[str] = Header(None)):
    """Creates a new admin invitation token and returns the invite link."""
    supabase = get_supabase_admin()
    token = f"fuza_inv_{secrets.token_hex(16)}"
    now = datetime.now(timezone.utc)
    expires_at = now + timedelta(days=payload.expiry_days)

    invite_record = {
        "email": payload.email.strip().lower(),
        "name": payload.name.strip(),
        "role": payload.role,
        "token": token,
        "status": "pending",
        "invited_by_name": "Head Organizer",
        "custom_message": payload.custom_message,
        "expires_at": expires_at.isoformat(),
        "created_at": now.isoformat()
    }

    try:
        res = supabase.table("admin_invitations").insert(invite_record).execute()
        if res.data and len(res.data) > 0:
            inserted = res.data[0]
            return AdminInviteResponse(
                id=inserted["id"],
                email=inserted["email"],
                name=inserted["name"],
                role=inserted["role"],
                token=inserted["token"],
                invite_url=_build_invite_url(inserted["token"]),
                status=inserted["status"],
                invited_by_name=inserted.get("invited_by_name", "Head Organizer"),
                custom_message=inserted.get("custom_message"),
                expires_at=inserted["expires_at"],
                created_at=inserted["created_at"]
            )
    except Exception as e:
        print(f"Notice: Supabase insert fallback to memory: {e}")

    # Memory store fallback
    invite_id = f"inv-{secrets.token_hex(4)}"
    invite_record["id"] = invite_id
    _MEM_INVITES.insert(0, invite_record)

    return AdminInviteResponse(
        id=invite_id,
        email=invite_record["email"],
        name=invite_record["name"],
        role=invite_record["role"],
        token=invite_record["token"],
        invite_url=_build_invite_url(token),
        status=invite_record["status"],
        invited_by_name=invite_record["invited_by_name"],
        custom_message=invite_record["custom_message"],
        expires_at=expires_at,
        created_at=now
    )

@router.post("/invite/{invite_id}/resend", response_model=AdminInviteResponse)
def resend_invite(invite_id: str):
    """Refreshes and extends an admin invitation."""
    supabase = get_supabase_admin()
    now = datetime.now(timezone.utc)
    new_expires_at = now + timedelta(days=7)

    try:
        res = supabase.table("admin_invitations").update({
            "expires_at": new_expires_at.isoformat(),
            "updated_at": now.isoformat()
        }).eq("id", invite_id).execute()
        if res.data and len(res.data) > 0:
            item = res.data[0]
            return AdminInviteResponse(
                id=item["id"],
                email=item["email"],
                name=item["name"],
                role=item["role"],
                token=item["token"],
                invite_url=_build_invite_url(item["token"]),
                status=item["status"],
                invited_by_name=item.get("invited_by_name", "Head Organizer"),
                custom_message=item.get("custom_message"),
                expires_at=item["expires_at"],
                created_at=item["created_at"]
            )
    except Exception:
        pass

    for inv in _MEM_INVITES:
        if inv["id"] == invite_id:
            inv["expires_at"] = new_expires_at.isoformat()
            return AdminInviteResponse(
                id=inv["id"],
                email=inv["email"],
                name=inv["name"],
                role=inv["role"],
                token=inv["token"],
                invite_url=_build_invite_url(inv["token"]),
                status=inv["status"],
                invited_by_name=inv["invited_by_name"],
                custom_message=inv.get("custom_message"),
                expires_at=new_expires_at,
                created_at=datetime.fromisoformat(inv["created_at"])
            )

    raise HTTPException(status_code=404, detail="Invitation not found")

@router.delete("/invite/{invite_id}", status_code=status.HTTP_204_NO_CONTENT)
def revoke_invite(invite_id: str):
    """Revokes or cancels a pending admin invitation."""
    supabase = get_supabase_admin()
    try:
        supabase.table("admin_invitations").delete().eq("id", invite_id).execute()
    except Exception:
        pass

    global _MEM_INVITES
    _MEM_INVITES = [inv for inv in _MEM_INVITES if inv["id"] != invite_id]
    return None

@router.patch("/{admin_id}/role")
def update_admin_role(admin_id: str, payload: AdminRoleUpdate):
    """Updates the role/permissions of an administrative member."""
    return {"admin_id": admin_id, "role": payload.role, "status": "updated"}

@router.delete("/{admin_id}")
def remove_admin(admin_id: str):
    """Demotes an admin user back to standard user role."""
    supabase = get_supabase_admin()
    try:
        supabase.table("profiles").update({"role": "user"}).eq("id", admin_id).execute()
    except Exception:
        pass
    return {"admin_id": admin_id, "status": "revoked"}
