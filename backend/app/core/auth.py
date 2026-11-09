"""Caller identity: who is making this request, and what Role they hold.

Interface (everything a route needs to know):
    current_user        -> Caller        401 if the bearer token is missing or invalid
    optional_caller     -> Caller|None   None for anonymous callers; Role loaded when signed in
    require_role(role)  -> dependency    403 if the Caller's Role ranks below `role`

Tokens are Supabase access tokens, verified locally against the project's
published signing keys (JWKS, cached). The Role is read from `profiles.role`
only when a route asks for one, so plain signed-in routes cost no DB query.
"""
from dataclasses import dataclass, replace
from functools import lru_cache
from typing import Callable, Optional

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.core.config import settings
from app.core.supabase import get_supabase_admin

ROLE_RANK = {"user": 0, "media_manager": 1, "organizer": 2, "super_admin": 3}
ADMIN_ROLES = ("media_manager", "organizer", "super_admin")


@dataclass(frozen=True)
class Caller:
    id: str
    email: Optional[str] = None
    role: str = "user"


class InvalidToken(Exception):
    pass


def _issuer() -> str:
    return f"{settings.SUPABASE_URL.rstrip('/')}/auth/v1"


@lru_cache(maxsize=1)
def _jwks_client() -> jwt.PyJWKClient:
    return jwt.PyJWKClient(f"{_issuer()}/.well-known/jwks.json", cache_keys=True, lifespan=3600)


def _resolve_signing_key(token: str):
    """Internal seam: tests replace this to sign with a throwaway key."""
    return _jwks_client().get_signing_key_from_jwt(token).key


def decode_token(token: str) -> dict:
    """Verify a Supabase access token and return its claims, or raise InvalidToken."""
    try:
        key = _resolve_signing_key(token)
        return jwt.decode(
            token,
            key,
            algorithms=["ES256", "RS256"],
            audience="authenticated",
            issuer=_issuer(),
            options={"require": ["sub", "exp"]},
        )
    except (jwt.PyJWTError, jwt.PyJWKClientError) as e:
        raise InvalidToken(str(e)) from e


_bearer = HTTPBearer(auto_error=False)


def current_user(creds: Optional[HTTPAuthorizationCredentials] = Depends(_bearer)) -> Caller:
    if creds is None or not creds.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Sign in required",
            headers={"WWW-Authenticate": "Bearer"},
        )
    try:
        claims = decode_token(creds.credentials)
    except InvalidToken:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired session",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return Caller(id=claims["sub"], email=claims.get("email"))


def lookup_role(user_id: str) -> str:
    res = get_supabase_admin().table("profiles").select("role").eq("id", user_id).limit(1).execute()
    role = res.data[0].get("role") if res.data else None
    return role if role in ROLE_RANK else "user"


def caller_with_role(caller: Caller = Depends(current_user)) -> Caller:
    """The Caller with their Role loaded. Tests override this to set a Role directly."""
    return replace(caller, role=lookup_role(caller.id))


def optional_caller(creds: Optional[HTTPAuthorizationCredentials] = Depends(_bearer)) -> Optional[Caller]:
    """The Caller with their Role loaded, or None for an anonymous (or expired) session.

    For public routes that show more to signed-in users. Never raises 401.
    """
    if creds is None or not creds.credentials:
        return None
    try:
        claims = decode_token(creds.credentials)
    except InvalidToken:
        return None
    return Caller(id=claims["sub"], email=claims.get("email"), role=lookup_role(claims["sub"]))


def has_role(caller: Optional[Caller], min_role: str) -> bool:
    return caller is not None and ROLE_RANK.get(caller.role, 0) >= ROLE_RANK[min_role]


def require_role(min_role: str) -> Callable[..., Caller]:
    if min_role not in ROLE_RANK:
        raise ValueError(f"Unknown role: {min_role}")

    def dependency(caller: Caller = Depends(caller_with_role)) -> Caller:
        if ROLE_RANK.get(caller.role, 0) < ROLE_RANK[min_role]:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You don't have access to this")
        return caller

    return dependency
