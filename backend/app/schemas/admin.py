from pydantic import BaseModel, Field
from typing import Optional, List, Literal
from datetime import datetime

class AdminUserResponse(BaseModel):
    id: str
    name: str
    email: str
    username: Optional[str] = None
    role: str = "organizer"  # 'super_admin' | 'organizer' | 'media_manager'
    display_picture_url: Optional[str] = None
    two_factor_enabled: bool = True
    status: str = "active"
    created_at: Optional[datetime] = None
    last_active: Optional[datetime] = None

AdminRole = Literal["media_manager", "organizer", "super_admin"]

class AdminInviteCreate(BaseModel):
    name: str
    email: str
    role: AdminRole = "organizer"
    custom_message: Optional[str] = None
    expiry_days: int = Field(7, ge=1, le=30)

class AdminInviteResponse(BaseModel):
    id: str
    email: str
    name: str
    role: str
    token: str
    invite_url: str
    status: str  # 'pending' | 'accepted' | 'revoked' | 'expired'
    invited_by_name: Optional[str] = None
    custom_message: Optional[str] = None
    expires_at: datetime
    created_at: datetime

class AdminRoleUpdate(BaseModel):
    role: Literal["user", "media_manager", "organizer", "super_admin"]

class AdminInviteAcceptResponse(BaseModel):
    role: str

class AdminListResponse(BaseModel):
    admins: List[AdminUserResponse]
    invitations: List[AdminInviteResponse]
    total_admins: int
    pending_invitations_count: int
