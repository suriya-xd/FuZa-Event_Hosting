-- Migration: Add teams_per_session to events table
-- Version: 20260820000013

ALTER TABLE public.events
ADD COLUMN IF NOT EXISTS teams_per_session INTEGER NOT NULL DEFAULT 2;

COMMENT ON COLUMN public.events.teams_per_session IS 'Number of teams playing in this session (e.g. 2, 3, 4 teams)';
