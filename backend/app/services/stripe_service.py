import stripe
import logging
from typing import Dict, Any, Optional
from app.core.config import settings

logger = logging.getLogger(__name__)

if settings.STRIPE_SECRET_KEY:
    stripe.api_key = settings.STRIPE_SECRET_KEY

class StripeService:
    @staticmethod
    def create_checkout_session(
        event_id: str,
        event_title: str,
        user_id: str,
        user_email: str,
        cost_cents: int,
        currency: str = "GBP"
    ) -> Dict[str, str]:
        """
        Creates a Stripe Checkout Session for registering to a fixture.
        Returns the checkout URL and session ID.
        """
        success_url = settings.STRIPE_SUCCESS_URL.format(event_id=event_id)
        cancel_url = settings.STRIPE_CANCEL_URL.format(event_id=event_id)

        try:
            session = stripe.checkout.Session.create(
                payment_method_types=["card"],
                customer_email=user_email,
                line_items=[
                    {
                        "price_data": {
                            "currency": currency.lower(),
                            "unit_amount": cost_cents,
                            "product_data": {
                                "name": f"⚽ Match Registration: {event_title}",
                                "description": f"Registration fee for event ID: {event_id}",
                            },
                        },
                        "quantity": 1,
                    }
                ],
                mode="payment",
                success_url=success_url,
                cancel_url=cancel_url,
                client_reference_id=f"{user_id}:{event_id}",
                metadata={
                    "event_id": event_id,
                    "user_id": user_id,
                    "event_title": event_title,
                }
            )
            return {
                "checkout_url": session.url,
                "session_id": session.id
            }
        except Exception as e:
            logger.error(f"Error creating Stripe checkout session: {e}")
            raise e

    @staticmethod
    def construct_event_from_webhook(payload: bytes, sig_header: str) -> stripe.Event:
        """Validates and constructs a Stripe webhook event."""
        return stripe.Webhook.construct_event(
            payload, sig_header, settings.STRIPE_WEBHOOK_SECRET
        )

stripe_service = StripeService()
