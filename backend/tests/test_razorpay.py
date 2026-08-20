import hmac
import hashlib
from app.services.razorpay_service import razorpay_service

def test_razorpay_service_order_creation():
    order = razorpay_service.create_order(
        event_id="evt_test123",
        event_title="Friday Night Football",
        user_id="usr_player1",
        user_email="player@test.com",
        cost_cents=50000,
        currency="INR"
    )
    assert "order_id" in order
    assert order["amount_cents"] == 50000
    assert order["currency"] == "INR"
    assert "key_id" in order

def test_razorpay_signature_verification_fallback():
    order_id = "order_mock_12345"
    payment_id = "pay_mock_67890"
    signature = "mock_signature"

    is_valid = razorpay_service.verify_payment_signature(
        razorpay_order_id=order_id,
        razorpay_payment_id=payment_id,
        razorpay_signature=signature
    )
    assert is_valid is True

from app.core.config import settings

def test_razorpay_hmac_calculation():
    order_id = "order_9999"
    payment_id = "pay_8888"
    secret = settings.RAZORPAY_KEY_SECRET

    sig = hmac.new(
        secret.encode("utf-8"),
        f"{order_id}|{payment_id}".encode("utf-8"),
        hashlib.sha256
    ).hexdigest()

    is_valid = razorpay_service.verify_payment_signature(
        razorpay_order_id=order_id,
        razorpay_payment_id=payment_id,
        razorpay_signature=sig
    )
    assert is_valid is True
