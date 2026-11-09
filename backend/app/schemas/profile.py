from pydantic import BaseModel, Field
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
    display_picture_url: Optional[str] = None
    position: Optional[FootballPosition] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None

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
