-- Migration: Add refund_id to payments for Razorpay refund tracking
-- Version: 20260820000011

-- 1. Add refund_id column to payments table for storing Razorpay refund IDs
ALTER TABLE public.payments
    ADD COLUMN IF NOT EXISTS refund_id TEXT;

-- 2. Create index for faster refund lookups
CREATE INDEX IF NOT EXISTS idx_payments_refund_id ON public.payments (refund_id);

-- 3. Extend the registration_status ENUM to include 'cancelled' and 'refunded'.
--    ALTER TYPE ... ADD VALUE is idempotent-safe with IF NOT EXISTS (Postgres 9.6+).
ALTER TYPE registration_status ADD VALUE IF NOT EXISTS 'cancelled';
ALTER TYPE registration_status ADD VALUE IF NOT EXISTS 'refunded';

