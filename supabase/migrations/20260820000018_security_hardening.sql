-- Security hardening (see .scratch/security-audit/findings.md).
--
-- 1. Profiles and registrations are no longer world-readable through the anon key (H1, M3).
--    The backend (service_role) builds rosters and redacts contact details itself.
-- 2. VIP passes and guest invites move out of the public `events.description` text and the
--    backend's local JSON files into real tables that only the backend can read (H2, M2).
-- 3. claim_event_pass(): one transaction that checks and consumes a pass for its own event (H3).
-- 4. SECURITY DEFINER functions that trust their arguments are callable only by the backend (H4).
-- 5. Registration capacity counts guests, and organizer-removed players can't sign themselves back up.

BEGIN;

-- 1. Row level security -----------------------------------------------------------------------
DROP POLICY IF EXISTS "Public profile roster view" ON public.profiles;
DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Organizers can view all profiles" ON public.profiles;
CREATE POLICY "Users can view their own profile"
    ON public.profiles FOR SELECT
    USING (auth.uid() = id);
CREATE POLICY "Organizers can view all profiles"
    ON public.profiles FOR SELECT
    USING (public.has_role('organizer'));

DROP POLICY IF EXISTS "Registrations viewable by authenticated users" ON public.registrations;
DROP POLICY IF EXISTS "Users can view their own registrations" ON public.registrations;
CREATE POLICY "Users can view their own registrations"
    ON public.registrations FOR SELECT
    USING (auth.uid() = user_id);
-- "Admins have full access to registrations" (is_admin() = organizer and above) still applies.

-- 2. Passes and guest invites -----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.event_passes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    token TEXT UNIQUE NOT NULL,
    recipient_name TEXT,
    notes TEXT,
    max_uses INTEGER NOT NULL DEFAULT 1 CHECK (max_uses BETWEEN 1 AND 10),
    times_used INTEGER NOT NULL DEFAULT 0 CHECK (times_used >= 0),
    status TEXT NOT NULL DEFAULT 'active', -- 'active' | 'claimed' | 'expired' | 'revoked'
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_event_passes_event ON public.event_passes (event_id);

-- A personally invited player. user_id is set when the guest has an account (they also get a
-- confirmed registration); it is NULL for walk-in guests known only by name and contact details.
CREATE TABLE IF NOT EXISTS public.event_guests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    emergency_contact_name TEXT,
    emergency_contact_phone TEXT,
    position TEXT NOT NULL DEFAULT 'Midfielder',
    notes TEXT,
    invited_by TEXT NOT NULL DEFAULT 'Admin',
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    CONSTRAINT unique_event_guest_user UNIQUE (event_id, user_id)
);
CREATE INDEX IF NOT EXISTS idx_event_guests_event ON public.event_guests (event_id);

-- RLS on with no policies: only service_role (the backend) can read or write these.
ALTER TABLE public.event_passes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_guests ENABLE ROW LEVEL SECURITY;

-- Move existing passes / invites out of the description metadata, then drop them from it.
DO $$
DECLARE
    r RECORD;
    meta JSONB;
    item JSONB;
    base TEXT;
    rest JSONB;
    guest_user UUID;
