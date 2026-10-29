-- Migration: Add game_format to events table
-- Supported formats: '5v5', '7v7', '9v9', '11v11'

ALTER TABLE public.events
ADD COLUMN IF NOT EXISTS game_format TEXT NOT NULL DEFAULT '5v5';

COMMENT ON COLUMN public.events.game_format IS 'Match game format: 5v5, 7v7, 9v9, or 11v11';
