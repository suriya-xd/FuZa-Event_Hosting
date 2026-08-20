from pydantic import BaseModel
from typing import Optional
from enum import Enum
from datetime import datetime

class PaymentStatus(str, Enum):
    PENDING = "pending"
    SUCCEEDED = "succeeded"
    FAILED = "failed"
    REFUNDED = "refunded"

class CreateOrderRequest(BaseModel):
    event_id: str

class CreateOrderResponse(BaseModel):
    order_id: str
    amount_cents: int
    currency: str
    key_id: str
    registration_id: str

class VerifyPaymentRequest(BaseModel):
    registration_id: str
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str

class VerifyPaymentResponse(BaseModel):
    status: str
    message: str
    registration_id: str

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
