"""Sign-in helpers that need the server to resolve a username to an email.

Usernames are public (they show on rosters) but the email behind one is not, so the
browser never learns it: the backend resolves the username and talks to Supabase Auth
itself, returning only the session (login) or nothing at all (password reset).
"""
import logging
from typing import Optional
from urllib.parse import urlparse

import httpx
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field

from app.core.config import settings
from app.core.rate_limit import rate_limit
from app.core.supabase import get_supabase_admin

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/auth", tags=["Auth"])

INVALID_LOGIN = "Invalid username/email or password."


class LoginRequest(BaseModel):
    identifier: str = Field(..., min_length=1, max_length=254)
    password: str = Field(..., min_length=1, max_length=256)


class PasswordResetRequest(BaseModel):
    identifier: str = Field(..., min_length=1, max_length=254)
    redirect_to: Optional[str] = Field(None, max_length=512)


def _gotrue(path: str) -> str:
    return f"{settings.SUPABASE_URL.rstrip('/')}/auth/v1/{path}"


def _headers() -> dict:
    return {"apikey": settings.SUPABASE_ANON_KEY, "Content-Type": "application/json"}


def resolve_email(identifier: str) -> Optional[str]:
    value = identifier.strip().lstrip("@")
    if "@" in value:
        return value.lower()
    username = value.lower()
    try:
        res = get_supabase_admin().rpc("get_email_by_username", {"p_username": username}).execute()
        return res.data or None
    except Exception as e:
        logger.warning(f"Username lookup failed: {e}")
        return None


@router.post("/login", dependencies=[Depends(rate_limit("login", 10, 60))])
def login(payload: LoginRequest):
    """Password sign-in by email or username. Returns the Supabase session tokens."""
    email = resolve_email(payload.identifier)
    if not email:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=INVALID_LOGIN)
    try:
        res = httpx.post(
            _gotrue("token?grant_type=password"),
            json={"email": email, "password": payload.password},
            headers=_headers(),
            timeout=10,
        )
    except httpx.HTTPError as e:
        logger.error(f"Supabase Auth unreachable: {e}")
        raise HTTPException(status_code=502, detail="Sign-in is temporarily unavailable.")

    if res.status_code != 200:
        body = res.json() if res.headers.get("content-type", "").startswith("application/json") else {}
        code = str(body.get("error_code") or body.get("error") or "")
        if code == "email_not_confirmed":
            raise HTTPException(status_code=403, detail="Please confirm your email address before signing in.")
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=INVALID_LOGIN)

    session = res.json()
    return {
        "access_token": session.get("access_token"),
        "refresh_token": session.get("refresh_token"),
        "expires_in": session.get("expires_in"),
        "token_type": session.get("token_type", "bearer"),
    }


def _allowed_redirect(url: Optional[str]) -> Optional[str]:
    """Only redirect back to one of our own front-end origins."""
    if not url:
        return None
    parsed = urlparse(url)
    origin = f"{parsed.scheme}://{parsed.netloc}"
    return url if origin in settings.cors_origins_list else None


@router.post("/password-reset", dependencies=[Depends(rate_limit("password_reset", 5, 300))])
def password_reset(payload: PasswordResetRequest):
    """Sends a reset link if the account exists. The response is the same either way."""
    email = resolve_email(payload.identifier)
    if email:
        params = {}
        redirect = _allowed_redirect(payload.redirect_to)
        if redirect:
            params["redirect_to"] = redirect
        try:
            httpx.post(_gotrue("recover"), params=params, json={"email": email}, headers=_headers(), timeout=10)
        except httpx.HTTPError as e:
            logger.error(f"Supabase Auth unreachable for password reset: {e}")
    return {"success": True, "message": "If an account exists for that username or email, a reset link has been sent."}
