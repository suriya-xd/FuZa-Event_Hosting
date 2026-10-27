from pydantic import BaseModel
from typing import Optional
from enum import Enum
from datetime import datetime

class RegistrationStatus(str, Enum):
    PENDING = "pending"
    CONFIRMED = "confirmed"
    CANCELLED = "cancelled"

class RegistrationCreate(BaseModel):
    event_id: str
    utm_source: Optional[str] = None
    utm_medium: Optional[str] = None
    utm_campaign: Optional[str] = None
    utm_content: Optional[str] = None
    utm_term: Optional[str] = None
    ref: Optional[str] = None

class RegistrationResponse(BaseModel):
    id: str
    event_id: str
    user_id: str
    status: RegistrationStatus
    attended: bool = False
    registered_at: datetime
    updated_at: datetime
