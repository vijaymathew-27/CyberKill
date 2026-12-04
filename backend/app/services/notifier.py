from datetime import datetime, timedelta, timezone
import smtplib
from email.message import EmailMessage

import httpx
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models.notification import NotificationPreference, NotificationRecord


def _is_duplicate_alert(db: Session, dedup_key: str, window_minutes: int = 10) -> bool:
    cutoff = datetime.now(timezone.utc) - timedelta(minutes=window_minutes)
    existing = (
        db.query(NotificationRecord)
        .filter(
            NotificationRecord.dedup_key == dedup_key,
            NotificationRecord.created_at >= cutoff,
        )
        .first()
    )
    return existing is not None


def send_twilio_sms(to_number: str, body: str) -> tuple[str, str | None, str | None]:
    """Send SMS via Twilio REST API. Returns (status, message_sid, error_detail)."""
    settings = get_settings()
    if not (settings.twilio_account_sid and settings.twilio_auth_token and settings.twilio_from_number):
        return (
            "NOT_CONFIGURED",
            None,
            "Missing TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, or TWILIO_FROM_NUMBER",
        )
    url = f"https://api.twilio.com/2010-04-01/Accounts/{settings.twilio_account_sid}/Messages.json"
    try:
        resp = httpx.post(
            url,
            data={"From": settings.twilio_from_number, "To": to_number, "Body": body},
            auth=(settings.twilio_account_sid, settings.twilio_auth_token),
            timeout=10.0,
        )
        data = resp.json()
        if resp.status_code in (200, 201):
            return ("DELIVERED", data.get("sid"), None)
        return ("FAILED", None, data.get("message", f"HTTP {resp.status_code}"))
    except Exception as exc:
        return ("FAILED", None, str(exc))


def send_smtp_email(to_email: str, subject: str, body: str) -> tuple[str, str | None]:
    """Send email via configured SMTP server. Returns (status, error_detail)."""
    settings = get_settings()
    if not (settings.smtp_host and settings.smtp_user and settings.smtp_password):
        return ("NOT_CONFIGURED", "Missing SMTP_HOST, SMTP_USER, or SMTP_PASSWORD")
    try:
        msg = EmailMessage()
        msg["Subject"] = subject
        msg["From"] = settings.smtp_from or settings.smtp_user
        msg["To"] = to_email
        msg.set_content(body)
        with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=10) as server:
            server.starttls()
            server.login(settings.smtp_user, settings.smtp_password)
            server.send_message(msg)
        return ("DELIVERED", None)
    except Exception as exc:
        return ("FAILED", str(exc))


def dispatch_alert(
    db: Session,
    *,
    severity: str,
    title: str,
    message: str,
    source: str,
    risk_score: float,
    dedup_key: str | None = None,
) -> list[NotificationRecord]:
    """Create in-app notification and dispatch to email/SMS if enabled & above threshold."""
    prefs = db.query(NotificationPreference).filter(NotificationPreference.user_id == 1).first()
    threshold = prefs.min_risk_threshold if prefs else 0.7
    if risk_score < threshold:
        return []

    if dedup_key and _is_duplicate_alert(db, dedup_key):
        return []

    created: list[NotificationRecord] = []

    if not prefs or prefs.in_app_enabled:
        rec = NotificationRecord(
            channel="in_app",
            severity=severity,
            title=title,
            message=message,
            source=source,
            delivery_status="DELIVERED",
            dedup_key=dedup_key,
        )
        db.add(rec)
        created.append(rec)

    if prefs and prefs.email_enabled and prefs.email_recipient:
        status, err = send_smtp_email(prefs.email_recipient, f"[CyberKill {severity}] {title}", message)
        rec = NotificationRecord(
            channel="email",
            severity=severity,
            title=title,
            message=message,
            source=source,
            delivery_status=status,
            error_detail=err,
            dedup_key=dedup_key,
        )
        db.add(rec)
        created.append(rec)

    if prefs and prefs.sms_enabled and prefs.sms_recipient:
        status, sid, err = send_twilio_sms(prefs.sms_recipient, f"CyberKill [{severity}]: {title} - {message[:100]}")
        rec = NotificationRecord(
            channel="sms",
            severity=severity,
            title=title,
            message=message,
            source=source,
            delivery_status=status,
            provider_message_id=sid,
            error_detail=err,
            dedup_key=dedup_key,
        )
        db.add(rec)
        created.append(rec)

    db.commit()
    return created
