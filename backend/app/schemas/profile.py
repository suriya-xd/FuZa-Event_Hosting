from pydantic import BaseModel, Field, field_validator
from typing import Optional
from enum import Enum
from datetime import datetime

class UserRole(str, Enum):
    USER = "user"
    MEDIA_MANAGER = "media_manager"
    ORGANIZER = "organizer"
    SUPER_ADMIN = "super_admin"

class FootballPosition(str, Enum):
    GOALKEEPER = "Goalkeeper"
    DEFENDER = "Defender"
    MIDFIELDER = "Midfielder"
    FORWARD = "Forward"

class ProfileBase(BaseModel):
    name: str
    username: Optional[str] = None
    phone: Optional[str] = None
    display_picture_url: Optional[str] = None
    position: FootballPosition = FootballPosition.MIDFIELDER
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None

class ProfileCreate(ProfileBase):
    id: str
    role: UserRole = UserRole.USER

class ProfileUpdate(BaseModel):
    name: Optional[str] = None
    username: Optional[str] = None
    phone: Optional[str] = None
    # A link to the image (Supabase Storage or a default avatar), never the image itself.
    display_picture_url: Optional[str] = Field(default=None, max_length=2048)

    position: Optional[FootballPosition] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None

    @field_validator("display_picture_url")
    @classmethod
    def _reject_inline_images(cls, value: Optional[str]) -> Optional[str]:
        if value and not value.startswith("https://"):
            raise ValueError("display_picture_url must be an https:// link; upload the image to storage first")
        return value

class ProfilePublic(BaseModel):
    id: str
    name: str
    username: Optional[str] = None
    display_picture_url: Optional[str] = None
    position: FootballPosition

class ProfileResponse(ProfileBase):
    id: str
    role: UserRole
    created_at: datetime
    updated_at: datetime
