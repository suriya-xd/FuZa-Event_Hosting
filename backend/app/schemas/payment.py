from pydantic import BaseModel, Field, model_validator
from typing import Optional, Dict, Any
from enum import Enum
from datetime import datetime

class PaymentStatus(str, Enum):
    PENDING = "pending"
    SUCCEEDED = "succeeded"
    FAILED = "failed"
    REFUNDED = "refunded"

class CreateOrderRequest(BaseModel):
    event_id: Optional[str] = None
    amount: Optional[int] = Field(None, description="Amount in paise (minimum 100 paise = 1 INR)")
    currency: Optional[str] = "INR"
    receipt: Optional[str] = None
    notes: Optional[Dict[str, Any]] = None

class CreateOrderResponse(BaseModel):
    order_id: str
    amount: int
    amount_cents: int
    currency: str = "INR"
    key_id: Optional[str] = None
    registration_id: Optional[str] = None
    receipt: Optional[str] = None

class VerifyPaymentRequest(BaseModel):
    razorpay_order_id: Optional[str] = None
    order_id: Optional[str] = None
    razorpay_payment_id: Optional[str] = None
    payment_id: Optional[str] = None
    razorpay_signature: Optional[str] = None
    signature: Optional[str] = None
    registration_id: Optional[str] = None

    @property
    def effective_order_id(self) -> Optional[str]:
        return self.razorpay_order_id or self.order_id

    @property
    def effective_payment_id(self) -> Optional[str]:
        return self.razorpay_payment_id or self.payment_id

    @property
    def effective_signature(self) -> Optional[str]:
        return self.razorpay_signature or self.signature

class VerifyPaymentResponse(BaseModel):
    status: str = "success"
    message: str = "Payment verified successfully"
    registration_id: Optional[str] = None
    order_id: Optional[str] = None
    payment_id: Optional[str] = None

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
