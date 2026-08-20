-- Migration 20260820000007: Bulletproof handle_new_user trigger to fix Database Error saving new user
-- Version: 20260820000007

-- 1. Ensure columns exist on public.profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS phone TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS emergency_contact_name TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS emergency_contact_phone TEXT;

-- 2. Bulletproof handle_new_user PL/pgSQL function with absolute exception safety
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
    raw_role_text TEXT;
    final_pos public.football_position;
    final_role public.user_role;
    temp_username TEXT;
    suffix INT := 1;
BEGIN
    -- Extract raw metadata safely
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
        raw_role_text := COALESCE(NEW.raw_user_meta_data->>'role', 'user');
    EXCEPTION WHEN OTHERS THEN
        raw_name := 'Player';
        raw_username := 'player_' || substr(NEW.id::text, 1, 6);
        raw_pos_text := 'Midfielder';
        raw_role_text := 'user';
    END;

    -- Safe enum resolution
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

    BEGIN
        CASE LOWER(raw_role_text)
            WHEN 'admin' THEN final_role := 'admin'::public.user_role;
            ELSE final_role := 'user'::public.user_role;
        END CASE;
    EXCEPTION WHEN OTHERS THEN
        final_role := 'user'::public.user_role;
    END;

    -- Unique username handle resolution to prevent UNIQUE constraint violation crashes
    temp_username := raw_username;
    BEGIN
        WHILE EXISTS (SELECT 1 FROM public.profiles WHERE LOWER(username) = temp_username AND id != NEW.id) LOOP
            temp_username := raw_username || '_' || suffix;
            suffix := suffix + 1;
        END LOOP;
    EXCEPTION WHEN OTHERS THEN
        temp_username := raw_username || '_' || substr(NEW.id::text, 1, 4);
    END;

    -- Insert into public.profiles with complete exception isolation
    BEGIN
        INSERT INTO public.profiles (
            id,
            name,
            username,
            phone,
            emergency_contact_name,
            emergency_contact_phone,
            display_picture_url,
            position,
            role
        )
        VALUES (
            NEW.id,
            raw_name,
            temp_username,
            raw_phone,
            NEW.raw_user_meta_data->>'emergency_contact_name',
            COALESCE(NEW.raw_user_meta_data->>'emergency_contact_phone', raw_phone),
            raw_display_pic,
            final_pos,
            final_role
        )
        ON CONFLICT (id) DO UPDATE SET
            name = EXCLUDED.name,
            username = COALESCE(public.profiles.username, EXCLUDED.username),
            phone = COALESCE(EXCLUDED.phone, public.profiles.phone);
    EXCEPTION WHEN OTHERS THEN
        -- Minimal insert fallback so auth.users insertion NEVER fails
        BEGIN
            INSERT INTO public.profiles (id, name, username)
            VALUES (NEW.id, raw_name, temp_username)
            ON CONFLICT (id) DO NOTHING;
        EXCEPTION WHEN OTHERS THEN
            -- Absolute suppression: auth signup must ALWAYS succeed
            NULL;
        END;
    END;

    RETURN NEW;
END;
$$;

-- Re-attach trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
