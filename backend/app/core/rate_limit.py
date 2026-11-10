"""Per-client request throttling for abuse-prone routes (logins, pass claims, orders).

    rate_limit(bucket, limit, window_seconds) -> dependency   429 once a client exceeds `limit`
                                                             requests to `bucket` within the window

Clients are identified by IP address. Behind a reverse proxy (Render), set
TRUSTED_PROXY_HOPS to the number of proxies in front of the app: the client IP is then read
from that many entries from the *right* of X-Forwarded-For, i.e. the address our own proxy
recorded. Entries further left are supplied by the client and can't be trusted.

State is in-process memory: limits apply per worker and reset on restart. That is enough to
stop scripted enumeration and brute force against a single instance; put a shared store
(e.g. Redis) behind this interface if the API is scaled out.
"""
import threading
import time
from collections import defaultdict, deque
from typing import Callable, Deque, Dict, Tuple

from fastapi import HTTPException, Request, status

from app.core.config import settings

_lock = threading.Lock()
_hits: Dict[Tuple[str, str], Deque[float]] = defaultdict(deque)


def reset() -> None:
    """Forget all recorded requests (used by tests)."""
    with _lock:
        _hits.clear()


def _client_id(request: Request) -> str:
    hops = settings.TRUSTED_PROXY_HOPS
    if hops > 0:
        chain = [h.strip() for h in request.headers.get("x-forwarded-for", "").split(",") if h.strip()]
        if len(chain) >= hops:
            return chain[-hops]
    return request.client.host if request.client else "unknown"


def rate_limit(bucket: str, limit: int, window_seconds: int) -> Callable[[Request], None]:
    def dependency(request: Request) -> None:
        now = time.monotonic()
        key = (bucket, _client_id(request))
        with _lock:
            hits = _hits[key]
            while hits and hits[0] <= now - window_seconds:
                hits.popleft()
            if len(hits) >= limit:
                retry_after = max(1, int(hits[0] + window_seconds - now))
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail="Too many requests. Please wait a moment and try again.",
                    headers={"Retry-After": str(retry_after)},
                )
            hits.append(now)

    return dependency
