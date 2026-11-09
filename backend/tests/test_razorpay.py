import hmac
import hashlib
import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.core.config import settings
from app.services.razorpay_service import razorpay_service, RazorpayValidationError

client = TestClient(app)

def test_razorpay_service_order_creation():
    """Test Razorpay service order creation with valid amount. Okeee"""
    order = razorpay_service.create_order(
        amount=50000,
        currency="INR",
        event_id="evt_test123",
        event_title="Friday Night Football",
        user_id="usr_player1",
        user_email="player@test.com"
    )
    assert "order_id" in order
    assert order["amount"] == 50000
    assert order["amount_cents"] == 50000
    assert order["currency"] == "INR"
    assert "key_id" in order

def test_razorpay_service_minimum_amount_validation():
    """Test Razorpay service validates minimum amount >= 100 paise."""
    with pytest.raises(RazorpayValidationError):
        razorpay_service.create_order(amount=50)

def test_razorpay_hmac_signature_verification_success():
    """Test HMAC-SHA256 signature calculation and verification."""
    order_id = "order_test_9999"
    payment_id = "pay_test_8888"
    secret = settings.RAZORPAY_KEY_SECRET

    generated_sig = hmac.new(
        secret.encode("utf-8"),
        f"{order_id}|{payment_id}".encode("utf-8"),
        hashlib.sha256
    ).hexdigest()

    is_valid = razorpay_service.verify_payment_signature(
        razorpay_order_id=order_id,
        razorpay_payment_id=payment_id,
        razorpay_signature=generated_sig
    )
    assert is_valid is True

def test_razorpay_hmac_signature_verification_failure():
    """Test signature verification fails on tampered/invalid signature."""
    order_id = "order_test_9999"
    payment_id = "pay_test_8888"
    tampered_sig = "invalid_tampered_signature_123456789"

    is_valid = razorpay_service.verify_payment_signature(
        razorpay_order_id=order_id,
        razorpay_payment_id=payment_id,
        razorpay_signature=tampered_sig
    )
    assert is_valid is False

def test_api_create_order_endpoint_direct_amount(act_as):
    """Test standard POST /api/create-order endpoint with direct amount."""
    act_as()
    response = client.post(
        "/api/create-order",
        json={"amount": 75000, "currency": "INR", "receipt": "rcpt_test_001"}
    )
    assert response.status_code == 200
    data = response.json()
    assert "order_id" in data
    assert data["amount"] == 75000
    assert data["currency"] == "INR"
    assert data["key_id"] == settings.RAZORPAY_KEY_ID

def test_api_create_order_endpoint_invalid_amount(act_as):
    """Test POST /api/create-order returns 400 for amount < 100 paise."""
    act_as()
    response = client.post(
        "/api/create-order",
        json={"amount": 50, "currency": "INR"}
    )
    assert response.status_code == 400

def test_api_verify_payment_endpoint_success(act_as, monkeypatch):
    """Test standard POST /api/verify-payment endpoint with valid HMAC signature."""
    act_as()
    from unittest.mock import MagicMock
    monkeypatch.setattr("app.api.v1.payments.get_supabase_admin", lambda: MagicMock())
    order_id = "order_api_test_123"
    payment_id = "pay_api_test_456"
    secret = settings.RAZORPAY_KEY_SECRET

    sig = hmac.new(
        secret.encode("utf-8"),
        f"{order_id}|{payment_id}".encode("utf-8"),
        hashlib.sha256
    ).hexdigest()

    response = client.post(
        "/api/verify-payment",
        json={
            "razorpay_order_id": order_id,
            "razorpay_payment_id": payment_id,
            "razorpay_signature": sig
        }
    )
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "success"
    assert data["order_id"] == order_id
    assert data["payment_id"] == payment_id

def test_api_verify_payment_endpoint_invalid_signature(act_as):
    """Test POST /api/verify-payment returns 400 on signature mismatch."""
    act_as()
    response = client.post(
        "/api/verify-payment",
        json={
            "razorpay_order_id": "order_xyz",
            "razorpay_payment_id": "pay_xyz",
            "razorpay_signature": "fake_wrong_signature"
        }
    )
    assert response.status_code == 400
    assert "Invalid payment signature" in response.json()["detail"]

def test_api_verify_payment_endpoint_missing_fields(act_as):
    """Test POST /api/verify-payment returns 422/400 on missing required fields."""
    act_as()
    response = client.post(
        "/api/verify-payment",
        json={"razorpay_order_id": "order_xyz"}
    )
    assert response.status_code in [400, 422]


def test_create_order_requires_sign_in():
    assert client.post("/api/create-order", json={"amount": 75000}).status_code == 401


def test_webhook_without_signature_is_rejected():
    response = client.post("/api/v1/payments/webhook", json={"event": "payment.captured"})
    assert response.status_code == 400


def test_webhook_rejected_when_secret_missing_outside_development(monkeypatch):
    from app.services.razorpay_service import razorpay_service
    monkeypatch.setattr(settings, "RAZORPAY_WEBHOOK_SECRET", "")
    monkeypatch.setattr(settings, "APP_ENV", "production")
    assert razorpay_service.verify_webhook_signature(b"{}", "anything") is False


def test_mock_signature_rejected_outside_development(monkeypatch):
    from app.services.razorpay_service import razorpay_service
    monkeypatch.setattr(settings, "APP_ENV", "production")
    assert razorpay_service.verify_payment_signature("order_mock_1", "pay_1", "mock_signature") is False


def test_app_env_defaults_to_production():
    from app.core.config import Settings
    assert Settings.model_fields["APP_ENV"].default == "production"
