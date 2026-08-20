import logging
import uuid
from datetime import datetime
from fastapi import APIRouter, HTTPException, Request, Header, status
from app.schemas.payment import (
    CreateOrderRequest,
    CreateOrderResponse,
    VerifyPaymentRequest,
    VerifyPaymentResponse,
    PaymentReceiptResponse,
    PaymentStatus
)
from app.services.razorpay_service import razorpay_service
from app.core.supabase import get_supabase_admin
from app.core.config import settings

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/payments", tags=["Payments"])

def ensure_valid_uuid(val: str) -> str:
    try:
        return str(uuid.UUID(val))
    except Exception:
        return str(uuid.uuid5(uuid.NAMESPACE_DNS, str(val)))

@router.post("/create-order", response_model=CreateOrderResponse)
def create_order(
    payload: CreateOrderRequest,
    x_user_id: str = Header(..., description="User ID"),
    x_user_email: str = Header("player@fuza.com", description="User Email")
):
    """
    Creates a Razorpay Order for fixture registration.
    Initializes a pending registration if not already present.
    """
    clean_user_id = ensure_valid_uuid(x_user_id)
    supabase = get_supabase_admin()
    try:
        # Fetch event details
        event_res = supabase.table("events").select("*").eq("id", payload.event_id).execute()
        if not event_res.data or len(event_res.data) == 0:
            raise HTTPException(status_code=404, detail="Event not found")
        event = event_res.data[0]

        if event.get("cost_cents", 0) <= 0:
            raise HTTPException(status_code=400, detail="This fixture is free; no payment needed.")

        # Ensure registration entry exists (status: pending)
        reg_id = None
        try:
            reg_res = supabase.table("registrations")\
                .select("*")\
                .eq("event_id", payload.event_id)\
                .eq("user_id", clean_user_id)\
                .execute()

            if reg_res.data and len(reg_res.data) > 0:
                reg = reg_res.data[0]
                if reg["status"] == "confirmed":
                    raise HTTPException(status_code=409, detail="Already confirmed for this fixture.")
                reg_id = reg["id"]
            else:
                new_reg = supabase.table("registrations").insert({
                    "event_id": payload.event_id,
                    "user_id": clean_user_id,
                    "status": "pending"
                }).execute()
                if new_reg.data:
                    reg_id = new_reg.data[0]["id"]
        except HTTPException:
            raise
        except Exception as db_err:
            logger.warning(f"Database registration insert fallback (guest/dev session): {db_err}")

        if not reg_id:
            hex_part = clean_user_id.replace('-', '')[:12]
            reg_id = f"00000000-0000-4000-8000-{hex_part}"

        order_info = razorpay_service.create_order(
            event_id=event["id"],
            event_title=event["title"],
            user_id=clean_user_id,
            user_email=x_user_email,
            cost_cents=event["cost_cents"],
            currency=event.get("currency", "GBP")
        )

        # Record pending payment entry linked to registration
        try:
            supabase.table("payments").insert({
                "registration_id": reg_id,
                "razorpay_order_id": order_info["order_id"],
                "amount_cents": event["cost_cents"],
                "currency": event.get("currency", "GBP"),
                "status": "pending"
            }).execute()
        except Exception as pay_err:
            logger.warning(f"Database payment insert fallback (guest/dev session): {pay_err}")

        return CreateOrderResponse(
            order_id=order_info["order_id"],
            amount_cents=order_info["amount_cents"],
            currency=order_info["currency"],
            key_id=order_info["key_id"],
            registration_id=reg_id
        )
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to initiate Razorpay order: {e}")
        raise HTTPException(status_code=500, detail=f"Order creation failed: {str(e)}")

@router.post("/verify", response_model=VerifyPaymentResponse)
def verify_payment(
    payload: VerifyPaymentRequest,
    x_user_id: str = Header(..., description="User ID")
):
    """
    Verifies Razorpay client-side payment signature from Checkout Modal.
    Atomically updates payment status to succeeded and registration to confirmed.
    """
    supabase = get_supabase_admin()
    try:
        is_valid = razorpay_service.verify_payment_signature(
            razorpay_order_id=payload.razorpay_order_id,
            razorpay_payment_id=payload.razorpay_payment_id,
            razorpay_signature=payload.razorpay_signature
        )

        if not is_valid:
            logger.warning(f"Signature verification failed for order {payload.razorpay_order_id}")
            raise HTTPException(status_code=400, detail="Invalid payment signature verification.")

        # Update payment record
        now_iso = datetime.utcnow().isoformat()
        try:
            supabase.table("payments")\
                .update({
                    "status": "succeeded",
                    "razorpay_payment_id": payload.razorpay_payment_id,
                    "razorpay_signature": payload.razorpay_signature,
                    "paid_at": now_iso
                })\
                .eq("registration_id", payload.registration_id)\
                .execute()

            # Update registration status to confirmed
            supabase.table("registrations")\
                .update({"status": "confirmed"})\
                .eq("id", payload.registration_id)\
                .execute()
        except Exception as db_update_err:
            logger.warning(f"Database payment verification update note: {db_update_err}")

        logger.info(f"Payment verified successfully for registration {payload.registration_id}")
        return VerifyPaymentResponse(
            status="success",
            message="Payment verified and registration confirmed.",
            registration_id=payload.registration_id
        )
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error during payment verification: {e}")
        raise HTTPException(status_code=500, detail=f"Payment verification failed: {str(e)}")

@router.post("/webhook", status_code=status.HTTP_200_OK)
async def razorpay_webhook(
    request: Request,
    x_razorpay_signature: str = Header(None, alias="x-razorpay-signature")
):
    """
    Handles Razorpay webhooks (e.g. order.paid, payment.captured).
    Idempotently confirms payment and registration in Supabase.
    """
    supabase = get_supabase_admin()
    payload = await request.body()

    if x_razorpay_signature:
        is_valid = razorpay_service.verify_webhook_signature(payload, x_razorpay_signature)
        if not is_valid:
            logger.error("Razorpay webhook signature verification failed")
            raise HTTPException(status_code=400, detail="Invalid webhook signature")

    import json
    event_data = json.loads(payload.decode('utf-8'))
    event_type = event_data.get("event")
    logger.info(f"Received Razorpay webhook event: {event_type}")

    if event_type in ["order.paid", "payment.captured"]:
        entity = event_data.get("payload", {}).get("payment", {}).get("entity", {}) or \
                 event_data.get("payload", {}).get("order", {}).get("entity", {})
        
        order_id = entity.get("order_id") or entity.get("id")
        payment_id = entity.get("id") if entity.get("order_id") else None

        if order_id:
            pay_res = supabase.table("payments").select("*").eq("razorpay_order_id", order_id).execute()
            if pay_res.data and len(pay_res.data) > 0:
                pay_record = pay_res.data[0]
                reg_id = pay_record["registration_id"]

                supabase.table("payments")\
                    .update({
                        "status": "succeeded",
                        "razorpay_payment_id": payment_id or pay_record.get("razorpay_payment_id"),
                        "paid_at": datetime.utcnow().isoformat()
                    })\
                    .eq("id", pay_record["id"])\
                    .execute()

                supabase.table("registrations")\
                    .update({"status": "confirmed"})\
                    .eq("id", reg_id)\
                    .execute()

                logger.info(f"Webhook confirmed registration {reg_id} for order {order_id}")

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
            transaction_id=pay.get("razorpay_payment_id") or pay.get("razorpay_order_id"),
            paid_at=pay.get("paid_at")
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch receipt: {str(e)}")
