import json
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.intelligence.behaviour.service import evaluate_behaviour
from app.models.payment import BehaviourFeatureRecord, PaymentTransaction
from app.schemas.payment import (
    PaymentAssessRequest,
    PaymentAssessResponse,
    PaymentSimulateResponse,
)

router = APIRouter(prefix="/payment", tags=["payment"])


def _compute_payment_risk(payload: PaymentAssessRequest) -> PaymentAssessResponse:
    behaviour_eval = evaluate_behaviour(payload.behaviour)
    score = behaviour_eval.score * 0.55
    reasons = list(behaviour_eval.reasons)

    if payload.is_new_beneficiary:
        score += 0.20
        reasons.append("New beneficiary not in customer's trusted recipient list")

    if payload.amount >= 50000:
        score += 0.20
        reasons.append(f"High-value transfer ({payload.currency} {payload.amount:,.2f})")
    elif payload.amount >= 10000:
        score += 0.10
        reasons.append(f"Elevated transfer amount ({payload.currency} {payload.amount:,.2f})")

    score = round(min(score, 1.0), 3)

    if score >= 0.75:
        risk_level = "CRITICAL"
        decision = "RECOMMEND_BLOCK_AND_REVIEW"
    elif score >= 0.50:
        risk_level = "HIGH"
        decision = "STRONG_WARNING_COOLING_OFF"
    elif score >= 0.25:
        risk_level = "MODERATE"
        decision = "CONTEXTUAL_WARNING"
    else:
        risk_level = "LOW"
        decision = "ALLOW_WITH_MONITORING"

    if not reasons:
        reasons.append("Normal interaction cadence and known beneficiary pattern")

    return PaymentAssessResponse(
        risk_score=score,
        behaviour_risk_score=behaviour_eval.score,
        risk_level=risk_level,
        decision=decision,
        reasons=reasons,
        is_simulation=True,
    )


@router.post("/assess", response_model=PaymentAssessResponse)
def assess_payment(payload: PaymentAssessRequest) -> PaymentAssessResponse:
    """Assess simulated payment and behavioural risk without persisting a transaction."""
    return _compute_payment_risk(payload)


@router.post("/simulate", response_model=PaymentSimulateResponse)
def simulate_payment(
    payload: PaymentAssessRequest,
    db: Session = Depends(get_db),
) -> PaymentSimulateResponse:
    """Run risk assessment and persist a simulated payment + derived behavioural features."""
    assessment = _compute_payment_risk(payload)

    tx = PaymentTransaction(
        session_id=payload.session_id,
        recipient_id=payload.recipient_id,
        recipient_name=payload.recipient_name,
        recipient_upi=payload.recipient_upi,
        is_new_beneficiary=payload.is_new_beneficiary,
        amount=payload.amount,
        currency=payload.currency,
        note=payload.note,
        risk_score=assessment.risk_score,
        risk_level=assessment.risk_level,
        decision=assessment.decision,
        reasons_json=json.dumps(assessment.reasons),
        status="SIMULATED_COMPLETED",
    )
    db.add(tx)
    db.flush()

    bf = BehaviourFeatureRecord(
        transaction_id=tx.id,
        session_duration_ms=payload.behaviour.session_duration_ms,
        amount_entry_ms=payload.behaviour.amount_entry_ms,
        mean_typing_interval_ms=payload.behaviour.mean_typing_interval_ms,
        backspace_count=payload.behaviour.backspace_count,
        paste_count=payload.behaviour.paste_count,
        pause_count=payload.behaviour.pause_count,
        field_corrections=payload.behaviour.field_corrections,
        behaviour_risk_score=assessment.behaviour_risk_score,
    )
    db.add(bf)
    db.commit()
    db.refresh(tx)

    return PaymentSimulateResponse(
        id=tx.id,
        session_id=tx.session_id,
        recipient_name=tx.recipient_name,
        recipient_upi=tx.recipient_upi,
        is_new_beneficiary=tx.is_new_beneficiary,
        amount=tx.amount,
        currency=tx.currency,
        risk_score=tx.risk_score,
        risk_level=tx.risk_level,
        decision=tx.decision,
        reasons=assessment.reasons,
        status=tx.status,
        created_at=tx.created_at,
        is_simulation=True,
    )


@router.get("/history", response_model=list[PaymentSimulateResponse])
def payment_history(
    limit: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
) -> list[PaymentSimulateResponse]:
    """Return recent simulated payment transactions."""
    rows = (
        db.query(PaymentTransaction)
        .order_by(PaymentTransaction.created_at.desc())
        .limit(limit)
        .all()
    )
    return [
        PaymentSimulateResponse(
            id=r.id,
            session_id=r.session_id,
            recipient_name=r.recipient_name,
            recipient_upi=r.recipient_upi,
            is_new_beneficiary=r.is_new_beneficiary,
            amount=r.amount,
            currency=r.currency,
            risk_score=r.risk_score,
            risk_level=r.risk_level,
            decision=r.decision,
            reasons=json.loads(r.reasons_json),
            status=r.status,
            created_at=r.created_at,
            is_simulation=True,
        )
        for r in rows
    ]
