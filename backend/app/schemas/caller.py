from datetime import datetime
from pydantic import BaseModel, Field


class CallerAnalyzeRequest(BaseModel):
    phone_number: str = Field(min_length=7, max_length=24)
    active_call_during_payment: bool = False


class CallerReportRequest(BaseModel):
    phone_number: str = Field(min_length=7, max_length=24)
    category: str = Field(min_length=2, max_length=64)
    description: str | None = Field(default=None, max_length=500)


class CallerReputationResponse(BaseModel):
    phone_number: str
    is_valid: bool
    caller_name: str | None
    category: str
    risk_score: float
    risk_level: str
    report_count: int
    provider: str
    is_demo: bool = True
    warning_message: str | None = None
    reasons: list[str]


class CallerReportResponse(BaseModel):
    id: str
    phone_number: str
    category: str
    description: str | None
    created_at: datetime
