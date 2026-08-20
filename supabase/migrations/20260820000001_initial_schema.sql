-- Initial Database Schema for FuZa Football Event Management Platform
-- Version: 20260820000001

-- 1. Create Custom Types & Enums
DO $$ BEGIN
    CREATE TYPE user_role AS ENUM ('admin', 'user');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE football_position AS ENUM ('Goalkeeper', 'Defender', 'Midfielder', 'Forward');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE registration_status AS ENUM ('pending', 'confirmed', 'cancelled');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE payment_status AS ENUM ('pending', 'succeeded', 'failed', 'refunded');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 2. Profiles Table (extends Supabase auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    username TEXT UNIQUE,
    display_picture_url TEXT,
    position football_position DEFAULT 'Midfielder',
    role user_role DEFAULT 'user' NOT NULL,
    emergency_contact_name TEXT,
    emergency_contact_phone TEXT,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Events Table
CREATE TABLE IF NOT EXISTS public.events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    description TEXT,
    event_date TIMESTAMPTZ NOT NULL,
    venue_name TEXT NOT NULL,
    venue_address TEXT NOT NULL,
    venue_maps_url TEXT,
    cost_cents INTEGER NOT NULL DEFAULT 0, -- In smallest currency unit (e.g. 1000 = $10.00 / £10.00)
    currency TEXT NOT NULL DEFAULT 'GBP',
    max_participants INTEGER NOT NULL DEFAULT 14,
    share_slug TEXT UNIQUE NOT NULL,
    is_cancelled BOOLEAN NOT NULL DEFAULT FALSE,
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. Registrations Table
CREATE TABLE IF NOT EXISTS public.registrations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    status registration_status DEFAULT 'pending' NOT NULL,
    attended BOOLEAN DEFAULT FALSE,
    registered_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    CONSTRAINT unique_user_event_registration UNIQUE (event_id, user_id)
);

-- 5. Payments Table
CREATE TABLE IF NOT EXISTS public.payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    registration_id UUID NOT NULL REFERENCES public.registrations(id) ON DELETE CASCADE,
    stripe_session_id TEXT UNIQUE,
    stripe_payment_intent_id TEXT UNIQUE,
    amount_cents INTEGER NOT NULL,
    currency TEXT NOT NULL DEFAULT 'GBP',
    status payment_status DEFAULT 'pending' NOT NULL,
    receipt_url TEXT,
    paid_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 6. Media Table (Match Photos & Highlights tagged to events)
CREATE TABLE IF NOT EXISTS public.media (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID REFERENCES public.events(id) ON DELETE SET NULL,
    storage_path TEXT NOT NULL,
    media_url TEXT NOT NULL,
    caption TEXT,
    uploaded_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    uploaded_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 7. Indexes for Query Performance
CREATE INDEX IF NOT EXISTS idx_events_date ON public.events (event_date);
CREATE INDEX IF NOT EXISTS idx_events_slug ON public.events (share_slug);
CREATE INDEX IF NOT EXISTS idx_registrations_event ON public.registrations (event_id);
CREATE INDEX IF NOT EXISTS idx_registrations_user ON public.registrations (user_id);
CREATE INDEX IF NOT EXISTS idx_registrations_status ON public.registrations (status);
CREATE INDEX IF NOT EXISTS idx_payments_registration ON public.payments (registration_id);
CREATE INDEX IF NOT EXISTS idx_payments_stripe_session ON public.payments (stripe_session_id);
CREATE INDEX IF NOT EXISTS idx_media_event ON public.media (event_id);

-- 8. Functions & Triggers
-- Automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = timezone('utc'::text, now());
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS set_profiles_updated_at ON public.profiles;
CREATE TRIGGER set_profiles_updated_at
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS set_events_updated_at ON public.events;
CREATE TRIGGER set_events_updated_at
    BEFORE UPDATE ON public.events
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS set_registrations_updated_at ON public.registrations;
CREATE TRIGGER set_registrations_updated_at
    BEFORE UPDATE ON public.registrations
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS set_payments_updated_at ON public.payments;
CREATE TRIGGER set_payments_updated_at
    BEFORE UPDATE ON public.payments
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Auto-create profile on Supabase Auth signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
    raw_name TEXT;
    raw_username TEXT;
BEGIN
    raw_name := COALESCE(NEW.raw_user_meta_data->>'name', NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1));
    raw_username := COALESCE(NEW.raw_user_meta_data->>'username', split_part(NEW.email, '@', 1) || '_' || substr(NEW.id::text, 1, 4));

    INSERT INTO public.profiles (id, name, username, role, position)
    VALUES (
        NEW.id,
        raw_name,
        raw_username,
        COALESCE((NEW.raw_user_meta_data->>'role')::user_role, 'user'::user_role),
        'Midfielder'::football_position
    )
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        username = COALESCE(profiles.username, EXCLUDED.username);

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Helper function to check if the current user is an admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND role = 'admin'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 9. Row Level Security (RLS) Policies
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.media ENABLE ROW LEVEL SECURITY;

-- PROFILES POLICIES
-- Anyone authenticated can view public profile details (name, username, avatar, position, role)
CREATE POLICY "Public profile roster view"
    ON public.profiles
    FOR SELECT
    USING (true);

-- Users can update their own profile
CREATE POLICY "Users can update their own profile"
    ON public.profiles
    FOR UPDATE
    USING (auth.uid() = id);

-- Admins can update any profile
CREATE POLICY "Admins can manage all profiles"
    ON public.profiles
    FOR ALL
    USING (public.is_admin());

-- EVENTS POLICIES
-- Anyone can view events (public browsing)
CREATE POLICY "Events are viewable by everyone"
    ON public.events
    FOR SELECT
    USING (true);

-- Only admins can insert, update, delete events
CREATE POLICY "Admins can insert events"
    ON public.events
    FOR INSERT
    WITH CHECK (public.is_admin());

CREATE POLICY "Admins can update events"
    ON public.events
    FOR UPDATE
    USING (public.is_admin());

CREATE POLICY "Admins can delete events"
    ON public.events
    FOR DELETE
    USING (public.is_admin());

-- REGISTRATIONS POLICIES
-- Authenticated users can view registrations to see participant rosters
CREATE POLICY "Registrations viewable by authenticated users"
    ON public.registrations
    FOR SELECT
    USING (auth.role() = 'authenticated');

-- Users can create registrations for themselves
CREATE POLICY "Users can register themselves"
    ON public.registrations
    FOR INSERT
    WITH CHECK (auth.uid() = user_id);

-- Users can cancel their own registrations
CREATE POLICY "Users can update own registration"
    ON public.registrations
    FOR UPDATE
    USING (auth.uid() = user_id);

-- Admins can do anything on registrations
CREATE POLICY "Admins have full access to registrations"
    ON public.registrations
    FOR ALL
    USING (public.is_admin());

-- PAYMENTS POLICIES
-- Users can view their own payment receipts
CREATE POLICY "Users can view their own payments"
    ON public.payments
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.registrations r
            WHERE r.id = payments.registration_id
              AND r.user_id = auth.uid()
        )
    );

-- Admins can view all payments
CREATE POLICY "Admins can view all payments"
    ON public.payments
    FOR SELECT
    USING (public.is_admin());

-- Backend service role handles payment insertion and updates (bypasses RLS)

-- MEDIA POLICIES
-- Media is viewable by everyone
CREATE POLICY "Media is viewable by everyone"
    ON public.media
    FOR SELECT
    USING (true);

-- Admins can upload and manage media
CREATE POLICY "Admins can manage media"
    ON public.media
    FOR ALL
    USING (public.is_admin());
