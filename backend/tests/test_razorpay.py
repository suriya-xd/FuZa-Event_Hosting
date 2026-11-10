import hmac
import hashlib
import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.core.config import settings
from app.services.razorpay_service import razorpay_service, RazorpayValidationError

client = TestClient(app)

@pytest.fixture
def mock_razorpay(monkeypatch):
    """Unconfigured Razorpay keys in development: orders are mocked locally."""
    monkeypatch.setattr(settings, "RAZORPAY_KEY_ID", "rzp_test_placeholder")
    monkeypatch.setattr(settings, "RAZORPAY_KEY_SECRET", "rzp_secret_placeholder")
    monkeypatch.setattr(settings, "APP_ENV", "development")
    monkeypatch.setattr(razorpay_service, "_client", None)


def test_razorpay_service_order_creation(mock_razorpay):
    """Test Razorpay service order creation with valid amount."""
    order = razorpay_service.create_order(
        amount=50000,
        currency="INR",
        event_id="evt_test123",
        event_title="Friday Night Football",
        user_id="usr_player1",
        user_email="player@test.com"
    )
    assert order["order_id"].startswith("order_mock_")
    assert order["amount"] == 50000
    assert order["amount_cents"] == 50000
    assert order["currency"] == "INR"
    assert "key_id" in order


def test_mock_orders_are_refused_outside_development(mock_razorpay, monkeypatch):
    from app.services.razorpay_service import RazorpayAuthError
    monkeypatch.setattr(settings, "APP_ENV", "production")
    with pytest.raises(RazorpayAuthError):
        razorpay_service.create_order(amount=50000)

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

CALLER_ID = "11111111-1111-1111-1111-111111111111"
EVENT_ID = "33333333-3333-3333-3333-333333333333"
REG_ID = "44444444-4444-4444-4444-444444444444"


def _sign(order_id, payment_id):
    return hmac.new(
        settings.RAZORPAY_KEY_SECRET.encode("utf-8"),
        f"{order_id}|{payment_id}".encode("utf-8"),
        hashlib.sha256
    ).hexdigest()


def _payments_db(monkeypatch, payment):
    """A Supabase mock whose payments lookup by order id returns `payment` (or nothing)."""
    from unittest.mock import MagicMock
    sb = MagicMock()
    tables = {}

    def table(name):
        if name not in tables:
            tables[name] = MagicMock(name=name)
            if name == "payments":
                tables[name].select.return_value.eq.return_value.limit.return_value.execute.return_value.data = \
                    [payment] if payment else []
        return tables[name]

    sb.table.side_effect = table
    sb.tables = tables
    monkeypatch.setattr("app.api.v1.payments.get_supabase_admin", lambda: sb)
    return sb


def test_order_amount_can_not_be_chosen_by_the_client(act_as):
    """There is no direct-amount order: a ₹1 order can't be used to confirm a paid fixture (C1)."""
    act_as()
    response = client.post("/api/create-order", json={"amount": 100, "currency": "INR"})
    assert response.status_code == 400


def test_api_create_order_uses_event_price_and_atomic_registration(act_as, monkeypatch, mock_razorpay):
    from unittest.mock import MagicMock
    act_as()
    sb = MagicMock()
    events = MagicMock()
    events.select.return_value.eq.return_value.execute.return_value.data = [
        {"id": EVENT_ID, "title": "Friday", "cost_cents": 50000, "currency": "INR"}
    ]
    payments = MagicMock()
    sb.table.side_effect = lambda name: events if name == "events" else payments
    sb.rpc.return_value.execute.return_value.data = {"id": REG_ID, "status": "pending"}
    monkeypatch.setattr("app.api.v1.payments.get_supabase_admin", lambda: sb)

    response = client.post("/api/v1/payments/create-order", json={"event_id": EVENT_ID, "amount": 100})

    assert response.status_code == 200
    assert response.json()["amount"] == 50000
    assert response.json()["registration_id"] == REG_ID
    sb.rpc.assert_called_once_with("register_for_event_atomic", {"p_event_id": EVENT_ID, "p_user_id": CALLER_ID})
    assert payments.insert.call_args.args[0]["amount_cents"] == 50000


