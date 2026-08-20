-- Migration 20260820000008: Add check_email_exists RPC function
-- Version: 20260820000008

CREATE OR REPLACE FUNCTION public.check_email_exists(p_email TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    IF p_email IS NULL OR TRIM(p_email) = '' THEN
        RETURN FALSE;
    END IF;

    RETURN EXISTS (
        SELECT 1 FROM auth.users
        WHERE LOWER(email) = LOWER(TRIM(p_email))
    );
END;
$$;
