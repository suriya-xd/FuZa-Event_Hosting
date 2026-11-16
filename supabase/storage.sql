-- Supabase Storage Configuration for FuZa Football Platform
-- Safe to re-run: every policy is dropped and recreated.

-- 1. Create Buckets
-- Size caps: avatars 1 MB, event-media 3 MB. The apps upload ~20 KB avatars and ~300 KB photos;
-- the caps stop raw camera files. Keep in sync with migration 20260820000020.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES 
    ('avatars', 'avatars', true, 1048576, ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/gif']),
    ('event-media', 'event-media', true, 3145728, ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/gif'])
ON CONFLICT (id) DO UPDATE SET
    public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

-- 2. Storage Policies for 'avatars' Bucket
-- Anyone can view profile avatars
DROP POLICY IF EXISTS "Public avatar read" ON storage.objects;
CREATE POLICY "Public avatar read"
    ON storage.objects FOR SELECT
    USING (bucket_id = 'avatars');

-- Authenticated users can upload their own avatar
DROP POLICY IF EXISTS "Authenticated users can upload avatar" ON storage.objects;
CREATE POLICY "Authenticated users can upload avatar"
    ON storage.objects FOR INSERT
    WITH CHECK (
        bucket_id = 'avatars' 
        AND auth.role() = 'authenticated'
        AND (storage.foldername(name))[1] = auth.uid()::text
    );

-- Authenticated users can update/delete their own avatar
DROP POLICY IF EXISTS "Users can manage own avatar" ON storage.objects;
CREATE POLICY "Users can manage own avatar"
    ON storage.objects FOR ALL
    USING (
        bucket_id = 'avatars' 
        AND auth.role() = 'authenticated'
        AND (storage.foldername(name))[1] = auth.uid()::text
    );

-- 3. Storage Policies for 'event-media' Bucket
-- Anyone can view event photos/media
DROP POLICY IF EXISTS "Public event media read" ON storage.objects;
CREATE POLICY "Public event media read"
    ON storage.objects FOR SELECT
    USING (bucket_id = 'event-media');

-- Only media managers (and above) can upload or manage event media.
-- Uses public.has_role() from migration 20260820000017_caller_roles.sql: apply migrations first.
DROP POLICY IF EXISTS "Admins can upload event media" ON storage.objects;
CREATE POLICY "Admins can upload event media"
    ON storage.objects FOR INSERT
    WITH CHECK (
        bucket_id = 'event-media'
        AND public.has_role('media_manager')
    );

DROP POLICY IF EXISTS "Admins can manage event media" ON storage.objects;
CREATE POLICY "Admins can manage event media"
    ON storage.objects FOR ALL
    USING (
        bucket_id = 'event-media'
        AND public.has_role('media_manager')
    );
