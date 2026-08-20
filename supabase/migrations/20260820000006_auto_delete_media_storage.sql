-- Migration: 20260820000006_auto_delete_media_storage.sql
-- Description: Automatically remove file from Supabase storage objects when media table row is deleted

CREATE OR REPLACE FUNCTION public.delete_media_storage_object()
RETURNS TRIGGER AS $$
BEGIN
    IF OLD.storage_path IS NOT NULL THEN
        -- Attempt cleanup of object from storage.objects
        DELETE FROM storage.objects
        WHERE (name = OLD.storage_path OR name = REPLACE(OLD.storage_path, 'media/', ''))
          AND bucket_id IN ('media', 'photos');
    END IF;
    RETURN OLD;
EXCEPTION
    WHEN OTHERS THEN
        RETURN OLD;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trigger_delete_media_storage ON public.media;

CREATE TRIGGER trigger_delete_media_storage
    AFTER DELETE ON public.media
    FOR EACH ROW
    EXECUTE FUNCTION public.delete_media_storage_object();
