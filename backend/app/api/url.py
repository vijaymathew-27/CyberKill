import json
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.intelligence.website.analyzer import analyze_url_safety
from app.models.url_report import URLReport
from app.schemas.url import URLAnalyzeRequest

router = APIRouter(prefix="/url", tags=["website"])


@router.post("/analyze")
def analyze_url(payload: URLAnalyzeRequest, db: Session = Depends(get_db)):
    result = analyze_url_safety(payload.url)
    row = URLReport(
        submitted_url=result["submitted_url"],
        domain=result["domain"],
        classification=result["classification"],
        risk_score=result["risk_score"],
        report_json=json.dumps(result),
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return {"report_id": row.id, **result}


@router.get("/report/{report_id}")
def get_url_report(report_id: str, db: Session = Depends(get_db)):
    row = db.query(URLReport).filter(URLReport.id == report_id).first()
    if not row:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="URL report not found",
        )
    return {"report_id": row.id, "created_at": row.created_at, **json.loads(row.report_json)}