@pytest.mark.parametrize("error, status_code", [("EVENT_FULL", 400), ("EVENT_CANCELLED", 400), ("REGISTRATION_REMOVED", 403)])
def test_create_order_refuses_full_or_cancelled_fixtures(act_as, monkeypatch, mock_razorpay, error, status_code):
    """Paid sign-ups go through the same capacity/cancellation checks as free ones (M1)."""
    from unittest.mock import MagicMock
    act_as()
    sb = MagicMock()
    sb.table.return_value.select.return_value.eq.return_value.execute.return_value.data = [
        {"id": EVENT_ID, "title": "Friday", "cost_cents": 50000, "currency": "INR"}
    ]
    sb.rpc.return_value.execute.side_effect = Exception(error)
    monkeypatch.setattr("app.api.v1.payments.get_supabase_admin", lambda: sb)
    assert client.post("/api/v1/payments/create-order", json={"event_id": EVENT_ID}).status_code == status_code
    sb.table.return_value.insert.assert_not_called()


def test_api_verify_payment_endpoint_success(act_as, monkeypatch):
    """A valid signature confirms the registration recorded for that order."""
    act_as()
    order_id, payment_id = "order_api_test_123", "pay_api_test_456"
    sb = _payments_db(monkeypatch, {
        "id": "pay-row", "registration_id": REG_ID, "status": "pending", "registrations": {"user_id": CALLER_ID},
    })

    response = client.post("/api/verify-payment", json={
        "razorpay_order_id": order_id,
        "razorpay_payment_id": payment_id,
        "razorpay_signature": _sign(order_id, payment_id),
    })
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "success"
    assert data["order_id"] == order_id
    assert data["payment_id"] == payment_id
    assert data["registration_id"] == REG_ID
    sb.tables["registrations"].update.return_value.eq.assert_called_with("id", REG_ID)


def test_verify_payment_refuses_to_confirm_a_different_registration(act_as, monkeypatch):
    """Paying for one order can't confirm some other registration (C1)."""
    act_as()
    order_id, payment_id = "order_cheap", "pay_cheap"
    sb = _payments_db(monkeypatch, {
        "id": "pay-row", "registration_id": REG_ID, "status": "pending", "registrations": {"user_id": CALLER_ID},
    })
    response = client.post("/api/v1/payments/verify", json={
        "razorpay_order_id": order_id, "razorpay_payment_id": payment_id,
        "razorpay_signature": _sign(order_id, payment_id),
        "registration_id": "99999999-9999-9999-9999-999999999999",
    })
    assert response.status_code == 400
    assert "registrations" not in sb.tables


def test_verify_payment_refuses_someone_elses_order(act_as, monkeypatch):
    act_as()
    order_id, payment_id = "order_other", "pay_other"
    sb = _payments_db(monkeypatch, {
        "id": "pay-row", "registration_id": REG_ID, "status": "pending",
        "registrations": {"user_id": "55555555-5555-5555-5555-555555555555"},
    })
    response = client.post("/api/v1/payments/verify", json={
        "razorpay_order_id": order_id, "razorpay_payment_id": payment_id,
        "razorpay_signature": _sign(order_id, payment_id),
    })
    assert response.status_code == 404
    assert "registrations" not in sb.tables


def test_verify_payment_unknown_order(act_as, monkeypatch):
    act_as()
    _payments_db(monkeypatch, None)
    order_id, payment_id = "order_unknown", "pay_unknown"
    response = client.post("/api/v1/payments/verify", json={
        "razorpay_order_id": order_id, "razorpay_payment_id": payment_id,
        "razorpay_signature": _sign(order_id, payment_id),
    })
    assert response.status_code == 404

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
