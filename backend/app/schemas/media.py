import re
from pydantic import BaseModel, field_validator
from typing import Optional
from datetime import datetime

# Photos live in the public `event-media` Storage bucket as <folder>/<name>.<ext>, where
# <folder> is the fixture id or "general". Clients upload the file there first and then send
# only its path: the API builds the public URL itself, so a row can never carry the image
# inline (base64 photos in this table are what exhausted the Supabase egress quota).
STORAGE_PATH_RE = re.compile(r"^(general|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/[A-Za-z0-9_-]{1,80}\.(webp|jpg)$")
THUMB_SUFFIX = "_thumb"


def thumbnail_path(storage_path: str) -> str:
    """The small grid copy uploaded next to every photo: <stem>_thumb.<ext>."""
    stem, ext = storage_path.rsplit(".", 1)
    return f"{stem}{THUMB_SUFFIX}.{ext}"


class MediaBase(BaseModel):
    event_id: Optional[str] = None


class MediaCreate(MediaBase):
    storage_path: str

    @field_validator("storage_path")
    @classmethod
    def _path_is_in_bucket(cls, value: str) -> str:
        value = value.strip()
        if not STORAGE_PATH_RE.match(value) or value.rsplit(".", 1)[0].endswith(THUMB_SUFFIX):
            raise ValueError("storage_path must be an event-media path like <fixture id>/<name>.webp")
        return value


class MediaResponse(MediaBase):
    id: str
    storage_path: Optional[str] = None
    media_url: str
    # Small copy for grids; None for older photos, which then fall back to media_url.
    thumbnail_url: Optional[str] = None
    event_title: Optional[str] = None
    uploaded_by: Optional[str] = None
    uploaded_at: datetime
