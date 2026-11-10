import logging
from typing import List, Optional
from fastapi import APIRouter, HTTPException, Depends, Query, status
from app.schemas.media import MediaCreate, MediaResponse
from app.core.supabase import get_supabase_admin
from app.core.auth import require_role

MEDIA_MANAGER = [Depends(require_role("media_manager"))]

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/media", tags=["Media"])

@router.get("", response_model=List[MediaResponse])
def list_media(
    event_id: Optional[str] = Query(None, description="Filter media tagged to a specific event"),
    limit: int = Query(50, ge=1, le=100)
):
    """Retrieves uploaded match photography and media."""
    supabase = get_supabase_admin()
    try:
        # Never return photos stored inline as base64: they are megabytes each and every
        # request re-downloads them (this exhausted the Supabase egress quota). Filtered in
        # the database so the rows never leave Supabase.
        query = supabase.table("media").select("*, events(title)")\
            .not_.like("media_url", "data:%")\
            .order("uploaded_at", desc=True).limit(limit)
        if event_id:
            query = query.eq("event_id", event_id)

        res = query.execute()
        result = []
        for row in (res.data or []):
            event = row.get("events") or {}
            result.append(MediaResponse(
                id=row["id"],
                event_id=row.get("event_id"),
                event_title=event.get("title"),
                storage_path=row["storage_path"],
                media_url=row["media_url"],
                uploaded_by=row.get("uploaded_by"),
                uploaded_at=row["uploaded_at"]
            ))
        return result
    except Exception as e:
        logger.error(f"Failed to fetch media: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch media")

@router.post("", response_model=MediaResponse, status_code=status.HTTP_201_CREATED, dependencies=MEDIA_MANAGER)
def tag_and_save_media(payload: MediaCreate):
    """Admin endpoint to record uploaded media tagged with an event."""
    supabase = get_supabase_admin()
    try:
        data = payload.model_dump(mode='json')
        if not data.get("storage_path"):
            data["storage_path"] = "photos/general.jpg"
        res = supabase.table("media").insert(data).execute()
        if not res.data:
            raise HTTPException(status_code=400, detail="Failed to save media metadata")
        row = res.data[0]
        return MediaResponse(**row)
    except Exception as e:
        logger.error(f"Failed to save media: {e}")
        raise HTTPException(status_code=500, detail="Failed to save media")

@router.delete("/{media_id}", status_code=status.HTTP_204_NO_CONTENT, dependencies=MEDIA_MANAGER)
def delete_media(media_id: str):
    """Deletes media record from Supabase table and cleans up file from Supabase Storage bucket."""
    supabase = get_supabase_admin()
    try:
        # Fetch existing record to obtain storage_path
        res = supabase.table("media").select("storage_path").eq("id", media_id).execute()
        if res.data and len(res.data) > 0:
            storage_path = res.data[0].get("storage_path")
            if storage_path:
                try:
                    # Clean path and remove from Supabase Storage buckets
                    clean_path = storage_path.replace("media/", "").replace("photos/", "")
                    for bucket in ["media", "photos"]:
                        try:
                            supabase.storage.from_(bucket).remove([storage_path, clean_path])
                        except Exception:
                            pass
                except Exception as st_e:
                    logger.warning(f"Supabase storage delete error: {st_e}")

        # Delete database row
        supabase.table("media").delete().eq("id", media_id).execute()
        return None
    except Exception as e:
        logger.error(f"Failed to delete media: {e}")
        raise HTTPException(status_code=500, detail="Failed to delete media")

