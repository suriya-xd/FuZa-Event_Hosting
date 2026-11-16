"""Regression tests for .scratch/security-audit/findings.md."""
import hashlib
import hmac
import json
from unittest.mock import MagicMock

import httpx
import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError

from app.core.config import Settings, settings
from app.main import app

client = TestClient(app)


# --- H4: username -> email never reaches the browser ------------------------------------------

@pytest.fixture
def gotrue(monkeypatch):
    calls = []

    def fake_post(url, **kwargs):
        calls.append((url, kwargs))
        if "grant_type=password" in url:
            ok = kwargs["json"]["password"] == "right"
            body = {"access_token": "at", "refresh_token": "rt", "expires_in": 3600} if ok else \
                {"error_code": "invalid_credentials"}
            return httpx.Response(200 if ok else 400, json=body)
        return httpx.Response(200, json={})

    monkeypatch.setattr("app.api.v1.auth.httpx.post", fake_post)
    sb = MagicMock()
    sb.rpc.side_effect = lambda name, params: MagicMock(execute=lambda: MagicMock(
        data="asha@example.com" if params["p_username"] == "asha9" else None))
    monkeypatch.setattr("app.api.v1.auth.get_supabase_admin", lambda: sb)
    return calls


def test_login_by_username_returns_a_session_but_not_the_email(gotrue):
    res = client.post("/api/v1/auth/login", json={"identifier": "@Asha9", "password": "right"})
    assert res.status_code == 200
    assert res.json()["access_token"] == "at" and res.json()["refresh_token"] == "rt"
    assert "asha@example.com" not in res.text
    assert gotrue[0][1]["json"]["email"] == "asha@example.com"


def test_unknown_user_and_wrong_password_look_the_same(gotrue):
    unknown = client.post("/api/v1/auth/login", json={"identifier": "nobody", "password": "right"})
    wrong = client.post("/api/v1/auth/login", json={"identifier": "asha9", "password": "wrong"})
    assert unknown.status_code == wrong.status_code == 401
    assert unknown.json() == wrong.json()


def test_login_is_rate_limited(gotrue):
    codes = [client.post("/api/v1/auth/login", json={"identifier": "asha9", "password": "wrong"}).status_code
             for _ in range(11)]
    assert codes[-1] == 429


def test_password_reset_response_does_not_reveal_accounts(gotrue):
    known = client.post("/api/v1/auth/password-reset", json={"identifier": "asha9"})
    unknown = client.post("/api/v1/auth/password-reset", json={"identifier": "nobody"})
    assert known.status_code == unknown.status_code == 200
    assert known.json() == unknown.json()
    assert "asha@example.com" not in known.text


def test_password_reset_only_redirects_to_our_origins(gotrue, monkeypatch):
    monkeypatch.setattr(settings, "CORS_ORIGINS", "https://fuza.vercel.app")
    client.post("/api/v1/auth/password-reset", json={"identifier": "asha9", "redirect_to": "https://evil.example/x"})
    assert "redirect_to" not in gotrue[-1][1]["params"]
    client.post("/api/v1/auth/password-reset",
                json={"identifier": "asha9", "redirect_to": "https://fuza.vercel.app/reset-password"})
    assert gotrue[-1][1]["params"]["redirect_to"] == "https://fuza.vercel.app/reset-password"


# --- H2: the calendar export publishes only the human description ------------------------------

def test_ics_export_strips_hidden_metadata(monkeypatch):
    sb = MagicMock()
    sb.table.return_value.select.return_value.eq.return_value.execute.return_value.data = [{
        "id": "e1", "title": "Friday", "event_date": "2099-01-01T19:00:00+00:00",
        "venue_name": "Turf", "venue_address": "Bangalore", "share_slug": "friday-1",
        "description": 'Bring boots<!--fuza_meta:{"passes":[{"token":"pass_secret"}],"invites":[{"phone":"+91 9"}]}-->',
    }]
    monkeypatch.setattr("app.api.v1.calendar.get_supabase_admin", lambda: sb)
    res = client.get("/api/v1/calendar/event/e1.ics")
    assert res.status_code == 200
    assert "Bring boots" in res.text
    assert "pass_secret" not in res.text and "fuza_meta" not in res.text and "+91 9" not in res.text


# --- Webhook: a captured amount that doesn't match the order is not trusted --------------------

