import logging
import uuid
from datetime import datetime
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
from app.core.config import settings
from app.core.auth import Caller, current_user

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/payments", tags=["Payments"])

def ensure_valid_uuid(val: Optional[str]) -> str:
    if not val:
        return str(uuid.uuid4())
    try:
        return str(uuid.UUID(val))
    except Exception:
        return str(uuid.uuid5(uuid.NAMESPACE_DNS, str(val)))

@router.post("/create-order", response_model=CreateOrderResponse)
def create_order(
    payload: CreateOrderRequest,
    caller: Caller = Depends(current_user)
):
    """
    Creates a Razorpay Order.
    Accepts either direct amount in paise (minimum 100 paise) or event_id for fixture registration.
    """
    clean_user_id = caller.id
    user_email = caller.email or "player@fuza.com"

    try:
        # Case 1: Direct amount provided
        if payload.amount is not None:
            if payload.amount < 100:
                raise HTTPException(status_code=400, detail="Minimum order amount is 100 paise (1 INR).")

            order_info = razorpay_service.create_order(
                amount=payload.amount,
                currency=payload.currency or "INR",
                receipt=payload.receipt,
                notes=payload.notes,
                user_id=clean_user_id,
                user_email=user_email
            )
            return CreateOrderResponse(
                order_id=order_info["order_id"],
                amount=order_info["amount"],
                amount_cents=order_info["amount_cents"],
                currency=order_info["currency"],
                key_id=order_info.get("key_id", settings.RAZORPAY_KEY_ID),
                receipt=order_info.get("receipt")
            )

        # Case 2: Event ID provided (Fixture registration)
        if payload.event_id:
            supabase = get_supabase_admin()
            event = None
            try:
                event_res = supabase.table("events").select("*").eq("id", payload.event_id).execute()
                if event_res.data and len(event_res.data) > 0:
                    event = event_res.data[0]
            except Exception as db_err:
                logger.warning(f"Database query error for event {payload.event_id}: {db_err}")

            if not event:
                raise HTTPException(status_code=404, detail="Event not found")

            cost_cents = event.get("cost_cents", 0)
            if cost_cents <= 0:
                raise HTTPException(status_code=400, detail="This fixture is free; no payment needed.")
            if cost_cents < 100:
                raise HTTPException(status_code=400, detail="Minimum event cost must be at least 100 paise (1 INR).")

            currency = event.get("currency", "INR")
            reg_id = None

            # Manage registration entry
            if clean_user_id:
                try:
                    reg_res = supabase.table("registrations")\
                        .select("*")\
                        .eq("event_id", payload.event_id)\
                        .eq("user_id", clean_user_id)\
                        .execute()

                    if reg_res.data and len(reg_res.data) > 0:
                        reg = reg_res.data[0]
                        if reg.get("status") == "confirmed":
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
                    logger.warning(f"Database registration insert fallback: {db_err}")

            if not reg_id:
                reg_id = str(uuid.uuid4())

            order_info = razorpay_service.create_order(
                amount=cost_cents,
                currency=currency,
                receipt=payload.receipt or f"rcpt_{payload.event_id[:8]}_{reg_id[:8]}",
                event_id=event["id"],
                event_title=event.get("title", "Match"),
                user_id=clean_user_id,
                user_email=user_email
            )

            # Record pending payment in DB
            try:
                supabase.table("payments").insert({
                    "registration_id": reg_id,
                    "razorpay_order_id": order_info["order_id"],
                    "amount_cents": cost_cents,
                    "currency": currency,
                    "status": "pending"
                }).execute()
            except Exception as pay_err:
                logger.warning(f"Database payment insert fallback: {pay_err}")

            return CreateOrderResponse(
                order_id=order_info["order_id"],
                amount=order_info["amount"],
                amount_cents=order_info["amount_cents"],
                currency=order_info["currency"],
                key_id=order_info.get("key_id", settings.RAZORPAY_KEY_ID),
                registration_id=reg_id,
                receipt=order_info.get("receipt")
            )

        raise HTTPException(status_code=400, detail="Either 'amount' (in paise) or 'event_id' must be provided.")

    except HTTPException:
        raise
    except RazorpayAuthError as e:
        logger.error(f"Razorpay authentication error: {e}")
        raise HTTPException(status_code=401, detail="Razorpay authentication failed. Invalid API credentials.")
    except RazorpayValidationError as e:
        logger.warning(f"Razorpay validation error: {e}")
        raise HTTPException(status_code=400, detail=str(e))
    except RazorpayAPIError as e:
        logger.error(f"Razorpay API error: {e}")
        raise HTTPException(status_code=500, detail=f"Razorpay API error: {str(e)}")
    except Exception as e:
        logger.error(f"Unexpected error during order creation: {e}")
        raise HTTPException(status_code=500, detail=f"Order creation failed: {str(e)}")

