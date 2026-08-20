from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class MediaBase(BaseModel):
    event_id: Optional[str] = None

class MediaCreate(MediaBase):
    storage_path: Optional[str] = "photos/general.jpg"
    media_url: str

class MediaResponse(MediaBase):
    id: str
    storage_path: Optional[str] = None
    media_url: str
    event_title: Optional[str] = None
    uploaded_by: Optional[str] = None
    uploaded_at: datetime
