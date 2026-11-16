import logging
from typing import List, Optional
from postgrest.types import ReturnMethod
from fastapi import APIRouter, HTTPException, Depends, Query, status
from app.schemas.media import MediaCreate, MediaResponse, thumbnail_path
from app.core.config import settings
from app.core.supabase import get_supabase_admin
from app.core.auth import Caller, require_role

MEDIA_MANAGER = [Depends(require_role("media_manager"))]
BUCKET = "event-media"
# Explicit columns: never `*`, so a future wide column can't silently ride along on every list.
LIST_COLUMNS = "id, event_id, storage_path, media_url, thumbnail_url, uploaded_by, uploaded_at, events(title)"

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/media", tags=["Media"])


def public_url(path: str) -> str:
    return f"{settings.SUPABASE_URL.rstrip('/')}/storage/v1/object/public/{BUCKET}/{path}"


def _to_response(row: dict) -> MediaResponse:
    event = row.get("events") or {}
    return MediaResponse(
        id=row["id"],
        event_id=row.get("event_id"),
        event_title=event.get("title"),
        storage_path=row.get("storage_path"),
        media_url=row["media_url"],
        thumbnail_url=row.get("thumbnail_url"),
        uploaded_by=row.get("uploaded_by"),
        uploaded_at=row["uploaded_at"],
    )


@router.get("", response_model=List[MediaResponse])
def list_media(
    event_id: Optional[str] = Query(None, description="Filter media tagged to a specific event"),
    limit: int = Query(50, ge=1, le=100)
):
    """Retrieves uploaded match photography and media (links only; the images come from Storage)."""
    supabase = get_supabase_admin()
    try:
        query = supabase.table("media").select(LIST_COLUMNS).order("uploaded_at", desc=True).limit(limit)
        if event_id:
            query = query.eq("event_id", event_id)
        return [_to_response(row) for row in (query.execute().data or [])]
    except Exception as e:
        logger.error(f"Failed to fetch media: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch media")


@router.post("", response_model=MediaResponse, status_code=status.HTTP_201_CREATED)
def tag_and_save_media(payload: MediaCreate, caller: Caller = Depends(require_role("media_manager"))):
    """Records a photo the admin app has already uploaded to the event-media bucket."""
    supabase = get_supabase_admin()
    try:
        row = {
            "event_id": payload.event_id or None,
            "storage_path": payload.storage_path,
            "media_url": public_url(payload.storage_path),
            "thumbnail_url": public_url(thumbnail_path(payload.storage_path)),
            "uploaded_by": caller.id,
        }
        res = supabase.table("media").insert(row).execute()
        if not res.data:
            raise HTTPException(status_code=400, detail="Failed to save media metadata")
        return _to_response(res.data[0])
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to save media: {e}")
        raise HTTPException(status_code=500, detail="Failed to save media")


@router.delete("/{media_id}", status_code=status.HTTP_204_NO_CONTENT, dependencies=MEDIA_MANAGER)
def delete_media(media_id: str):
    """Deletes the media row and its files (full size and thumbnail) from Storage."""
    supabase = get_supabase_admin()
    try:
        res = supabase.table("media").select("storage_path").eq("id", media_id).execute()
        storage_path = (res.data or [{}])[0].get("storage_path")
        if storage_path and "." in storage_path:
            try:
                supabase.storage.from_(BUCKET).remove([storage_path, thumbnail_path(storage_path)])
            except Exception as st_e:
                logger.warning(f"Supabase storage delete error: {st_e}")

        supabase.table("media").delete(returning=ReturnMethod.minimal).eq("id", media_id).execute()
        return None
    except Exception as e:
        logger.error(f"Failed to delete media: {e}")
        raise HTTPException(status_code=500, detail="Failed to delete media")
