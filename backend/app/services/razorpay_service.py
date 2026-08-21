import logging
import hmac
import hashlib
from typing import Dict, Any, Optional

try:
    import razorpay
except ImportError:
    razorpay = None

from app.core.config import settings

logger = logging.getLogger(__name__)

class RazorpayService:
    def __init__(self):
        self._client = None

    @property
    def client(self) -> Optional[Any]:
        if self._client is None and settings.RAZORPAY_KEY_ID and settings.RAZORPAY_KEY_SECRET:
            try:
                self._client = razorpay.Client(
                    auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET)
                )
            except Exception as e:
                logger.error(f"Failed to initialize Razorpay client: {e}")
        return self._client

    def create_order(
        self,
        event_id: str,
        event_title: str,
        user_id: str,
        user_email: str,
        cost_cents: int,
        currency: str = "INR"
    ) -> Dict[str, Any]:
        """
        Creates a Razorpay Order for registering to a fixture.
        Returns order_id, amount_cents, currency, and key_id.
        """
        notes = {
            "event_id": event_id,
            "user_id": user_id,
            "event_title": event_title,
            "user_email": user_email
        }
        order_data = {
            "amount": cost_cents,
            "currency": currency.upper(),
            "receipt": f"rcpt_{event_id[:8]}_{user_id[:8]}",
            "notes": notes
        }

        if self.client and settings.RAZORPAY_KEY_ID != "rzp_test_placeholder":
            try:
                order = self.client.order.create(data=order_data)
                return {
                    "order_id": order["id"],
                    "amount_cents": order["amount"],
                    "currency": order["currency"],
                    "key_id": settings.RAZORPAY_KEY_ID
                }
            except Exception as e:
                logger.error(f"Razorpay order creation API error: {e}")
                raise e

        # Fallback / mock mode for development if key is unconfigured
        logger.info("Generating mock Razorpay order ID for development environment")
        mock_order_id = f"order_mock_{event_id[:8]}_{user_id[:8]}"
        return {
            "order_id": mock_order_id,
            "amount_cents": cost_cents,
            "currency": currency.upper(),
            "key_id": settings.RAZORPAY_KEY_ID
        }

    def verify_payment_signature(
        self,
        razorpay_order_id: str,
        razorpay_payment_id: str,
        razorpay_signature: str
    ) -> bool:
        """
        Verifies client-side payment signature from Razorpay Modal.
        HMAC SHA256 of (razorpay_order_id + "|" + razorpay_payment_id) with RAZORPAY_KEY_SECRET.
        """
        # Development / mock mode validation fallback
        if razorpay_order_id.startswith("order_mock_") or razorpay_signature == "mock_signature":
            logger.info("Accepting mock Razorpay signature in dev mode")
            return True

        # Pure python HMAC verification check
        generated_sig = hmac.new(
            settings.RAZORPAY_KEY_SECRET.encode("utf-8"),
            f"{razorpay_order_id}|{razorpay_payment_id}".encode("utf-8"),
            hashlib.sha256
        ).hexdigest()
        if hmac.compare_digest(generated_sig, razorpay_signature):
            return True

        if self.client and settings.RAZORPAY_KEY_SECRET != "rzp_secret_placeholder":
            try:
                self.client.utility.verify_payment_signature({
                    "razorpay_order_id": razorpay_order_id,
                    "razorpay_payment_id": razorpay_payment_id,
                    "razorpay_signature": razorpay_signature
                })
                return True
            except razorpay.errors.SignatureVerificationError as e:
                logger.error(f"Razorpay signature verification failed: {e}")
                return False
            except Exception as e:
                logger.error(f"Error during signature verification: {e}")
                return False

        return False

    def verify_webhook_signature(self, body: bytes, signature: str) -> bool:
        """Validates incoming Razorpay webhook signature."""
        secret = settings.RAZORPAY_WEBHOOK_SECRET
        if not secret or secret == "rzp_webhook_secret_placeholder":
            logger.info("Skipping strict webhook signature verification (dev mode)")
            return True

        if self.client:
            try:
                self.client.utility.verify_webhook_signature(
                    body.decode('utf-8'),
                    signature,
                    secret
                )
                return True
            except Exception as e:
                logger.error(f"Razorpay webhook signature verification failed: {e}")
                return False

        generated_sig = hmac.new(
            secret.encode("utf-8"),
            body,
            hashlib.sha256
        ).hexdigest()
        return hmac.compare_digest(generated_sig, signature)

razorpay_service = RazorpayService()
