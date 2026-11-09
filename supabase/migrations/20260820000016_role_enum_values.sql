-- Migration 20260820000016: add the admin Role values to public.user_role.
-- Must run (and commit) on its own BEFORE 20260820000017, because Postgres cannot
-- use a newly added enum value inside the transaction that added it.
-- The legacy 'admin' value cannot be dropped from an enum; 000017 forbids its use instead.

ALTER TYPE public.user_role ADD VALUE IF NOT EXISTS 'media_manager';
ALTER TYPE public.user_role ADD VALUE IF NOT EXISTS 'organizer';
ALTER TYPE public.user_role ADD VALUE IF NOT EXISTS 'super_admin';
