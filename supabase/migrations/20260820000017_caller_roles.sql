-- Migration 20260820000017: Roles (user < media_manager < organizer < super_admin) become the
-- single source of admin access. Run AFTER 20260820000016 has committed.
--
-- 1. Promote legacy 'admin' rows to 'super_admin', and forbid 'admin' from now on.
-- 2. Close self-promotion: signup metadata can no longer set a role, and signed-in users
--    cannot change their own role through PostgREST.
-- 3. Role-ranked helpers; every policy that checked role = 'admin' now uses them.
-- 4. Players can no longer insert/update their own registrations directly (the backend
--    does this with the service role); this closed a "confirm without paying" hole.
-- 5. accept_admin_invitation(): one transaction that grants an invited Role.

BEGIN;

-- 0. admin_invitations (from 20260820000010, in case that migration was never applied) -----
CREATE TABLE IF NOT EXISTS public.admin_invitations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT NOT NULL,
    name TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'organizer', -- 'super_admin' | 'organizer' | 'media_manager'
    token TEXT UNIQUE NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending', -- 'pending' | 'accepted' | 'revoked' | 'expired'
    invited_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    invited_by_name TEXT,
    custom_message TEXT,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_admin_invitations_token ON public.admin_invitations(token);
CREATE INDEX IF NOT EXISTS idx_admin_invitations_email ON public.admin_invitations(email);
CREATE INDEX IF NOT EXISTS idx_admin_invitations_status ON public.admin_invitations(status);
ALTER TABLE public.admin_invitations ENABLE ROW LEVEL SECURITY;

-- 1. Legacy admins -> super_admin --------------------------------------------------------
UPDATE public.profiles SET role = 'super_admin' WHERE role = 'admin';

-- The first super_admin on a fresh database is granted explicitly with
-- backend/scripts/promote_super_admin.py, never by an address baked into a migration.

ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_role_not_legacy_admin;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_role_not_legacy_admin CHECK (role <> 'admin');

-- 3. Role helpers ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.role_rank(r public.user_role)
RETURNS INT
LANGUAGE sql
IMMUTABLE
AS $$
    SELECT CASE r::text
        WHEN 'super_admin'   THEN 3
        WHEN 'organizer'     THEN 2
        WHEN 'media_manager' THEN 1
        ELSE 0
    END;
$$;

CREATE OR REPLACE FUNCTION public.has_role(min_role public.user_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid()
          AND public.role_rank(role) >= public.role_rank(min_role)
    );
$$;

-- is_admin() keeps its name for the existing event / registration / payment / media policies.
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
    SELECT public.has_role('organizer');
$$;

-- 2a. Signed-in users cannot set or change a role ---------------------------------------
CREATE OR REPLACE FUNCTION public.guard_profile_role()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    -- Only requests made with a user's own session (PostgREST as anon/authenticated) are restricted.
    -- The backend (service_role), SQL editor, and SECURITY DEFINER functions are unaffected.
    IF coalesce(auth.role(), '') IN ('anon', 'authenticated') THEN
        IF TG_OP = 'INSERT' THEN
            NEW.role := 'user';
        ELSIF NEW.role IS DISTINCT FROM OLD.role THEN
            RAISE EXCEPTION 'ROLE_CHANGE_FORBIDDEN';
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_guard_profile_role ON public.profiles;
CREATE TRIGGER trigger_guard_profile_role
    BEFORE INSERT OR UPDATE ON public.profiles
    FOR EACH ROW
    EXECUTE FUNCTION public.guard_profile_role();

-- 2b. Signup trigger: role always starts as 'user' (was: taken from signup metadata) --------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    raw_name TEXT;
    raw_username TEXT;
    raw_phone TEXT;
    raw_display_pic TEXT;
    raw_pos_text TEXT;
    final_pos public.football_position;
    temp_username TEXT;
    suffix INT := 1;
BEGIN
    BEGIN
        raw_name := COALESCE(NEW.raw_user_meta_data->>'name', NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1));
        IF raw_name IS NULL OR TRIM(raw_name) = '' THEN
            raw_name := 'Player';
        END IF;

        raw_username := LOWER(TRIM(COALESCE(NEW.raw_user_meta_data->>'username', split_part(NEW.email, '@', 1))));
        IF raw_username IS NULL OR TRIM(raw_username) = '' THEN
            raw_username := 'player_' || substr(NEW.id::text, 1, 6);
        END IF;

        raw_phone := COALESCE(NEW.raw_user_meta_data->>'phone', NEW.raw_user_meta_data->>'mobile_number');
        raw_display_pic := NEW.raw_user_meta_data->>'display_picture_url';
        raw_pos_text := COALESCE(NEW.raw_user_meta_data->>'position', 'Midfielder');
    EXCEPTION WHEN OTHERS THEN
        raw_name := 'Player';
        raw_username := 'player_' || substr(NEW.id::text, 1, 6);
        raw_pos_text := 'Midfielder';
    END;

    BEGIN
        CASE LOWER(raw_pos_text)
            WHEN 'goalkeeper' THEN final_pos := 'Goalkeeper'::public.football_position;
            WHEN 'defender'   THEN final_pos := 'Defender'::public.football_position;
            WHEN 'forward'    THEN final_pos := 'Forward'::public.football_position;
            ELSE final_pos := 'Midfielder'::public.football_position;
        END CASE;
    EXCEPTION WHEN OTHERS THEN
        final_pos := 'Midfielder'::public.football_position;
    END;

    temp_username := raw_username;
    BEGIN
        WHILE EXISTS (SELECT 1 FROM public.profiles WHERE LOWER(username) = temp_username AND id != NEW.id) LOOP
            temp_username := raw_username || '_' || suffix;
            suffix := suffix + 1;
        END LOOP;
    EXCEPTION WHEN OTHERS THEN
        temp_username := raw_username || '_' || substr(NEW.id::text, 1, 4);
    END;

    BEGIN
        INSERT INTO public.profiles (
            id, name, username, phone,
            emergency_contact_name, emergency_contact_phone,
            display_picture_url, position, role
        )
        VALUES (
            NEW.id, raw_name, temp_username, raw_phone,
            NEW.raw_user_meta_data->>'emergency_contact_name',
            COALESCE(NEW.raw_user_meta_data->>'emergency_contact_phone', raw_phone),
            raw_display_pic, final_pos, 'user'
        )
        ON CONFLICT (id) DO UPDATE SET
            name = EXCLUDED.name,
            username = COALESCE(public.profiles.username, EXCLUDED.username),
            phone = COALESCE(EXCLUDED.phone, public.profiles.phone);
    EXCEPTION WHEN OTHERS THEN
        BEGIN
            INSERT INTO public.profiles (id, name, username)
            VALUES (NEW.id, raw_name, temp_username)
            ON CONFLICT (id) DO NOTHING;
        EXCEPTION WHEN OTHERS THEN
            NULL;
        END;
    END;

    RETURN NEW;
