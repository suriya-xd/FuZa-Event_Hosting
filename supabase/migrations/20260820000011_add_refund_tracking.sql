-- Migration: Add refund_id to payments for Razorpay refund tracking
-- Version: 20260820000011

-- 1. Add refund_id column to payments table for storing Razorpay refund IDs
ALTER TABLE public.payments
    ADD COLUMN IF NOT EXISTS refund_id TEXT;

-- 2. Create index for faster refund lookups
CREATE INDEX IF NOT EXISTS idx_payments_refund_id ON public.payments (refund_id);
