-- Add phone column and username auth RPCs with bulletproof trigger
-- Version: 20260820000004

-- 1. Add phone column to public.profiles if not present
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS phone TEXT;

-- 2. Update handle_new_user trigger to populate profiles safely without ever failing auth signup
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
    raw_pos TEXT;
    raw_role TEXT;
    raw_em_name TEXT;
    raw_em_phone TEXT;
    temp_username TEXT;
    suffix INT := 1;
BEGIN
    -- Safely extract metadata strings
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
        raw_pos := COALESCE(NEW.raw_user_meta_data->>'position', 'Midfielder');
        raw_role := COALESCE(NEW.raw_user_meta_data->>'role', 'user');
        raw_em_name := NEW.raw_user_meta_data->>'emergency_contact_name';
        raw_em_phone := COALESCE(NEW.raw_user_meta_data->>'emergency_contact_phone', raw_phone);
    EXCEPTION WHEN OTHERS THEN
        raw_name := 'Player';
        raw_username := 'player_' || substr(NEW.id::text, 1, 6);
        raw_pos := 'Midfielder';
        raw_role := 'user';
    END;

    -- Ensure unique username handle to prevent UNIQUE constraint violation crashes
    temp_username := raw_username;
    BEGIN
        WHILE EXISTS (SELECT 1 FROM public.profiles WHERE LOWER(username) = temp_username AND id != NEW.id) LOOP
            temp_username := raw_username || '_' || suffix;
            suffix := suffix + 1;
        END LOOP;
    EXCEPTION WHEN OTHERS THEN
        temp_username := raw_username || '_' || substr(NEW.id::text, 1, 4);
    END;

    -- Insert profile with EXCEPTION catch so auth signup NEVER fails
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
            raw_em_name,
            raw_em_phone,
            raw_display_pic,
            raw_pos::public.football_position,
            raw_role::public.user_role
        )
        ON CONFLICT (id) DO UPDATE SET
            name = EXCLUDED.name,
            username = COALESCE(public.profiles.username, EXCLUDED.username),
            phone = COALESCE(EXCLUDED.phone, public.profiles.phone),
            emergency_contact_name = COALESCE(EXCLUDED.emergency_contact_name, public.profiles.emergency_contact_name),
            emergency_contact_phone = COALESCE(EXCLUDED.emergency_contact_phone, public.profiles.emergency_contact_phone),
            display_picture_url = COALESCE(EXCLUDED.display_picture_url, public.profiles.display_picture_url),
            position = COALESCE(EXCLUDED.position, public.profiles.position);
    EXCEPTION WHEN OTHERS THEN
        -- Fallback insert if 'phone' column does not exist yet in live table schema
        BEGIN
            INSERT INTO public.profiles (
                id,
                name,
                username,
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
                raw_display_pic,
                raw_pos::public.football_position,
                raw_role::public.user_role
            )
            ON CONFLICT (id) DO UPDATE SET
                name = EXCLUDED.name,
                username = COALESCE(public.profiles.username, EXCLUDED.username);
        EXCEPTION WHEN OTHERS THEN
            RAISE WARNING 'handle_new_user trigger inner exception suppressed: %', SQLERRM;
        END;
    END;

    RETURN NEW;
EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'handle_new_user top-level exception suppressed: %', SQLERRM;
    RETURN NEW;
END;
$$;

-- Re-attach trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 3. Function to resolve email from username (for dual login)
CREATE OR REPLACE FUNCTION public.get_email_by_username(p_username TEXT)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    found_email TEXT;
BEGIN
    SELECT u.email INTO found_email
    FROM auth.users u
    JOIN public.profiles p ON p.id = u.id
    WHERE LOWER(p.username) = LOWER(TRIM(p_username))
    LIMIT 1;

    RETURN found_email;
END;
$$;

-- 4. Function to check if a username is available
CREATE OR REPLACE FUNCTION public.check_username_available(p_username TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    IF p_username IS NULL OR TRIM(p_username) = '' THEN
        RETURN FALSE;
    END IF;

    RETURN NOT EXISTS (
        SELECT 1 FROM public.profiles
        WHERE LOWER(username) = LOWER(TRIM(p_username))
    );
END;
$$;

-- 5. RLS Policies on public.profiles to allow users to insert & update their own profile
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
    CREATE POLICY "Users can insert their own profile"
        ON public.profiles
        FOR INSERT
        WITH CHECK (auth.uid() = id);
EXCEPTION
    WHEN duplicate_object THEN NULL;
    WHEN OTHERS THEN NULL;
END $$;

DO $$ BEGIN
    CREATE POLICY "Users can update their own profile"
        ON public.profiles
        FOR UPDATE
        USING (auth.uid() = id);
EXCEPTION
    WHEN duplicate_object THEN NULL;
    WHEN OTHERS THEN NULL;
END $$;

