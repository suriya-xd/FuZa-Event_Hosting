"""Caller identity: token verification, and a protection check over every route."""
import re
from unittest.mock import MagicMock

import pytest
from cryptography.hazmat.primitives.asymmetric import ec
from fastapi.routing import APIRoute
from fastapi.testclient import TestClient

from app.core import auth
from app.core.auth import InvalidToken, current_user, decode_token, require_role
from app.main import app

client = TestClient(app)
# For requests that are expected to get past the role check and then fail inside the handler.
lenient_client = TestClient(app, raise_server_exceptions=False)


# --- Token verification --------------------------------------------------------------------

def test_valid_token_decodes(make_token):
    claims = decode_token(make_token(sub="abc", email="a@b.com"))
    assert claims["sub"] == "abc"
    assert claims["email"] == "a@b.com"


@pytest.mark.parametrize("kwargs", [
    {"exp_in": -10},                                # expired
    {"iss": "https://evil.supabase.co/auth/v1"},    # wrong project
    {"aud": "anon"},                                # not a signed-in session
])
def test_bad_claims_are_rejected(make_token, kwargs):
    with pytest.raises(InvalidToken):
        decode_token(make_token(**kwargs))


def test_token_signed_by_another_key_is_rejected(make_token):
    other_key = ec.generate_private_key(ec.SECP256R1())
    with pytest.raises(InvalidToken):
        decode_token(make_token(key=other_key))


def test_garbage_token_is_rejected(signing_key):
    with pytest.raises(InvalidToken):
        decode_token("not-a-jwt")


def test_profile_me_uses_the_token_subject(make_token, monkeypatch):
    sb = MagicMock()
    sb.table.return_value.select.return_value.eq.return_value.execute.return_value.data = [{
        "id": "user-42", "name": "Kai", "role": "user", "position": "Forward",
        "created_at": "2026-01-01T00:00:00Z", "updated_at": "2026-01-01T00:00:00Z",
    }]
    monkeypatch.setattr("app.api.v1.profiles.get_supabase_admin", lambda: sb)

    res = client.get("/api/v1/profiles/me", headers={"Authorization": f"Bearer {make_token(sub='user-42')}"})
    assert res.status_code == 200
    sb.table.return_value.select.return_value.eq.assert_called_with("id", "user-42")


def test_x_user_id_header_is_not_identity():
    res = client.get("/api/v1/profiles/me", headers={"x-user-id": "11111111-1111-1111-1111-111111111111"})
    assert res.status_code == 401


def test_role_comes_from_profiles(make_token, monkeypatch):
    sb = MagicMock()
    sb.table.return_value.select.return_value.eq.return_value.limit.return_value.execute.return_value.data = [{"role": "media_manager"}]
    monkeypatch.setattr("app.core.auth.get_supabase_admin", lambda: sb)
    headers = {"Authorization": f"Bearer {make_token()}"}

    # media_manager may not touch events...
    assert client.delete("/api/v1/events/some-id", headers=headers).status_code == 403
    # ...and an unknown/legacy role value counts as a plain user.
    sb.table.return_value.select.return_value.eq.return_value.limit.return_value.execute.return_value.data = [{"role": "admin"}]
    assert client.delete("/api/v1/media/some-id", headers=headers).status_code == 403


# --- Every route's protection level ---------------------------------------------------------

PUBLIC = {
    ("GET", "/health"),
    ("GET", "/"),
    ("GET", "/api/v1/events"),
    ("GET", "/api/v1/events/{event_id_or_slug}"),
    ("GET", "/api/v1/events/{event_id}/validate-pass"),
    ("GET", "/api/v1/media"),
    ("GET", "/api/v1/calendar/event/{event_id}.ics"),
    ("GET", "/api/v1/profiles/check-username/{username}"),
    ("POST", "/api/v1/auth/login"),            # exchanges a password for a session
    ("POST", "/api/v1/auth/password-reset"),   # same response whether or not the account exists
    ("POST", "/api/v1/payments/webhook"),  # protected by its Razorpay signature instead
}