BEGIN
    FOR r IN SELECT id, description FROM public.events WHERE description LIKE '%<!--fuza_meta:%' LOOP
        BEGIN
            meta := substring(r.description FROM '<!--fuza_meta:(.*?)-->')::jsonb;
        EXCEPTION WHEN OTHERS THEN
            meta := NULL;
        END;
        IF meta IS NULL OR jsonb_typeof(meta) <> 'object' THEN
            -- Unreadable metadata is useless to the app and may still hold contact details: drop it.
            UPDATE public.events
               SET description = btrim(regexp_replace(r.description, '<!--fuza_meta:.*?-->', '', 'g'))
             WHERE id = r.id;
            CONTINUE;
        END IF;

        FOR item IN SELECT * FROM jsonb_array_elements(COALESCE(meta->'passes', '[]'::jsonb)) LOOP
            BEGIN
                INSERT INTO public.event_passes (event_id, token, recipient_name, notes, max_uses, times_used, status, expires_at, created_at)
                VALUES (
                    r.id,
                    item->>'token',
                    item->>'recipient_name',
                    item->>'notes',
                    LEAST(GREATEST(COALESCE((item->>'max_uses')::int, 1), 1), 10),
                    GREATEST(COALESCE((item->>'times_used')::int, 0), 0),
                    COALESCE(item->>'status', 'active'),
                    COALESCE((item->>'expires_at')::timestamptz, now()),
                    COALESCE((item->>'created_at')::timestamptz, now())
                )
                ON CONFLICT (token) DO NOTHING;
            EXCEPTION WHEN OTHERS THEN
                RAISE NOTICE 'Skipped malformed pass on event %: %', r.id, SQLERRM;
            END;
        END LOOP;

        FOR item IN SELECT * FROM jsonb_array_elements(COALESCE(meta->'invites', '[]'::jsonb)) LOOP
            BEGIN
                guest_user := NULL;
                IF (item->>'user_id') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
                    SELECT id INTO guest_user FROM public.profiles WHERE id = (item->>'user_id')::uuid;
                END IF;
                INSERT INTO public.event_guests (event_id, user_id, name, email, phone, emergency_contact_name,
                                                 emergency_contact_phone, position, notes, invited_by, created_at)
                VALUES (
                    r.id, guest_user,
                    COALESCE(NULLIF(item->>'name', ''), 'Invited Player'),
                    item->>'email', item->>'phone',
                    item->>'emergency_contact_name', item->>'emergency_contact_phone',
                    COALESCE(item->>'position', 'Midfielder'),
                    item->>'notes',
                    COALESCE(item->>'invited_by', 'Admin'),
                    COALESCE((item->>'registered_at')::timestamptz, now())
                )
                ON CONFLICT (event_id, user_id) DO NOTHING;
            EXCEPTION WHEN OTHERS THEN
                RAISE NOTICE 'Skipped malformed invite on event %: %', r.id, SQLERRM;
            END;
        END LOOP;

        rest := meta - 'passes' - 'invites';
        base := btrim(regexp_replace(r.description, '<!--fuza_meta:.*?-->', '', 'g'));
        UPDATE public.events
           SET description = CASE
                   WHEN rest = '{}'::jsonb THEN base
                   ELSE base || '<!--fuza_meta:' || rest::text || '-->'
               END
         WHERE id = r.id;
    END LOOP;
END $$;

-- 5. Registration: capacity includes walk-in guests; removed players stay removed --------------
CREATE OR REPLACE FUNCTION public.register_for_event_atomic(
    p_event_id UUID,
    p_user_id UUID
)
RETURNS public.registrations
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_event public.events%ROWTYPE;
    v_existing public.registrations%ROWTYPE;
    v_current_count INTEGER;
    v_initial_status registration_status;
    v_new_reg public.registrations%ROWTYPE;
BEGIN
    SELECT * INTO v_event FROM public.events WHERE id = p_event_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'EVENT_NOT_FOUND';
    END IF;
    IF v_event.is_cancelled THEN
        RAISE EXCEPTION 'EVENT_CANCELLED';
    END IF;

    SELECT * INTO v_existing FROM public.registrations WHERE event_id = p_event_id AND user_id = p_user_id;
    IF FOUND THEN
        IF v_existing.status = 'confirmed' THEN
            RAISE EXCEPTION 'ALREADY_REGISTERED';
        END IF;
        IF v_existing.status = 'cancelled' THEN
            RAISE EXCEPTION 'REGISTRATION_REMOVED';
        END IF;
        RETURN v_existing;
    END IF;

    SELECT (SELECT COUNT(*) FROM public.registrations
             WHERE event_id = p_event_id AND status IN ('confirmed', 'pending'))
         + (SELECT COUNT(*) FROM public.event_guests
             WHERE event_id = p_event_id AND user_id IS NULL)
      INTO v_current_count;
    IF v_current_count >= v_event.max_participants THEN
        RAISE EXCEPTION 'EVENT_FULL';
    END IF;

    IF v_event.cost_cents = 0 THEN
        v_initial_status := 'confirmed'::registration_status;
    ELSE
        v_initial_status := 'pending'::registration_status;
    END IF;

    INSERT INTO public.registrations (event_id, user_id, status)
    VALUES (p_event_id, p_user_id, v_initial_status)
    RETURNING * INTO v_new_reg;
    RETURN v_new_reg;
END;
$$;

