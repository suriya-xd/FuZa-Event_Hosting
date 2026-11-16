-- Photos live in Storage, never in table rows.
--
-- Base64 photos in media.media_url and profiles.display_picture_url (and in auth user_metadata,
-- which Supabase returns with every session) were re-downloaded on every request and exhausted
-- the egress quota. Migration 19 blocked new ones with NOT VALID checks; this one
--   1. purges any that are left (safe to re-run: it only touches inline/oversized values),
--   2. validates those checks so they now hold for every row,
--   3. adds media.thumbnail_url, the small copy galleries show in their grids,
--   4. caps bucket file sizes well above what the apps upload, so a raw camera file can't land.
-- Admin uploads go to the event-media bucket; the API stores only the resulting links.

BEGIN;

-- 1. Purge inline images.
DELETE FROM public.media
 WHERE media_url ILIKE 'data:%' OR length(media_url) > 2048;

UPDATE public.profiles
   SET display_picture_url = NULL
 WHERE display_picture_url ILIKE 'data:%' OR length(display_picture_url) > 2048;

UPDATE auth.users
   SET raw_user_meta_data = raw_user_meta_data - 'display_picture_url'
 WHERE raw_user_meta_data->>'display_picture_url' ILIKE 'data:%'
    OR length(raw_user_meta_data->>'display_picture_url') > 2048;

-- 2. Enforce the checks from migration 19 on every row.
ALTER TABLE public.profiles VALIDATE CONSTRAINT profiles_display_picture_is_link;
ALTER TABLE public.media VALIDATE CONSTRAINT media_url_is_link;

-- 3. Thumbnails.
ALTER TABLE public.media ADD COLUMN IF NOT EXISTS thumbnail_url TEXT;
ALTER TABLE public.media DROP CONSTRAINT IF EXISTS media_thumbnail_is_link;
ALTER TABLE public.media ADD CONSTRAINT media_thumbnail_is_link
    CHECK (thumbnail_url IS NULL
           OR (thumbnail_url NOT ILIKE 'data:%' AND length(thumbnail_url) <= 2048));

-- 4. File size caps (storage.sql sets the same values for new projects).
UPDATE storage.buckets SET file_size_limit = 1048576 WHERE id = 'avatars';      -- 1 MB (apps upload ~20 KB)
UPDATE storage.buckets SET file_size_limit = 3145728 WHERE id = 'event-media';  -- 3 MB (apps upload ~300 KB)

COMMIT;
