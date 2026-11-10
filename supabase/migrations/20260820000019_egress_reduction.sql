-- Egress reduction.
--
-- 1. get_user_emails(): emails for a given set of users. Replaces listing every auth user
--    (full records, including user_metadata) just to show emails on one organizer roster.
-- 2. Photos must be links, not inline images. A base64 data: URL in profiles.display_picture_url
--    is downloaded again by every roster query that joins profiles; the same for media.media_url.
--    NOT VALID: existing rows aren't checked (run backend/scripts/migrate_avatars_to_storage.py
--    to clean those up), but every new write is.

BEGIN;

CREATE OR REPLACE FUNCTION public.get_user_emails(p_user_ids UUID[])
RETURNS TABLE (id UUID, email TEXT)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
    SELECT u.id, u.email::text
      FROM auth.users u
     WHERE u.id = ANY(p_user_ids);
$$;

REVOKE ALL ON FUNCTION public.get_user_emails(UUID[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_user_emails(UUID[]) TO service_role;

ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_display_picture_is_link;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_display_picture_is_link
    CHECK (display_picture_url IS NULL
           OR (display_picture_url NOT ILIKE 'data:%' AND length(display_picture_url) <= 2048))
    NOT VALID;

ALTER TABLE public.media DROP CONSTRAINT IF EXISTS media_url_is_link;
ALTER TABLE public.media ADD CONSTRAINT media_url_is_link
    CHECK (media_url NOT ILIKE 'data:%' AND length(media_url) <= 2048)
    NOT VALID;

COMMIT;
