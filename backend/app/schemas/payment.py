from datetime import datetime
from pydantic import BaseModel, Field


class BehaviourSignals(BaseModel):
    """Privacy-preserving derived interaction features (no raw keystrokes/PINs/OTPs)."""

    session_duration_ms: int = Field(ge=0)
    amount_entry_ms: int = Field(ge=0)
    mean_typing_interval_ms: float = Field(ge=0)
    backspace_count: int = Field(ge=0)
    paste_count: int = Field(ge=0)
    pause_count: int = Field(ge=0)
    field_corrections: int = Field(ge=0)
    navigation_back_count: int = Field(ge=0, default=0)


class PaymentAssessRequest(BaseModel):
    session_id: str = Field(min_length=4, max_length=64)
    recipient_id: str = Field(min_length=2, max_length=64)
    recipient_name: str = Field(min_length=2, max_length=120)
    recipient_upi: str = Field(min_length=3, max_length=120)
    is_new_beneficiary: bool = False
    amount: float = Field(gt=0, le=10000000)
    currency: str = Field(default="INR", max_length=10)
    note: str | None = Field(default=None, max_length=255)
    behaviour: BehaviourSignals


class PaymentAssessResponse(BaseModel):
    risk_score: float
    behaviour_risk_score: float
    risk_level: str  # LOW, MODERATE, HIGH, CRITICAL
    decision: str
    reasons: list[str]
    is_simulation: bool = True


class PaymentSimulateResponse(BaseModel):
    id: str
    session_id: str
    recipient_name: str
    recipient_upi: str
    is_new_beneficiary: bool
    amount: float
    currency: str
    risk_score: float
    risk_level: str
    decision: str
    reasons: list[str]
    status: str
    created_at: datetime
    is_simulation: bool = True
