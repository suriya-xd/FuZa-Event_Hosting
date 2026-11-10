from pydantic import BaseModel, field_validator
from app.schemas.validators import https_url
from typing import Optional
from datetime import datetime

class MediaBase(BaseModel):
    event_id: Optional[str] = None

class MediaCreate(MediaBase):
    storage_path: Optional[str] = "photos/general.jpg"
    media_url: str

    @field_validator("media_url")
    @classmethod
    def _media_url_is_https(cls, value: str) -> str:
        url = https_url(value, "media_url")
        if not url:
            raise ValueError("media_url is required")
        return url

class MediaResponse(MediaBase):
    id: str
    storage_path: Optional[str] = None
    media_url: str
    event_title: Optional[str] = None
    uploaded_by: Optional[str] = None
    uploaded_at: datetime
