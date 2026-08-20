from typing import List, Optional
from fastapi import APIRouter, HTTPException, Query, status
from app.schemas.media import MediaCreate, MediaResponse
from app.core.supabase import get_supabase_admin

router = APIRouter(prefix="/media", tags=["Media"])

@router.get("", response_model=List[MediaResponse])
def list_media(
    event_id: Optional[str] = Query(None, description="Filter media tagged to a specific event"),
    limit: int = Query(50, ge=1, le=100)
):
    """Retrieves uploaded match photography and media."""
    supabase = get_supabase_admin()
    try:
        query = supabase.table("media").select("*, events(title)").order("uploaded_at", desc=True).limit(limit)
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
                caption=row.get("caption"),
                uploaded_by=row.get("uploaded_by"),
                uploaded_at=row["uploaded_at"]
            ))
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch media: {str(e)}")

@router.post("", response_model=MediaResponse, status_code=status.HTTP_201_CREATED)
def tag_and_save_media(payload: MediaCreate):
    """Admin endpoint to record uploaded media tagged with an event."""
    supabase = get_supabase_admin()
    try:
        res = supabase.table("media").insert(payload.model_dump()).execute()
        if not res.data:
            raise HTTPException(status_code=400, detail="Failed to save media metadata")
        row = res.data[0]
        return MediaResponse(**row)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to save media: {str(e)}")
