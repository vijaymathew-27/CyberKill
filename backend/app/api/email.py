import json
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.intelligence.email.analyzer import analyze_email_content, parse_auth_headers
from app.models.email_report import EmailReport
from app.schemas.email import EmailAnalyzeRequest, EmailHeadersAnalyzeRequest

router = APIRouter(prefix="/email", tags=["email"])


@router.post("/analyze")
def analyze_email(payload: EmailAnalyzeRequest, db: Session = Depends(get_db)):
    result = analyze_email_content(
        raw_eml=payload.raw_eml,
        subject=payload.subject,
        sender=payload.sender,
        reply_to=payload.reply_to,
        body=payload.body,
        raw_headers=payload.raw_headers,
    )
    row = EmailReport(
        sender=result["sender"] or "unknown",
        sender_domain=result["sender_domain"],
        subject=result["subject"] or "(no subject)",
        classification=result["classification"],
        risk_score=result["risk_score"],
        report_json=json.dumps(result),
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return {"report_id": row.id, **result}


@router.post("/headers/analyze")
def analyze_headers(payload: EmailHeadersAnalyzeRequest):
    return parse_auth_headers(payload.raw_headers)


@router.get("/report/{report_id}")
def get_email_report(report_id: str, db: Session = Depends(get_db)):
    row = db.query(EmailReport).filter(EmailReport.id == report_id).first()
    if not row:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Email report not found",
        )
    return {"report_id": row.id, "created_at": row.created_at, **json.loads(row.report_json)}
