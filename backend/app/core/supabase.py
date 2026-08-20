import logging
from typing import Optional
from supabase import create_client, Client
from app.core.config import settings

logger = logging.getLogger(__name__)

_supabase_admin_client: Optional[Client] = None
_supabase_anon_client: Optional[Client] = None

def get_supabase_admin() -> Client:
    """Returns a Supabase client with service role privileges."""
    global _supabase_admin_client
    if _supabase_admin_client is None:
        try:
            _supabase_admin_client = create_client(
                settings.SUPABASE_URL,
                settings.SUPABASE_SERVICE_ROLE_KEY
            )
        except Exception as e:
            logger.warning(f"Failed to initialize Supabase admin client: {e}. Ensure SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are configured in .env.")
            # Fallback minimal client for dry runs / testing
            _supabase_admin_client = create_client("https://dummy.supabase.co", "dummy_key")
    return _supabase_admin_client

def get_supabase_anon() -> Client:
    """Returns a Supabase client with public anon key."""
    global _supabase_anon_client
    if _supabase_anon_client is None:
        try:
            _supabase_anon_client = create_client(
                settings.SUPABASE_URL,
                settings.SUPABASE_ANON_KEY
            )
        except Exception as e:
            logger.warning(f"Failed to initialize Supabase anon client: {e}")
            _supabase_anon_client = create_client("https://dummy.supabase.co", "dummy_key")
    return _supabase_anon_client
