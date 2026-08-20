-- Migration: 20260820000005_remove_media_caption.sql
-- Description: Drop caption column from public.media table

ALTER TABLE public.media DROP COLUMN IF EXISTS caption;
