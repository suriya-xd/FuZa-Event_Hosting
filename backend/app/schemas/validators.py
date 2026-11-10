from typing import Optional
from urllib.parse import urlparse


def https_url(value: Optional[str], field: str = "URL") -> Optional[str]:
    """Allow only absolute https:// links, so stored links can never carry javascript: or data: payloads."""
    if value is None or value == "":
        return None
    value = value.strip()
    parsed = urlparse(value)
    if parsed.scheme != "https" or not parsed.netloc:
        raise ValueError(f"{field} must be an https:// link")
    return value
