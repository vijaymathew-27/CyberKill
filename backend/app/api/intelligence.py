import json
from typing import Any
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.fusion.engine import run_unified_assessment
from app.models.incident import IncidentReport

router = APIRouter(prefix="/intelligence", tags=["unified-intelligence"])


class UnifiedAssessRequest(BaseModel):
    behaviour: dict[str, Any] | None = None
    recipient_account_id: str | None = None
    caller_number: str | None = None
    email: dict[str, Any] | None = None
    url: str | None = None
    ip_address: str | None = None
    device: dict[str, Any] | None = None


class IncidentUpdateRequest(BaseModel):
    status: str | None = None
    note: str | None = None


@router.post("/correlate")
def correlate_intelligence(payload: UnifiedAssessRequest):
    """Run two-stage cross-module correlation without persisting an incident."""
    return run_unified_assessment(payload.model_dump(exclude_none=True))


@router.post("/assess")
def assess_and_store_incident(
    payload: UnifiedAssessRequest,
    db: Session = Depends(get_db),
):
    """Run unified risk assessment and persist an explainable incident report."""
    result = run_unified_assessment(payload.model_dump(exclude_none=True))
    row = IncidentReport(
        risk_level=result["risk_level"],
        combined_risk_score=result["combined_risk_score"],
        decision=result["decision"],
        status="OPEN",
        notes_json="[]",
        report_json=json.dumps(result),
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return {"incident_id": row.id, "status": row.status, "created_at": row.created_at, **result}


@router.get("/report/{incident_id}")
def get_incident_report(incident_id: str, db: Session = Depends(get_db)):
    row = db.query(IncidentReport).filter(IncidentReport.id == incident_id).first()
    if not row:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Incident report not found",
        )
    return {
        "incident_id": row.id,
        "status": row.status,
        "notes": json.loads(row.notes_json),
        "created_at": row.created_at,
        **json.loads(row.report_json),
    }


@router.get("/incidents")
def list_incidents(db: Session = Depends(get_db)):
    rows = db.query(IncidentReport).order_by(IncidentReport.created_at.desc()).limit(50).all()
    return [
        {
            "incident_id": r.id,
            "risk_level": r.risk_level,
            "combined_risk_score": r.combined_risk_score,
            "decision": r.decision,
            "status": r.status,
            "created_at": r.created_at,
        }
        for r in rows
    ]


@router.patch("/report/{incident_id}")
def update_incident(
    incident_id: str,
    payload: IncidentUpdateRequest,
    db: Session = Depends(get_db),
):
    row = db.query(IncidentReport).filter(IncidentReport.id == incident_id).first()
    if not row:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Incident report not found",
        )
    if payload.status in ("OPEN", "IN_REVIEW", "RESOLVED"):
        row.status = payload.status
    notes = json.loads(row.notes_json)
    if payload.note and payload.note.strip():
        notes.append(payload.note.strip())
        row.notes_json = json.dumps(notes)
    db.commit()
    db.refresh(row)
    return {
        "incident_id": row.id,
        "status": row.status,
        "notes": notes,
    }
