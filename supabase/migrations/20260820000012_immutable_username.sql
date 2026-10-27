-- Migration: 20260820000012_immutable_username.sql
-- Enforce permanent username once set during sign-up

CREATE OR REPLACE FUNCTION public.prevent_username_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    -- If username was already set, prevent altering it
    IF OLD.username IS NOT NULL AND TRIM(OLD.username) != '' AND NEW.username IS DISTINCT FROM OLD.username THEN
        RAISE EXCEPTION 'Username cannot be changed.';
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_prevent_username_change ON public.profiles;
CREATE TRIGGER trigger_prevent_username_change
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW
    EXECUTE FUNCTION public.prevent_username_change();