END;
$$;

-- 3b. Policies that checked role = 'admin' ----------------------------------------------------
DROP POLICY IF EXISTS "Admins can manage all profiles" ON public.profiles;
CREATE POLICY "Admins can manage all profiles"
    ON public.profiles
    FOR ALL
    USING (public.has_role('super_admin'));

DROP POLICY IF EXISTS "Admins can view invitations" ON public.admin_invitations;
DROP POLICY IF EXISTS "Admins can insert invitations" ON public.admin_invitations;
DROP POLICY IF EXISTS "Admins can update invitations" ON public.admin_invitations;
DROP POLICY IF EXISTS "Admins can delete invitations" ON public.admin_invitations;
DROP POLICY IF EXISTS "Super admins manage invitations" ON public.admin_invitations;
CREATE POLICY "Super admins manage invitations"
    ON public.admin_invitations
    FOR ALL
    USING (public.has_role('super_admin'))
    WITH CHECK (public.has_role('super_admin'));

DROP POLICY IF EXISTS "Admins can manage media" ON public.media;
CREATE POLICY "Admins can manage media"
    ON public.media
    FOR ALL
    USING (public.has_role('media_manager'));

-- 4. Registrations change only through the backend -------------------------------------
DROP POLICY IF EXISTS "Users can register themselves" ON public.registrations;
DROP POLICY IF EXISTS "Users can update own registration" ON public.registrations;

-- 5. Accepting an Admin invitation ---------------------------------------------------------
CREATE OR REPLACE FUNCTION public.accept_admin_invitation(p_token TEXT, p_user_id UUID, p_email TEXT)
RETURNS public.user_role
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    inv public.admin_invitations%ROWTYPE;
    invited_role public.user_role;
    final_role public.user_role;
BEGIN
    SELECT * INTO inv FROM public.admin_invitations WHERE token = p_token FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'INVITE_NOT_FOUND';
    END IF;
    IF inv.status <> 'pending' THEN
        RAISE EXCEPTION 'INVITE_NOT_PENDING';
    END IF;
    IF inv.expires_at < now() THEN
        RAISE EXCEPTION 'INVITE_EXPIRED';
    END IF;
    IF lower(trim(inv.email)) <> lower(trim(coalesce(p_email, ''))) THEN
        RAISE EXCEPTION 'INVITE_EMAIL_MISMATCH';
    END IF;
    IF inv.role NOT IN ('media_manager', 'organizer', 'super_admin') THEN
        RAISE EXCEPTION 'INVITE_BAD_ROLE';
    END IF;
    invited_role := inv.role::public.user_role;

    -- Never demote: accepting a lower invitation keeps the higher Role.
    UPDATE public.profiles
       SET role = CASE WHEN public.role_rank(role) >= public.role_rank(invited_role) THEN role ELSE invited_role END
     WHERE id = p_user_id
    RETURNING role INTO final_role;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'PROFILE_NOT_FOUND';
    END IF;

    UPDATE public.admin_invitations
       SET status = 'accepted', updated_at = now()
     WHERE id = inv.id;

    RETURN final_role;
END;
$$;

-- Trusts its p_user_id / p_email arguments, so only the backend (service_role) may call it.
REVOKE ALL ON FUNCTION public.accept_admin_invitation(TEXT, UUID, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.accept_admin_invitation(TEXT, UUID, TEXT) TO service_role;

COMMIT;

-- Storage policies (only if storage.sql was applied). Kept outside the main transaction so a
-- permissions difference on storage.objects cannot roll back the steps above.
DO $$
BEGIN
    DROP POLICY IF EXISTS "Admins can upload event media" ON storage.objects;
    DROP POLICY IF EXISTS "Admins can manage event media" ON storage.objects;
    CREATE POLICY "Admins can upload event media"
        ON storage.objects FOR INSERT
        WITH CHECK (bucket_id = 'event-media' AND public.has_role('media_manager'));
    CREATE POLICY "Admins can manage event media"
        ON storage.objects FOR ALL
        USING (bucket_id = 'event-media' AND public.has_role('media_manager'));
EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'Skipped storage.objects policies: %', SQLERRM;
END $$;
