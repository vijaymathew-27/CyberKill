from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.intelligence.caller.provider import MockCallerProvider, normalize_phone
from app.models.caller import CallerReport
from app.schemas.caller import (
    CallerAnalyzeRequest,
    CallerReportRequest,
    CallerReportResponse,
    CallerReputationResponse,
)

router = APIRouter(prefix="/caller", tags=["caller"])
_provider = MockCallerProvider()


def _build_reputation(
    phone_number: str,
    db: Session,
    active_call_during_payment: bool = False,
) -> CallerReputationResponse:
    lookup = _provider.lookup(phone_number)
    user_reports = (
        db.query(CallerReport)
        .filter(CallerReport.phone_number == lookup.phone_number)
        .all()
    )
    total_reports = lookup.synthetic_report_count + len(user_reports)
    score = lookup.base_risk_score
    reasons = list(lookup.reasons)

    if len(user_reports) > 0:
        score = min(score + min(len(user_reports) * 0.12, 0.35), 1.0)
        reasons.append(f"{len(user_reports)} user-submitted suspicious report(s) recorded")

    if active_call_during_payment and score >= 0.50:
        score = min(score + 0.10, 1.0)
        reasons.append("Active call correlated with an in-progress payment session")

    score = round(score, 3)
    if score >= 0.75:
        risk_level = "CRITICAL"
    elif score >= 0.50:
        risk_level = "HIGH"
    elif score >= 0.25:
        risk_level = "MODERATE"
    else:
        risk_level = "LOW"

    warning_message = None
    if risk_level in ("HIGH", "CRITICAL"):
        warning_message = (
            "You are attempting a payment while interacting with a caller reported as suspicious. "
            "Please verify the caller independently before proceeding."
        )

    return CallerReputationResponse(
        phone_number=lookup.phone_number,
        is_valid=lookup.is_valid,
        caller_name=lookup.caller_name,
        category=lookup.category,
        risk_score=score,
        risk_level=risk_level,
        report_count=total_reports,
        provider=lookup.provider,
        is_demo=lookup.is_demo,
        warning_message=warning_message,
        reasons=reasons,
    )


@router.post("/analyze", response_model=CallerReputationResponse)
def analyze_caller(
    payload: CallerAnalyzeRequest,
    db: Session = Depends(get_db),
) -> CallerReputationResponse:
    return _build_reputation(
        payload.phone_number,
        db,
        active_call_during_payment=payload.active_call_during_payment,
    )


@router.get("/reputation/{number}", response_model=CallerReputationResponse)
def get_caller_reputation(
    number: str,
    db: Session = Depends(get_db),
) -> CallerReputationResponse:
    return _build_reputation(number, db)


@router.post("/report", response_model=CallerReportResponse, status_code=status.HTTP_201_CREATED)
def report_caller(
    payload: CallerReportRequest,
    db: Session = Depends(get_db),
) -> CallerReportResponse:
    normalized, is_valid = normalize_phone(payload.phone_number)
    if not is_valid:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Invalid phone number format",
        )
    report = CallerReport(
        phone_number=normalized,
        category=payload.category,
        description=payload.description,
    )
    db.add(report)
    db.commit()
    db.refresh(report)
    return CallerReportResponse(
        id=report.id,
        phone_number=report.phone_number,
        category=report.category,
        description=report.description,
        created_at=report.created_at,
    )
