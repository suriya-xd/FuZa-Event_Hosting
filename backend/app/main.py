from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import logging

from app.core.config import settings
from app.api.v1.events import router as events_router
from app.api.v1.registrations import router as registrations_router
from app.api.v1.payments import router as payments_router
from app.api.v1.media import router as media_router
from app.api.v1.profiles import router as profiles_router
from app.api.v1.calendar import router as calendar_router
from app.api.v1.analytics import router as analytics_router
from app.api.v1.admins import router as admins_router
from app.api.v1.auth import router as auth_router

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("fuza-api")

_is_dev = settings.APP_ENV == "development"

# Interactive API docs only in local development.
app = FastAPI(
    title=settings.APP_NAME,
    description="Backend API for FuZa Football Event Management Platform",
    version="1.0.0",
    docs_url="/docs" if _is_dev else None,
    redoc_url="/redoc" if _is_dev else None,
    openapi_url="/openapi.json" if _is_dev else None,
)

# CORS: only the configured front-end origins. There is deliberately no wildcard fallback,
# since credentialed requests from any origin would defeat the point.
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)

# Register v1 API Routers
api_v1_prefix = "/api/v1"
app.include_router(events_router, prefix=api_v1_prefix)
app.include_router(registrations_router, prefix=api_v1_prefix)
app.include_router(payments_router, prefix=api_v1_prefix)
app.include_router(media_router, prefix=api_v1_prefix)
app.include_router(profiles_router, prefix=api_v1_prefix)
app.include_router(calendar_router, prefix=api_v1_prefix)
app.include_router(analytics_router, prefix=api_v1_prefix)
app.include_router(admins_router, prefix=api_v1_prefix)
app.include_router(auth_router, prefix=api_v1_prefix)

# Standard root endpoints aliases (/api/create-order and /api/verify-payment)
from app.api.v1.payments import create_order, verify_payment
app.add_api_route("/api/create-order", create_order, methods=["POST"], tags=["Payments"], summary="Standard Razorpay Create Order")
app.add_api_route("/api/verify-payment", verify_payment, methods=["POST"], tags=["Payments"], summary="Standard Razorpay Verify Signature")
app.add_api_route("/create-order", create_order, methods=["POST"], tags=["Payments"], include_in_schema=False)
app.add_api_route("/verify-payment", verify_payment, methods=["POST"], tags=["Payments"], include_in_schema=False)


@app.get("/health", tags=["Health"])
def health_check():
    """Service health check endpoint."""
    return {
        "status": "healthy",
        "app": settings.APP_NAME,
        "environment": settings.APP_ENV
    }

@app.get("/", tags=["Root"])
def root():
    return {
        "message": "Welcome to FuZa Football Event Management API",
        "health": "/health"
    }
