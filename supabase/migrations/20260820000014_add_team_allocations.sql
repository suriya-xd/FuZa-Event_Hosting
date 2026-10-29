-- Migration: Add team_allocations column to events table
-- Version: 20260820000014

ALTER TABLE public.events
ADD COLUMN IF NOT EXISTS team_allocations JSONB DEFAULT '{}'::jsonb;

COMMENT ON COLUMN public.events.team_allocations IS 'Pitch slot assignments and team allocations for registered players';
