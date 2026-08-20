from pydantic import BaseModel
from typing import Optional
from enum import Enum
from datetime import datetime

class PaymentStatus(str, Enum):
    PENDING = "pending"
    SUCCEEDED = "succeeded"
    FAILED = "failed"
    REFUNDED = "refunded"

class CreateCheckoutSessionRequest(BaseModel):
    event_id: str

class CreateCheckoutSessionResponse(BaseModel):
    checkout_url: str
    session_id: str

class PaymentReceiptResponse(BaseModel):
    payment_id: str
    registration_id: str
    event_id: str
    event_title: str
    amount_cents: int
    amount_formatted: str
    currency: str
    status: PaymentStatus
    receipt_url: Optional[str] = None
    transaction_id: Optional[str] = None
    paid_at: Optional[datetime] = None