MIN_ROLE = {
    ("GET", "/api/v1/events/users/search"): "organizer",
    ("POST", "/api/v1/events"): "organizer",
    ("PUT", "/api/v1/events/{event_id}"): "organizer",
    ("DELETE", "/api/v1/events/{event_id}"): "organizer",
    ("POST", "/api/v1/events/{event_id}/cancel"): "organizer",
    ("POST", "/api/v1/events/{event_id}/invite"): "organizer",
    ("DELETE", "/api/v1/events/{event_id}/participants/{participant_id}"): "organizer",
    ("POST", "/api/v1/events/{event_id}/passes"): "organizer",
    ("GET", "/api/v1/events/{event_id}/passes"): "organizer",
    ("DELETE", "/api/v1/events/{event_id}/passes/{pass_id}"): "organizer",
    ("GET", "/api/v1/analytics/dashboard"): "organizer",
    ("GET", "/api/v1/analytics/collected"): "organizer",
    ("POST", "/api/v1/media"): "media_manager",
    ("DELETE", "/api/v1/media/{media_id}"): "media_manager",
    ("GET", "/api/v1/admins"): "super_admin",
    ("POST", "/api/v1/admins/invite"): "super_admin",
    ("POST", "/api/v1/admins/invite/{invite_id}/resend"): "super_admin",
    ("DELETE", "/api/v1/admins/invite/{invite_id}"): "super_admin",
    ("PATCH", "/api/v1/admins/{admin_id}/role"): "super_admin",
    ("DELETE", "/api/v1/admins/{admin_id}"): "super_admin",
}

RANKS = ["user", "media_manager", "organizer", "super_admin"]


def _all_routes():
    """Every (method, path): the OpenAPI schema covers included routers; top-level
    routes added with include_in_schema=False (payment aliases) are added directly."""
    seen = set()
    for path, ops in app.openapi()["paths"].items():
        for method in ops:
            seen.add((method.upper(), path))
    for route in app.routes:
        if isinstance(route, APIRoute):
            for method in route.methods - {"HEAD", "OPTIONS"}:
                seen.add((method, route.path))
    return sorted(seen)


def _concrete(path):
    return re.sub(r"\{[^}]+\}", "x", path)


def test_every_route_is_classified():
    """A new route must be added to PUBLIC or MIN_ROLE (or be signed-in only) on purpose."""
    for method, path in _all_routes():
        key = (method, path)
        if key in PUBLIC or key in MIN_ROLE:
            continue
        res = client.request(method, _concrete(path))
        assert res.status_code == 401, f"{method} {path} is not protected (got {res.status_code})"


@pytest.mark.parametrize("key", sorted(MIN_ROLE))
def test_role_routes_reject_anonymous(key):
    method, path = key
    assert client.request(method, _concrete(path)).status_code == 401


@pytest.mark.parametrize("key", sorted(MIN_ROLE))
def test_role_routes_reject_lower_roles(key, act_as):
    method, path = key
    for role in RANKS[: RANKS.index(MIN_ROLE[key])]:
        act_as(role=role)
        res = client.request(method, _concrete(path))
        assert res.status_code == 403, f"{role} reached {method} {path} (got {res.status_code})"


def test_route_listing_sees_included_routers():
    assert ("DELETE", "/api/v1/admins/{admin_id}") in _all_routes()


@pytest.mark.parametrize("key", sorted(MIN_ROLE))
def test_role_routes_admit_their_minimum_role(key, act_as):
    """The level in MIN_ROLE is exact: the minimum role gets past the check."""
    method, path = key
    act_as(role=MIN_ROLE[key])
    res = lenient_client.request(method, _concrete(path))
    assert res.status_code not in (401, 403), f"{MIN_ROLE[key]} blocked from {method} {path}"


def test_require_role_rejects_unknown_role():
    with pytest.raises(ValueError):
        require_role("admin")


def test_email_lookup_routes_are_gone():
    """Usernames are public, so a username -> email lookup would expose every email (H4)."""
    paths = {path for _, path in _all_routes()}
    assert "/api/v1/profiles/lookup-username/{username}" not in paths
    assert "/api/v1/profiles/check-email/{email}" not in paths
