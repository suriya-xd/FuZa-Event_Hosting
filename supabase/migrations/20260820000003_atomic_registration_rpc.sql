-- Migration: Atomic Event Registration Function with Pessimistic Locking
-- Version: 20260820000003

CREATE OR REPLACE FUNCTION public.register_for_event_atomic(
    p_event_id UUID,
    p_user_id UUID
)
RETURNS public.registrations
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_event public.events%ROWTYPE;
    v_existing public.registrations%ROWTYPE;
    v_current_count INTEGER;
    v_initial_status registration_status;
    v_new_reg public.registrations%ROWTYPE;
BEGIN
    -- 1. Acquire exclusive row lock on the target event
    SELECT * INTO v_event
    FROM public.events
    WHERE id = p_event_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'EVENT_NOT_FOUND';
    END IF;

    IF v_event.is_cancelled THEN
        RAISE EXCEPTION 'EVENT_CANCELLED';
    END IF;

    -- 2. Check for existing registration by the user
    SELECT * INTO v_existing
    FROM public.registrations
    WHERE event_id = p_event_id AND user_id = p_user_id;

    IF FOUND THEN
        IF v_existing.status = 'confirmed' THEN
            RAISE EXCEPTION 'ALREADY_REGISTERED';
        END IF;
        -- Return existing registration if pending (e.g. awaiting payment)
        RETURN v_existing;
    END IF;

    -- 3. Check current confirmed/pending capacity under the lock
    SELECT COUNT(*) INTO v_current_count
    FROM public.registrations
    WHERE event_id = p_event_id AND status IN ('confirmed', 'pending');

    IF v_current_count >= v_event.max_participants THEN
        RAISE EXCEPTION 'EVENT_FULL';
    END IF;

    -- 4. Determine initial status: free events are confirmed immediately; paid events start as pending
    IF v_event.cost_cents = 0 THEN
        v_initial_status := 'confirmed'::registration_status;
    ELSE
        v_initial_status := 'pending'::registration_status;
    END IF;

    -- 5. Insert registration atomically
    INSERT INTO public.registrations (event_id, user_id, status)
    VALUES (p_event_id, p_user_id, v_initial_status)
    RETURNING * INTO v_new_reg;

    RETURN v_new_reg;
END;
$$;
