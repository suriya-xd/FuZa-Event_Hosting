from pydantic import BaseModel, Field, field_validator
from typing import Optional, List
from datetime import datetime
from app.schemas.validators import https_url

class EventBase(BaseModel):
    title: str = Field(..., min_length=3, max_length=120)
    description: Optional[str] = None
    event_date: datetime
    venue_name: str
    venue_address: str
    venue_maps_url: Optional[str] = None
    cost_cents: int = Field(default=0, ge=0, description="Cost in smallest currency unit, e.g. 50000 = ₹500.00")
    currency: str = Field(default="INR", max_length=5)
    max_participants: int = Field(default=14, ge=2, le=50)
    teams_per_session: int = Field(default=2, ge=2, le=16, description="Number of teams per session")
    game_format: str = Field(default="5v5", description="Match game format: 5v5, 7v7, 9v9, or 11v11")
    share_slug: Optional[str] = None
    team_allocations: Optional[dict] = Field(default_factory=dict, description="Team and pitch slot allocations")

class EventCreate(EventBase):
    @field_validator("venue_maps_url")
    @classmethod
    def _maps_url_is_https(cls, value: Optional[str]) -> Optional[str]:
        return https_url(value, "venue_maps_url")


class EventUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=3, max_length=120)
    description: Optional[str] = None
    event_date: Optional[datetime] = None
    venue_name: Optional[str] = None
    venue_address: Optional[str] = None
    venue_maps_url: Optional[str] = None
    cost_cents: Optional[int] = Field(None, ge=0)
    currency: Optional[str] = Field(None, max_length=5)
    max_participants: Optional[int] = Field(None, ge=2, le=50)
    teams_per_session: Optional[int] = Field(None, ge=2, le=16)
    game_format: Optional[str] = None
    team_allocations: Optional[dict] = None
    share_slug: Optional[str] = None
    is_cancelled: Optional[bool] = None

    @field_validator("venue_maps_url")
    @classmethod
    def _maps_url_is_https(cls, value: Optional[str]) -> Optional[str]:
        return https_url(value, "venue_maps_url")

class ParticipantInfo(BaseModel):
    registration_id: str
    user_id: str
    name: str
    username: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    display_picture_url: Optional[str] = None
    position: str
    status: Optional[str] = "confirmed"
    registered_at: datetime
    is_invited: Optional[bool] = False
    invited_by: Optional[str] = None
    notes: Optional[str] = None

class EventInviteRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    position: Optional[str] = "Midfielder"
    phone: Optional[str] = None
    email: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    user_id: Optional[str] = None
    notes: Optional[str] = None

class EventPassCreate(BaseModel):
    recipient_name: Optional[str] = None
    notes: Optional[str] = None
    max_uses: int = Field(default=1, ge=1, le=10)
    expiry_days: int = Field(default=7, ge=1, le=30)

class EventPassResponse(BaseModel):
    id: str
    event_id: str
    token: str
    recipient_name: Optional[str] = None
    pass_url: str
    max_uses: int = 1
    times_used: int = 0
    status: str = "active"
    notes: Optional[str] = None
    expires_at: datetime
    created_at: datetime

class EventResponse(EventBase):
    id: str
    share_slug: str
    is_cancelled: bool
    created_by: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    participant_count: int = 0
    participants: Optional[List[ParticipantInfo]] = []
    is_full: bool = False
