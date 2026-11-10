from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict

DEV_ORIGINS = (
    "http://localhost:5173",
    "http://localhost:5174",
    "http://127.0.0.1:5173",
    "http://127.0.0.1:5174",
)

class Settings(BaseSettings):
    APP_NAME: str = "FuZa Football Events API"
    # Fail closed: mock payment signatures and unsigned webhooks are only accepted when
    # APP_ENV is explicitly "development" (set it in your local .env).
    APP_ENV: str = "production"
    DEBUG: bool = False
    PORT: int = 8000
    HOST: str = "0.0.0.0"
    # Reverse proxies in front of the API (Render = 1). Used to find the real client IP for
    # rate limiting; 0 means use the socket address (local development).
    TRUSTED_PROXY_HOPS: int = 0

    # Supabase configuration
    SUPABASE_URL: str = "https://placeholder-supabase.co"
    SUPABASE_ANON_KEY: str = "placeholder-anon-key"
    SUPABASE_SERVICE_ROLE_KEY: str = "placeholder-service-role-key"

    # Razorpay configuration
    RAZORPAY_KEY_ID: str = "rzp_test_placeholder"
    RAZORPAY_KEY_SECRET: str = "rzp_secret_placeholder"
    RAZORPAY_WEBHOOK_SECRET: str = "rzp_webhook_secret_placeholder"

    # Frontend App URLs
    USER_APP_URL: str = "https://fuza.vercel.app"

    # CORS configuration: production front-end origins. Local dev servers are added
    # automatically when APP_ENV is "development".
    CORS_ORIGINS: str = "https://fuza.vercel.app,https://fuza-axnd.onrender.com"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )

    @property
    def cors_origins_list(self) -> List[str]:
        origins = [origin.strip().rstrip("/") for origin in self.CORS_ORIGINS.split(",") if origin.strip()]
        if self.APP_ENV == "development":
            origins += [o for o in DEV_ORIGINS if o not in origins]
        return [o for o in origins if o != "*"]

settings = Settings()
