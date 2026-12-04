from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.notification import NotificationPreference, NotificationRecord
from app.services.notifier import send_twilio_sms

router = APIRouter(prefix="/notifications", tags=["notifications"])


class PreferencesUpdate(BaseModel):
    in_app_enabled: bool = True
    email_enabled: bool = False
    sms_enabled: bool = False
    email_recipient: str | None = None
    sms_recipient: str | None = None
    min_risk_threshold: float = Field(0.7, ge=0.0, le=1.0)


class TestSMSRequest(BaseModel):
    to_number: str = Field(..., min_length=5, max_length=32)


@router.get("")
def list_notifications(
    unread_only: bool = Query(False),
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
):
    query = db.query(NotificationRecord)
    if unread_only:
        query = query.filter(NotificationRecord.is_read.is_(False))
    rows = query.order_by(NotificationRecord.created_at.desc()).limit(limit).all()
    unread_count = db.query(NotificationRecord).filter(NotificationRecord.is_read.is_(False)).count()
    return {
        "notifications": [
            {
                "id": r.id,
                "channel": r.channel,
                "severity": r.severity,
                "title": r.title,
                "message": r.message,
                "source": r.source,
                "is_read": r.is_read,
                "delivery_status": r.delivery_status,
                "provider_message_id": r.provider_message_id,
                "error_detail": r.error_detail,
                "created_at": r.created_at.isoformat() if r.created_at else None,
            }
            for r in rows
        ],
        "unread_count": unread_count,
    }


@router.patch("/{notification_id}/read")
def mark_read(notification_id: int, db: Session = Depends(get_db)):
    rec = db.query(NotificationRecord).filter(NotificationRecord.id == notification_id).first()
    if not rec:
        raise HTTPException(status_code=404, detail="Notification not found")
    rec.is_read = True
    db.commit()
    return {"id": rec.id, "is_read": True}


@router.post("/read-all")
def mark_all_read(db: Session = Depends(get_db)):
    db.query(NotificationRecord).filter(NotificationRecord.is_read.is_(False)).update({"is_read": True})
    db.commit()
    return {"status": "ok"}


@router.get("/preferences")
def get_preferences(db: Session = Depends(get_db)):
    prefs = db.query(NotificationPreference).filter(NotificationPreference.user_id == 1).first()
    if not prefs:
        prefs = NotificationPreference(user_id=1)
        db.add(prefs)
        db.commit()
        db.refresh(prefs)
    return {
        "in_app_enabled": prefs.in_app_enabled,
        "email_enabled": prefs.email_enabled,
        "sms_enabled": prefs.sms_enabled,
        "email_recipient": prefs.email_recipient,
        "sms_recipient": prefs.sms_recipient,
        "min_risk_threshold": prefs.min_risk_threshold,
    }


@router.put("/preferences")
def update_preferences(payload: PreferencesUpdate, db: Session = Depends(get_db)):
    prefs = db.query(NotificationPreference).filter(NotificationPreference.user_id == 1).first()
    if not prefs:
        prefs = NotificationPreference(user_id=1)
        db.add(prefs)
    prefs.in_app_enabled = payload.in_app_enabled
    prefs.email_enabled = payload.email_enabled
    prefs.sms_enabled = payload.sms_enabled
    prefs.email_recipient = payload.email_recipient
    prefs.sms_recipient = payload.sms_recipient
    prefs.min_risk_threshold = payload.min_risk_threshold
    prefs.updated_at = datetime.now(timezone.utc)
    db.commit()
    return {"status": "updated"}


@router.post("/test-sms")
def test_sms_delivery(payload: TestSMSRequest, db: Session = Depends(get_db)):
    """Attempt real SMS delivery via Twilio. Never simulates success."""
    status, sid, err = send_twilio_sms(
        payload.to_number,
        "CyberKill: Real-time SMS alert verification test.",
    )
    rec = NotificationRecord(
        channel="sms",
        severity="LOW",
        title="SMS Delivery Test",
        message=f"Test SMS to {payload.to_number}",
        source="notification_settings",
        delivery_status=status,
        provider_message_id=sid,
        error_detail=err,
    )
    db.add(rec)
    db.commit()
    return {
        "delivery_status": status,
        "provider_message_id": sid,
        "error_detail": err,
    }
