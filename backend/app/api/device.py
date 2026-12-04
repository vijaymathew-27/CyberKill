import json
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.intelligence.device.analyzer import analyze_device_indicators
from app.models.device_report import DeviceReport
from app.schemas.device import DeviceAnalyzeRequest

router = APIRouter(prefix="/device", tags=["device"])


@router.post("/analyze")
def analyze_device(payload: DeviceAnalyzeRequest, db: Session = Depends(get_db)):
    result = analyze_device_indicators(
        remote_apps_installed=payload.remote_apps_installed,
        active_remote_session=payload.active_remote_session,
        screen_sharing_active=payload.screen_sharing_active,
        accessibility_service_enabled=payload.accessibility_service_enabled,
        screen_overlay_active=payload.screen_overlay_active,
        during_payment_session=payload.during_payment_session,
    )
    row = DeviceReport(
        risk_level=result["risk_level"],
        risk_score=result["risk_score"],
        report_json=json.dumps(result),
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return {"report_id": row.id, **result}


@router.get("/report/{report_id}")
def get_device_report(report_id: str, db: Session = Depends(get_db)):
    row = db.query(DeviceReport).filter(DeviceReport.id == report_id).first()
    if not row:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Device report not found",
        )
    return {"report_id": row.id, "created_at": row.created_at, **json.loads(row.report_json)}
