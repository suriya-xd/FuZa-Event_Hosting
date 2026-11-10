import json
import logging
from datetime import datetime, timezone
from typing import Optional
from fastapi import APIRouter, HTTPException, Request, Header, Depends, status
from app.schemas.payment import (
    CreateOrderRequest,
    CreateOrderResponse,
    VerifyPaymentRequest,
    VerifyPaymentResponse,
    PaymentReceiptResponse,
    PaymentStatus
)
from app.services.razorpay_service import (
    razorpay_service,
    RazorpayAuthError,
    RazorpayValidationError,
    RazorpayAPIError
)
from app.core.supabase import get_supabase_admin
from app.core.auth import Caller, current_user
from app.core.rate_limit import rate_limit
from app.api.v1.registrations import register_caller

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/payments", tags=["Payments"])


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


@router.post("/create-order", response_model=CreateOrderResponse,
             dependencies=[Depends(rate_limit("create_order", 20, 60))])
def create_order(
    payload: CreateOrderRequest,
    caller: Caller = Depends(current_user)
):
    """
    Creates a Razorpay Order for the caller's registration to a paid fixture.

    The amount always comes from the event; the client cannot choose it. The registration is
    created through the same atomic procedure as free sign-ups, so cancelled or full fixtures
    are refused before any money changes hands.
    """
    if not payload.event_id:
        raise HTTPException(status_code=400, detail="'event_id' is required.")

    supabase = get_supabase_admin()
    try:
        event_res = supabase.table("events").select("id, title, cost_cents, currency").eq("id", payload.event_id).execute()
    except Exception as e:
        logger.error(f"Event lookup failed for {payload.event_id}: {e}")
        raise HTTPException(status_code=500, detail="Could not load this fixture")
    if not event_res.data:
        raise HTTPException(status_code=404, detail="Event not found")
    event = event_res.data[0]

    cost_cents = event.get("cost_cents") or 0
    if cost_cents <= 0:
        raise HTTPException(status_code=400, detail="This fixture is free; no payment needed.")
    if cost_cents < 100:
        raise HTTPException(status_code=400, detail="Minimum event cost must be at least 100 paise (1 INR).")
    currency = event.get("currency") or "INR"

    registration = register_caller(supabase, event["id"], caller.id)
    if registration.get("status") == "confirmed":
        raise HTTPException(status_code=409, detail="Already confirmed for this fixture.")
    reg_id = str(registration["id"])

    try:
        order_info = razorpay_service.create_order(
            amount=cost_cents,
            currency=currency,
            receipt=f"rcpt_{str(event['id'])[:8]}_{reg_id[:8]}",
            event_id=event["id"],
            event_title=event.get("title", "Match"),
            user_id=caller.id,
            user_email=caller.email,
        )
    except RazorpayAuthError as e:
        logger.error(f"Razorpay authentication error: {e}")
        raise HTTPException(status_code=502, detail="Payments are temporarily unavailable.")
    except RazorpayValidationError as e:
        logger.warning(f"Razorpay validation error: {e}")
        raise HTTPException(status_code=400, detail="This order could not be created.")
    except RazorpayAPIError as e:
        logger.error(f"Razorpay API error: {e}")
        raise HTTPException(status_code=502, detail="Payments are temporarily unavailable.")

    # The payments row is what ties a Razorpay order to this registration. Without it the
    # payment could never be verified, so failing to write it fails the request.
    try:
        supabase.table("payments").insert({
            "registration_id": reg_id,
            "razorpay_order_id": order_info["order_id"],
            "amount_cents": cost_cents,
            "currency": currency,
            "status": "pending",
        }).execute()
    except Exception as e:
        logger.error(f"Could not record pending payment for order {order_info['order_id']}: {e}")
        raise HTTPException(status_code=500, detail="Could not start checkout. Please try again.")

    return CreateOrderResponse(
        order_id=order_info["order_id"],
        amount=order_info["amount"],
        amount_cents=order_info["amount_cents"],
        currency=order_info["currency"],
        key_id=order_info["key_id"],
        registration_id=reg_id,
        receipt=order_info.get("receipt"),
    )


def _load_payment_for_order(supabase, order_id: str) -> Optional[dict]:
    res = supabase.table("payments")\
        .select("id, registration_id, status, amount_cents, registrations(user_id)")\
        .eq("razorpay_order_id", order_id)\
        .limit(1)\
        .execute()
    return res.data[0] if res.data else None


@router.post("/verify", response_model=VerifyPaymentResponse,
             dependencies=[Depends(rate_limit("verify_payment", 30, 60))])
