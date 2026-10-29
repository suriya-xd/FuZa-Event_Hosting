from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime
from app.schemas.profile import ProfilePublic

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
    pass

class EventUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    event_date: Optional[datetime] = None
    venue_name: Optional[str] = None
    venue_address: Optional[str] = None
    venue_maps_url: Optional[str] = None
    cost_cents: Optional[int] = None
    currency: Optional[str] = None
    max_participants: Optional[int] = None
    teams_per_session: Optional[int] = None
    game_format: Optional[str] = None
    team_allocations: Optional[dict] = None
    share_slug: Optional[str] = None
    is_cancelled: Optional[bool] = None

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
