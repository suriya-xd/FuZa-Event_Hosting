import time
import uuid

import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import ec

from app.core import auth, rate_limit
from app.core.auth import Caller, caller_with_role, current_user, optional_caller
from app.main import app


@pytest.fixture(autouse=True)
def _no_real_supabase(monkeypatch):
    """Tests must never reach the real Supabase project configured in .env."""
    rate_limit.reset()
    def _refuse():
        raise RuntimeError("Test tried to use the real Supabase client; patch get_supabase_admin")
    monkeypatch.setattr("app.core.supabase.get_supabase_admin", _refuse)
    for module in ("core.auth", "api.v1.events", "api.v1.payments", "api.v1.registrations",
                   "api.v1.profiles", "api.v1.media", "api.v1.analytics", "api.v1.admins",
                   "api.v1.auth", "api.v1.calendar"):
        monkeypatch.setattr(f"app.{module}.get_supabase_admin", _refuse, raising=False)
    yield
    app.dependency_overrides.clear()


@pytest.fixture
def signing_key(monkeypatch):
    """A throwaway ES256 key that the token verifier trusts for this test."""
    private_key = ec.generate_private_key(ec.SECP256R1())
    monkeypatch.setattr(auth, "_resolve_signing_key", lambda token: private_key.public_key())
    return private_key


@pytest.fixture
def make_token(signing_key):
    def _make(sub=None, email="player@example.com", exp_in=3600, iss=None, aud="authenticated", key=None):
        now = int(time.time())
        claims = {
            "sub": sub or str(uuid.uuid4()),
            "email": email,
            "aud": aud,
            "iss": iss or auth._issuer(),
            "iat": now,
            "exp": now + exp_in,
            "role": "authenticated",
        }
        return jwt.encode(claims, key or signing_key, algorithm="ES256")
    return _make


@pytest.fixture
def act_as():
    """Make every request in this test come from `Caller(role=...)`, skipping token + DB lookups."""
    def _act_as(role="user", user_id="11111111-1111-1111-1111-111111111111", email="player@example.com"):
        caller = Caller(id=user_id, email=email, role=role)
        app.dependency_overrides[current_user] = lambda: caller
        app.dependency_overrides[caller_with_role] = lambda: caller
        app.dependency_overrides[optional_caller] = lambda: caller
        return caller
    return _act_as