def test_webhook_ignores_amount_mismatch(monkeypatch):
    monkeypatch.setattr(settings, "RAZORPAY_WEBHOOK_SECRET", "whsec")
    from app.services.razorpay_service import razorpay_service
    monkeypatch.setattr(razorpay_service, "_client", None)
    monkeypatch.setattr(settings, "RAZORPAY_KEY_ID", "")
    sb = MagicMock()
    sb.table.return_value.select.return_value.eq.return_value.execute.return_value.data = [
        {"id": "p1", "registration_id": "r1", "amount_cents": 50000}
    ]
    monkeypatch.setattr("app.api.v1.payments.get_supabase_admin", lambda: sb)
    body = json.dumps({"event": "payment.captured", "payload": {"payment": {"entity": {
        "id": "pay_1", "order_id": "order_1", "amount": 100}}}}).encode()
    sig = hmac.new(b"whsec", body, hashlib.sha256).hexdigest()
    res = client.post("/api/v1/payments/webhook", content=body, headers={"x-razorpay-signature": sig})
    assert res.json()["status"] == "ignored"
    sb.table.return_value.update.assert_not_called()


# --- M4: stored links must be https --------------------------------------------------------------

@pytest.mark.parametrize("url", ["javascript:alert(1)", "data:text/html,<script>", "http://maps.example", "maps.google.com"])
def test_unsafe_links_are_rejected(url):
    from app.schemas.event import EventCreate, EventUpdate
    from app.schemas.media import MediaCreate
    base = {"title": "Friday", "event_date": "2099-01-01T19:00:00Z", "venue_name": "T", "venue_address": "B"}
    with pytest.raises(ValidationError):
        EventCreate(**base, venue_maps_url=url)
    with pytest.raises(ValidationError):
        EventUpdate(venue_maps_url=url)
    with pytest.raises(ValidationError):
        MediaCreate(storage_path=url)


def test_https_links_are_accepted():
    from app.schemas.event import EventUpdate
    assert EventUpdate(venue_maps_url="https://maps.app.goo.gl/x").venue_maps_url == "https://maps.app.goo.gl/x"


# --- L1 / L2: production defaults ---------------------------------------------------------------

def test_production_defaults_are_locked_down(monkeypatch):
    monkeypatch.delenv("CORS_ORIGINS", raising=False)
    s = Settings(_env_file=None, APP_ENV="production")
    assert s.DEBUG is False
    assert not any("localhost" in o or "127.0.0.1" in o for o in s.cors_origins_list)
    assert Settings(_env_file=None, APP_ENV="production", CORS_ORIGINS="*").cors_origins_list == []
    assert "http://localhost:5173" in Settings(_env_file=None, APP_ENV="development").cors_origins_list


def test_cors_never_allows_arbitrary_origins():
    res = client.options("/api/v1/events", headers={
        "Origin": "https://evil.example", "Access-Control-Request-Method": "GET"})
    assert res.headers.get("access-control-allow-origin") != "*"
    assert res.headers.get("access-control-allow-origin") != "https://evil.example"


def test_database_errors_are_not_echoed(monkeypatch):
    sb = MagicMock()
    sb.table.side_effect = Exception('relation "secret_internal_table" does not exist')
    monkeypatch.setattr("app.api.v1.media.get_supabase_admin", lambda: sb)
    res = client.get("/api/v1/media")
    assert res.status_code == 500
    assert "secret_internal_table" not in res.text


# --- L4: rate limiting can't be dodged with a forged X-Forwarded-For ---------------------------

def test_rate_limit_uses_the_proxy_recorded_ip(monkeypatch):
    from starlette.requests import Request
    from app.core.rate_limit import _client_id
    monkeypatch.setattr(settings, "TRUSTED_PROXY_HOPS", 1)
    req = Request({"type": "http", "client": ("10.0.0.1", 1), "headers": [
        (b"x-forwarded-for", b"6.6.6.6, 203.0.113.9")]})
    assert _client_id(req) == "203.0.113.9"
    monkeypatch.setattr(settings, "TRUSTED_PROXY_HOPS", 0)
    assert _client_id(req) == "10.0.0.1"



# --- Dashboard: amount collected in the last week ---------------------------------------------

def test_collected_sums_succeeded_payments_since_the_window(monkeypatch, act_as):
    sb = MagicMock()
    q = sb.table.return_value.select.return_value.eq.return_value.gte.return_value
    q.execute.return_value.data = [
        {"amount_cents": 25000, "currency": "INR"},
        {"amount_cents": 30000, "currency": "inr"},
        {"amount_cents": 999, "currency": "GBP"},
    ]
    monkeypatch.setattr("app.api.v1.analytics.get_supabase_admin", lambda: sb)
    act_as("organizer")

    res = client.get("/api/v1/analytics/collected?days=7")

    assert res.status_code == 200
    body = res.json()
    assert body["amount_cents"] == 55000 and body["payments_count"] == 2 and body["days"] == 7
    sb.table.return_value.select.return_value.eq.assert_called_with("status", "succeeded")
    column, since = sb.table.return_value.select.return_value.eq.return_value.gte.call_args.args
    assert column == "paid_at"
    from datetime import datetime, timedelta, timezone
    assert abs(datetime.fromisoformat(since) - (datetime.now(timezone.utc) - timedelta(days=7))) < timedelta(minutes=1)