@router.post("/verify-payment", response_model=VerifyPaymentResponse, include_in_schema=False)
def verify_payment(
    payload: VerifyPaymentRequest,
    caller: Caller = Depends(current_user)
):
    """
    Verifies the Razorpay Checkout signature and confirms the registration the order was
    created for. The registration is always taken from our own payments record for the
    order, never from the request, and must belong to the caller.
    """
    order_id = payload.effective_order_id
    payment_id = payload.effective_payment_id
    signature = payload.effective_signature

    if not order_id or not payment_id or not signature:
        raise HTTPException(
            status_code=400,
            detail="Missing required fields: order_id, payment_id, and signature are required."
        )

    if not razorpay_service.verify_payment_signature(
        razorpay_order_id=order_id,
        razorpay_payment_id=payment_id,
        razorpay_signature=signature
    ):
        logger.warning(f"Signature verification failed for order {order_id}")
        raise HTTPException(status_code=400, detail="Invalid payment signature verification. Signature mismatch.")

    supabase = get_supabase_admin()
    try:
        payment = _load_payment_for_order(supabase, order_id)
    except Exception as e:
        logger.error(f"Payment lookup failed for order {order_id}: {e}")
        raise HTTPException(status_code=500, detail="Payment verification failed. Please contact support.")

    reg = (payment or {}).get("registrations") or {}
    if not payment or str(reg.get("user_id")) != caller.id:
        raise HTTPException(status_code=404, detail="Order not found")
    reg_id = str(payment["registration_id"])
    if payload.registration_id and payload.registration_id != reg_id:
        raise HTTPException(status_code=400, detail="This payment does not belong to that registration.")

    try:
        if payment.get("status") != "succeeded":
            supabase.table("payments").update({
                "status": "succeeded",
                "razorpay_payment_id": payment_id,
                "razorpay_signature": signature,
                "paid_at": _now_iso(),
            }).eq("id", payment["id"]).execute()
        supabase.table("registrations").update({"status": "confirmed"}).eq("id", reg_id).execute()
    except Exception as e:
        logger.error(f"Payment confirmation write failed for order {order_id}: {e}")
        raise HTTPException(status_code=500, detail="Payment verification failed. Please contact support.")

    logger.info(f"Payment verified for order {order_id} (payment {payment_id}), registration {reg_id}")
    return VerifyPaymentResponse(
        status="success",
        message="Payment verified successfully",
        registration_id=reg_id,
        order_id=order_id,
        payment_id=payment_id
    )


@router.post("/webhook", status_code=status.HTTP_200_OK)
async def razorpay_webhook(
    request: Request,
    x_razorpay_signature: Optional[str] = Header(None, alias="x-razorpay-signature")
):
    """
    Handles Razorpay webhooks (e.g. order.paid, payment.captured).
    Idempotently confirms payment and registration in Supabase.
    """
    payload = await request.body()

    if not x_razorpay_signature:
        logger.error("Razorpay webhook rejected: missing signature header")
        raise HTTPException(status_code=400, detail="Missing webhook signature")
    if not razorpay_service.verify_webhook_signature(payload, x_razorpay_signature):
        logger.error("Razorpay webhook signature verification failed")
        raise HTTPException(status_code=400, detail="Invalid webhook signature")

    try:
        event_data = json.loads(payload.decode('utf-8'))
        event_type = event_data.get("event")
        logger.info(f"Received Razorpay webhook event: {event_type}")

        if event_type in ["order.paid", "payment.captured"]:
            entity = event_data.get("payload", {}).get("payment", {}).get("entity", {}) or \
                     event_data.get("payload", {}).get("order", {}).get("entity", {})

            order_id = entity.get("order_id") or entity.get("id")
            payment_id = entity.get("id") if entity.get("order_id") else None
            paid_amount = entity.get("amount")

            if order_id:
                supabase = get_supabase_admin()
                pay_res = supabase.table("payments").select("*").eq("razorpay_order_id", order_id).execute()
                if pay_res.data:
                    pay_record = pay_res.data[0]
                    if paid_amount is not None and int(paid_amount) != int(pay_record.get("amount_cents") or 0):
                        logger.error(f"Webhook amount {paid_amount} does not match order {order_id}; not confirming")
                        return {"status": "ignored", "event": event_type}
                    reg_id = pay_record.get("registration_id")

                    supabase.table("payments").update({
                        "status": "succeeded",
                        "razorpay_payment_id": payment_id or pay_record.get("razorpay_payment_id"),
                        "paid_at": _now_iso()
                    }).eq("id", pay_record["id"]).execute()

                    if reg_id:
                        supabase.table("registrations").update({"status": "confirmed"}).eq("id", reg_id).execute()

                    logger.info(f"Webhook confirmed registration {reg_id} for order {order_id}")
        return {"status": "success", "event": event_type}
    except Exception as e:
        logger.error(f"Error processing webhook: {e}")
        return {"status": "error"}


@router.get("/receipt/{registration_id}", response_model=PaymentReceiptResponse)
def get_payment_receipt(registration_id: str, caller: Caller = Depends(current_user)):
    """Fetches payment receipt details for one of the caller's own registrations."""
    supabase = get_supabase_admin()
    try:
        res = supabase.table("payments")\
            .select("*, registrations(event_id, user_id, events(title, cost_cents, currency))")\
            .eq("registration_id", registration_id)\
            .execute()
    except Exception as e:
        logger.error(f"Receipt lookup failed for {registration_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch receipt")

    if not res.data:
        raise HTTPException(status_code=404, detail="Receipt not found")

    pay = res.data[0]
    reg = pay.get("registrations") or {}
    if str(reg.get("user_id")) != caller.id:
        # Same response as a missing receipt, so registration ids can't be probed.
        raise HTTPException(status_code=404, detail="Receipt not found")
    event = reg.get("events") or {}

    amount = pay.get("amount_cents", 0)
    currency = pay.get("currency", "INR")
    return PaymentReceiptResponse(
        payment_id=pay["id"],
        registration_id=registration_id,
        event_id=reg.get("event_id", ""),
        event_title=event.get("title", "Football Match"),
        amount_cents=amount,
        amount_formatted=f"{currency.upper()} {amount / 100:.2f}",
        currency=currency,
        status=pay.get("status", PaymentStatus.PENDING),
        receipt_url=pay.get("receipt_url"),
        transaction_id=pay.get("razorpay_payment_id") or pay.get("razorpay_order_id"),
        paid_at=pay.get("paid_at")
    )
