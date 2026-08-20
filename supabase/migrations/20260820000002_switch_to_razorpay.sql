-- Migration: Switch Payment Engine from Stripe to Razorpay
-- Version: 20260820000002

-- 1. Add Razorpay columns to payments table
ALTER TABLE public.payments 
    ADD COLUMN IF NOT EXISTS razorpay_order_id TEXT UNIQUE,
    ADD COLUMN IF NOT EXISTS razorpay_payment_id TEXT UNIQUE,
    ADD COLUMN IF NOT EXISTS razorpay_signature TEXT;

-- 2. Drop legacy Stripe indexes and columns
DROP INDEX IF EXISTS public.idx_payments_stripe_session;

ALTER TABLE public.payments
    DROP COLUMN IF EXISTS stripe_session_id,
    DROP COLUMN IF EXISTS stripe_payment_intent_id;

-- 3. Create indexes for fast lookup on Razorpay IDs
CREATE INDEX IF NOT EXISTS idx_payments_razorpay_order ON public.payments (razorpay_order_id);
CREATE INDEX IF NOT EXISTS idx_payments_razorpay_payment ON public.payments (razorpay_payment_id);