-- 3. Claiming a VIP pass ------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.claim_event_pass(p_event_id UUID, p_token TEXT, p_user_id UUID)
RETURNS public.event_guests
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_pass public.event_passes%ROWTYPE;
    v_event public.events%ROWTYPE;
    v_existing public.registrations%ROWTYPE;
    v_has_existing BOOLEAN;
    v_count INTEGER;
    v_name TEXT;
    v_guest public.event_guests%ROWTYPE;
BEGIN
    -- The pass must belong to this event: a token for one fixture never opens another.
    SELECT * INTO v_pass FROM public.event_passes
     WHERE token = p_token AND event_id = p_event_id
     FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'PASS_NOT_FOUND';
    END IF;
    IF v_pass.expires_at < now() THEN
        UPDATE public.event_passes SET status = 'expired' WHERE id = v_pass.id AND status = 'active';
        RAISE EXCEPTION 'PASS_EXPIRED';
    END IF;
    IF v_pass.status <> 'active' OR v_pass.times_used >= v_pass.max_uses THEN
        RAISE EXCEPTION 'PASS_USED';
    END IF;

    SELECT * INTO v_event FROM public.events WHERE id = p_event_id FOR UPDATE;
    IF v_event.is_cancelled THEN
        RAISE EXCEPTION 'EVENT_CANCELLED';
    END IF;
    IF v_event.event_date < now() THEN
        RAISE EXCEPTION 'EVENT_PAST';
    END IF;

    SELECT * INTO v_existing FROM public.registrations WHERE event_id = p_event_id AND user_id = p_user_id FOR UPDATE;
    v_has_existing := FOUND;
    IF v_has_existing AND v_existing.status = 'confirmed' THEN
        RAISE EXCEPTION 'ALREADY_REGISTERED';
    END IF;

    -- A caller holding a pending (unpaid) spot already counts towards capacity.
    SELECT (SELECT COUNT(*) FROM public.registrations
             WHERE event_id = p_event_id AND status IN ('confirmed', 'pending') AND user_id <> p_user_id)
         + (SELECT COUNT(*) FROM public.event_guests
             WHERE event_id = p_event_id AND user_id IS NULL)
      INTO v_count;
    IF v_count >= v_event.max_participants THEN
        RAISE EXCEPTION 'EVENT_FULL';
    END IF;

    IF v_has_existing THEN
        UPDATE public.registrations SET status = 'confirmed' WHERE id = v_existing.id;
    ELSE
        INSERT INTO public.registrations (event_id, user_id, status) VALUES (p_event_id, p_user_id, 'confirmed')
        ON CONFLICT (event_id, user_id) DO UPDATE SET status = 'confirmed';
    END IF;

    SELECT COALESCE(NULLIF(v_pass.recipient_name, ''), p.name, 'VIP Guest') INTO v_name
      FROM public.profiles p WHERE p.id = p_user_id;

    INSERT INTO public.event_guests (event_id, user_id, name, notes, invited_by, position,
                                     phone, emergency_contact_name, emergency_contact_phone)
    SELECT p_event_id, p_user_id, COALESCE(v_name, 'VIP Guest'), 'Claimed VIP pass', 'VIP Pass',
           COALESCE(p.position::text, 'Midfielder'), p.phone, p.emergency_contact_name, p.emergency_contact_phone
      FROM public.profiles p WHERE p.id = p_user_id
    ON CONFLICT (event_id, user_id) DO UPDATE SET notes = EXCLUDED.notes, invited_by = EXCLUDED.invited_by
    RETURNING * INTO v_guest;

    UPDATE public.event_passes
       SET times_used = times_used + 1,
           status = CASE WHEN times_used + 1 >= max_uses THEN 'claimed' ELSE status END
     WHERE id = v_pass.id;

    RETURN v_guest;
END;
$$;

-- 4. Functions that trust their arguments: backend only ------------------------------------------
REVOKE ALL ON FUNCTION public.register_for_event_atomic(UUID, UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.register_for_event_atomic(UUID, UUID) TO service_role;

REVOKE ALL ON FUNCTION public.claim_event_pass(UUID, TEXT, UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_event_pass(UUID, TEXT, UUID) TO service_role;

REVOKE ALL ON FUNCTION public.get_email_by_username(TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_email_by_username(TEXT) TO service_role;

REVOKE ALL ON FUNCTION public.check_email_exists(TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.check_email_exists(TEXT) TO service_role;

REVOKE ALL ON FUNCTION public.check_username_available(TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.check_username_available(TEXT) TO service_role;

COMMIT;
