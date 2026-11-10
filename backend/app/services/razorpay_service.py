import logging
import hmac
import hashlib
from typing import Dict, Any, Optional
import uuid

try:
    import razorpay
    import razorpay.errors
except ImportError:
    razorpay = None

from app.core.config import settings

logger = logging.getLogger(__name__)

class RazorpayAuthError(Exception):
    """Raised when Razorpay credentials fail authentication."""
    pass

class RazorpayAPIError(Exception):
    """Raised when Razorpay API returns a server or gateway error."""
    pass

class RazorpayValidationError(Exception):
    """Raised when order parameters are invalid."""
    pass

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
        amount: int,
        currency: str = "INR",
        receipt: Optional[str] = None,
        notes: Optional[Dict[str, Any]] = None,
        event_id: Optional[str] = None,
        event_title: Optional[str] = None,
        user_id: Optional[str] = None,
        user_email: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Creates a Razorpay Order.
        - amount: Amount in paise (minimum 100 paise = 1 INR).
        - currency: Default INR.
        - receipt: Unique receipt identifier.
        - notes: Optional metadata key-value dict.
        Returns: Dict with order_id, amount, amount_cents, currency, key_id, receipt.
        """
        # Validate minimum amount
        if amount is None or int(amount) < 100:
            raise RazorpayValidationError("Order amount must be at least 100 paise (1 INR).")

        order_notes = notes or {}
        if event_id:
            order_notes["event_id"] = str(event_id)
        if event_title:
            order_notes["event_title"] = str(event_title)
        if user_id:
            order_notes["user_id"] = str(user_id)
        if user_email:
            order_notes["user_email"] = str(user_email)

        clean_receipt = receipt or f"rcpt_{uuid.uuid4().hex[:12]}"

        order_data = {
            "amount": int(amount),
            "currency": currency.upper(),
            "receipt": clean_receipt,
            "notes": order_notes
        }

        # Check if real Razorpay credentials are present
        is_live_key = (
            settings.RAZORPAY_KEY_ID
            and settings.RAZORPAY_KEY_ID != "rzp_test_placeholder"
            and settings.RAZORPAY_KEY_SECRET
            and settings.RAZORPAY_KEY_SECRET != "rzp_secret_placeholder"
        )

        if self.client and is_live_key:
            try:
                order = self.client.order.create(data=order_data)
                logger.info(f"Razorpay order created successfully: {order.get('id')}")
                return {
                    "order_id": order["id"],
                    "amount": order["amount"],
                    "amount_cents": order["amount"],
                    "currency": order["currency"],
                    "key_id": settings.RAZORPAY_KEY_ID,
                    "receipt": order.get("receipt", clean_receipt)
                }
            except Exception as e:
                err_str = str(e)
                logger.error(f"Razorpay order creation API error: {err_str}")
                if "auth" in err_str.lower() or "unauthorized" in err_str.lower() or "authentication failed" in err_str.lower():
                    raise RazorpayAuthError(f"Razorpay Authentication Failed: {err_str}")
                if isinstance(e, getattr(razorpay.errors, "BadRequestError", tuple())):
                    if "authentication failed" in err_str.lower():
                        raise RazorpayAuthError(f"Razorpay Authentication Failed: {err_str}")
                    raise RazorpayValidationError(f"Invalid order request: {err_str}")
                raise RazorpayAPIError(f"Razorpay API Error: {err_str}")

        # Mock orders exist only for local development. Anywhere else an unconfigured key is
        # an outage, not something to paper over with orders that can never be paid.
        if settings.APP_ENV != "development":
            raise RazorpayAuthError("Razorpay credentials are not configured")
        logger.info("Generating mock Razorpay order ID for development environment")
        mock_id = f"order_mock_{uuid.uuid4().hex[:14]}"
        return {
            "order_id": mock_id,
            "amount": int(amount),
            "amount_cents": int(amount),
            "currency": currency.upper(),
            "key_id": settings.RAZORPAY_KEY_ID,
            "receipt": clean_receipt
        }

    def verify_payment_signature(
        self,
        razorpay_order_id: str,
        razorpay_payment_id: str,
        razorpay_signature: str
    ) -> bool:
        """
        Verifies client-side payment signature from Razorpay Modal.
        Algorithm: HMAC-SHA256(order_id + "|" + payment_id, KEY_SECRET)
        Returns True if signatures match, False otherwise.
        """
        if not razorpay_order_id or not razorpay_payment_id or not razorpay_signature:
            logger.warning("Payment signature verification failed: Missing required verification parameters.")
            return False

        # Development / mock mode validation fallback
        if (
            (razorpay_order_id.startswith("order_mock_") or razorpay_signature == "mock_signature")
            and settings.APP_ENV == "development"
        ):
            logger.info("Accepting mock Razorpay signature in development mode")
            return True

        # HMAC-SHA256 calculation
        try:
            generated_sig = hmac.new(
                settings.RAZORPAY_KEY_SECRET.encode("utf-8"),
                f"{razorpay_order_id}|{razorpay_payment_id}".encode("utf-8"),
                hashlib.sha256
            ).hexdigest()

            if hmac.compare_digest(generated_sig, razorpay_signature):
                logger.info(f"Signature verified successfully for order {razorpay_order_id}")
                return True
        except Exception as e:
            logger.error(f"Error computing HMAC-SHA256 signature: {e}")

        # Check via Razorpay SDK utility as secondary verification
        if self.client and settings.RAZORPAY_KEY_SECRET != "rzp_secret_placeholder":
            try:
                self.client.utility.verify_payment_signature({
                    "razorpay_order_id": razorpay_order_id,
                    "razorpay_payment_id": razorpay_payment_id,
                    "razorpay_signature": razorpay_signature
                })
                return True
            except Exception as e:
                logger.warning(f"Razorpay SDK signature verification failed: {e}")

        return False

    def verify_webhook_signature(self, body: bytes, signature: str) -> bool:
        """Validates incoming Razorpay webhook signature."""
        secret = settings.RAZORPAY_WEBHOOK_SECRET
        if not secret or secret == "rzp_webhook_secret_placeholder":
            if settings.APP_ENV == "development":
                logger.info("Skipping strict webhook signature verification (dev mode)")
                return True
            logger.error("RAZORPAY_WEBHOOK_SECRET is not configured; rejecting webhook")
            return False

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
