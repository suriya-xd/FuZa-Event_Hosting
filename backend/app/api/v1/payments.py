import logging
from datetime import datetime
from fastapi import APIRouter, HTTPException, Request, Header, status
from app.schemas.payment import (
    CreateCheckoutSessionRequest,
    CreateCheckoutSessionResponse,
    PaymentReceiptResponse,
    PaymentStatus
)
from app.services.stripe_service import stripe_service
from app.core.supabase import get_supabase_admin
from app.core.config import settings

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/payments", tags=["Payments"])

@router.post("/create-checkout-session", response_model=CreateCheckoutSessionResponse)
def create_checkout_session(
    payload: CreateCheckoutSessionRequest,
    x_user_id: str = Header(..., description="User ID"),
    x_user_email: str = Header("player@fuza.com", description="User Email")
):
    """
    Creates a Stripe Checkout session for fixture registration.
    Initializes a pending registration if not already present.
    """
    supabase = get_supabase_admin()
    try:
        # Fetch event
        event_res = supabase.table("events").select("*").eq("id", payload.event_id).execute()
        if not event_res.data or len(event_res.data) == 0:
            raise HTTPException(status_code=404, detail="Event not found")
        event = event_res.data[0]

        if event.get("cost_cents", 0) <= 0:
            raise HTTPException(status_code=400, detail="This fixture is free; no payment needed.")

        # Ensure pending registration exists
        reg_res = supabase.table("registrations")\
            .select("*")\
            .eq("event_id", payload.event_id)\
            .eq("user_id", x_user_id)\
            .execute()

        if reg_res.data and len(reg_res.data) > 0:
            reg = reg_res.data[0]
            if reg["status"] == "confirmed":
                raise HTTPException(status_code=409, detail="Already confirmed for this fixture.")
            reg_id = reg["id"]
        else:
            new_reg = supabase.table("registrations").insert({
                "event_id": payload.event_id,
                "user_id": x_user_id,
                "status": "pending"
            }).execute()
            reg_id = new_reg.data[0]["id"]

        session_info = stripe_service.create_checkout_session(
            event_id=event["id"],
            event_title=event["title"],
            user_id=x_user_id,
            user_email=x_user_email,
            cost_cents=event["cost_cents"],
            currency=event.get("currency", "GBP")
        )

        # Record pending payment entry linked to registration
        supabase.table("payments").insert({
            "registration_id": reg_id,
            "stripe_session_id": session_info["session_id"],
            "amount_cents": event["cost_cents"],
            "currency": event.get("currency", "GBP"),
            "status": "pending"
        }).execute()

        return CreateCheckoutSessionResponse(**session_info)
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to initiate checkout: {e}")
        raise HTTPException(status_code=500, detail=f"Checkout initiation failed: {str(e)}")

@router.post("/webhook", status_code=status.HTTP_200_OK)
async def stripe_webhook(request: Request, stripe_signature: str = Header(None, alias="stripe-signature")):
    """
    Handles Stripe webhooks (e.g. checkout.session.completed, payment_intent.succeeded).
    Atomically marks the payment as succeeded and the registration as confirmed.
    """
    supabase = get_supabase_admin()
    payload = await request.body()

    try:
        if settings.STRIPE_WEBHOOK_SECRET and settings.STRIPE_WEBHOOK_SECRET != "whsec_placeholder" and stripe_signature:
            event = stripe_service.construct_event_from_webhook(payload, stripe_signature)
        else:
            # Fallback for dev / unconfigured secret
            import json
            event = json.loads(payload.decode('utf-8'))
            logger.info("Processing webhook without strict signature verification (development mode)")
    except Exception as e:
        logger.error(f"Webhook signature error: {e}")
        raise HTTPException(status_code=400, detail=f"Webhook error: {str(e)}")

    event_type = event.get("type")
    data_object = event.get("data", {}).get("object", {})

    logger.info(f"Received Stripe webhook event: {event_type}")

    if event_type == "checkout.session.completed":
        session_id = data_object.get("id")
        payment_intent_id = data_object.get("payment_intent")
        amount_total = data_object.get("amount_total", 0)

        # Update payment record
        pay_update = supabase.table("payments")\
            .update({
                "status": "succeeded",
                "stripe_payment_intent_id": payment_intent_id,
                "paid_at": datetime.utcnow().isoformat()
            })\
            .eq("stripe_session_id", session_id)\
            .execute()

        if pay_update.data and len(pay_update.data) > 0:
            reg_id = pay_update.data[0]["registration_id"]
            # Mark registration as confirmed
            supabase.table("registrations")\
                .update({"status": "confirmed"})\
                .eq("id", reg_id)\
                .execute()
            logger.info(f"Successfully confirmed registration {reg_id} via webhook")

    return {"status": "success", "event": event_type}

@router.get("/receipt/{registration_id}", response_model=PaymentReceiptResponse)
def get_payment_receipt(registration_id: str):
    """Fetches payment receipt details for an event registration."""
    supabase = get_supabase_admin()
    try:
        res = supabase.table("payments")\
            .select("*, registrations(event_id, events(title, cost_cents, currency))")\
            .eq("registration_id", registration_id)\
            .execute()

        if not res.data or len(res.data) == 0:
            raise HTTPException(status_code=404, detail="Receipt not found")

        pay = res.data[0]
        reg = pay.get("registrations") or {}
        event = reg.get("events") or {}

        amount = pay.get("amount_cents", 0)
        currency = pay.get("currency", "GBP")
        formatted = f"{currency.upper()} {amount / 100:.2f}"

        return PaymentReceiptResponse(
            payment_id=pay["id"],
            registration_id=registration_id,
            event_id=reg.get("event_id", ""),
            event_title=event.get("title", "Football Match"),
            amount_cents=amount,
            amount_formatted=formatted,
            currency=currency,
            status=pay.get("status", PaymentStatus.PENDING),
            receipt_url=pay.get("receipt_url"),
            transaction_id=pay.get("stripe_payment_intent_id") or pay.get("stripe_session_id"),
            paid_at=pay.get("paid_at")
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch receipt: {str(e)}")