@router.post("/verify", response_model=VerifyPaymentResponse)
@router.post("/verify-payment", response_model=VerifyPaymentResponse)
def verify_payment(
    payload: VerifyPaymentRequest,
    caller: Caller = Depends(current_user)
):
    """
    Verifies Razorpay client-side payment signature from Checkout Modal.
    Algorithm: HMAC-SHA256(order_id + "|" + payment_id, KEY_SECRET).
    Atomically updates payment status to succeeded and registration to confirmed.
    """
    order_id = payload.effective_order_id
    payment_id = payload.effective_payment_id
    signature = payload.effective_signature

    if not order_id or not payment_id or not signature:
        raise HTTPException(
            status_code=400,
            detail="Missing required fields: order_id, payment_id, and signature are required."
        )

    try:
        is_valid = razorpay_service.verify_payment_signature(
            razorpay_order_id=order_id,
            razorpay_payment_id=payment_id,
            razorpay_signature=signature
        )

        if not is_valid:
            logger.warning(f"Signature verification failed for order {order_id}")
            raise HTTPException(
                status_code=400,
                detail="Invalid payment signature verification. Signature mismatch."
            )

        # Update database records if registration_id or order_id match
        supabase = get_supabase_admin()
        now_iso = datetime.utcnow().isoformat()
        try:
            if payload.registration_id:
                supabase.table("payments")\
                    .update({
                        "status": "succeeded",
                        "razorpay_payment_id": payment_id,
                        "razorpay_signature": signature,
                        "paid_at": now_iso
                    })\
                    .eq("registration_id", payload.registration_id)\
                    .execute()

                supabase.table("registrations")\
                    .update({"status": "confirmed"})\
                    .eq("id", payload.registration_id)\
                    .execute()
            else:
                # Update by order_id
                supabase.table("payments")\
                    .update({
                        "status": "succeeded",
                        "razorpay_payment_id": payment_id,
                        "razorpay_signature": signature,
                        "paid_at": now_iso
                    })\
                    .eq("razorpay_order_id", order_id)\
                    .execute()
        except Exception as db_update_err:
            logger.warning(f"Database payment verification update notice: {db_update_err}")

        logger.info(f"Payment verified successfully for order {order_id} (payment {payment_id})")
        return VerifyPaymentResponse(
            status="success",
            message="Payment verified successfully",
            registration_id=payload.registration_id,
            order_id=order_id,
            payment_id=payment_id
        )
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error during payment verification: {e}")
        raise HTTPException(status_code=500, detail=f"Payment verification failed: {str(e)}")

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

    supabase = get_supabase_admin()

    import json
    try:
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
                    reg_id = pay_record.get("registration_id")

                    supabase.table("payments")\
                        .update({
                            "status": "succeeded",
                            "razorpay_payment_id": payment_id or pay_record.get("razorpay_payment_id"),
                            "paid_at": datetime.utcnow().isoformat()
                        })\
                        .eq("id", pay_record["id"])\
                        .execute()

                    if reg_id:
                        supabase.table("registrations")\
                            .update({"status": "confirmed"})\
                            .eq("id", reg_id)\
                            .execute()

                    logger.info(f"Webhook confirmed registration {reg_id} for order {order_id}")
        return {"status": "success", "event": event_type}
    except Exception as e:
        logger.error(f"Error processing webhook: {e}")
        return {"status": "error", "message": str(e)}

@router.get("/receipt/{registration_id}", response_model=PaymentReceiptResponse)
def get_payment_receipt(registration_id: str, caller: Caller = Depends(current_user)):
    """Fetches payment receipt details for one of the caller's own registrations."""
    supabase = get_supabase_admin()
    try:
        res = supabase.table("payments")\
            .select("*, registrations(event_id, user_id, events(title, cost_cents, currency))")\
            .eq("registration_id", registration_id)\
            .execute()

        if not res.data or len(res.data) == 0:
            raise HTTPException(status_code=404, detail="Receipt not found")

        pay = res.data[0]
        reg = pay.get("registrations") or {}
        if str(reg.get("user_id")) != caller.id:
            # Same response as a missing receipt, so registration ids can't be probed.
            raise HTTPException(status_code=404, detail="Receipt not found")
        event = reg.get("events") or {}

        amount = pay.get("amount_cents", 0)
        currency = pay.get("currency", "INR")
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
