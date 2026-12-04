import json
import re
from fastapi import APIRouter, Depends, Form, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.sms_event import SMSEvent
from app.models.threat_event import ThreatEvent
from app.services.event_bus import get_event_bus
from app.services.notifier import dispatch_alert

router = APIRouter(prefix="/sms", tags=["sms"])

URL_REGEX = re.compile(r"https?://[^\s<>\"']+", re.IGNORECASE)
PHISHING_PATTERNS = [
    ("urgency_action", re.compile(r"\b(urgent|immediately|suspended|locked|verify now|act now|24 hours)\b", re.I)),
    ("credential_request", re.compile(r"\b(otp|pin|password|cvv|ssn|login|verify account|kyc)\b", re.I)),
    ("financial_lure", re.compile(r"\b(prize|winner|refund|tax|bank|transfer|crypto|reward)\b", re.I)),
    ("shortened_link", re.compile(r"https?://(bit\.ly|tinyurl\.com|t\.co|goo\.gl|rb\.gy|cutt\.ly)/", re.I)),
]


class SMSAnalyzeRequest(BaseModel):
    sender_id: str = Field(..., min_length=1, max_length=64)
    message_text: str = Field("", max_length=2000)
    authorized_content_scan: bool = Field(
        False,
        description="Must be True to authorize scanning of message text.",
    )
    data_state: str = Field("LIVE", description="LIVE | HISTORICAL | TEST")


def _analyze_sms_payload(sender_id: str, message_text: str, authorized: bool) -> dict:
    if not authorized:
        return {
            "risk_score": 0.15,
            "risk_level": "LOW",
            "phishing_patterns": [],
            "suspicious_urls": [],
            "explanation": "Content scan not authorized by user; only sender identifier metadata was recorded.",
        }

    urls = URL_REGEX.findall(message_text)
    matched_patterns = [name for name, pat in PHISHING_PATTERNS if pat.search(message_text)]

    score = 0.05
    if matched_patterns:
        score += min(0.55, 0.2 * len(matched_patterns))
    if urls:
        score += min(0.35, 0.2 * len(urls))
    if any(c.isdigit() for c in sender_id) and len(sender_id) <= 6:
        score += 0.1

    score = round(min(1.0, score), 2)
    if score >= 0.8:
        level = "CRITICAL"
    elif score >= 0.6:
        level = "HIGH"
    elif score >= 0.35:
        level = "MEDIUM"
    else:
        level = "LOW"

    reasons = []
    if matched_patterns:
        reasons.append(f"Detected patterns: {', '.join(matched_patterns)}")
    if urls:
        reasons.append(f"Extracted {len(urls)} URL(s) for threat inspection")
    if not reasons:
        reasons.append("No known phishing indicators detected in authorized scan")

    return {
        "risk_score": score,
        "risk_level": level,
        "phishing_patterns": matched_patterns,
        "suspicious_urls": urls,
        "explanation": "; ".join(reasons),
    }


@router.post("/analyze")
async def analyze_sms(payload: SMSAnalyzeRequest, db: Session = Depends(get_db)):
    """Analyze an SMS message when explicitly authorized by the user."""
    analysis = _analyze_sms_payload(
        payload.sender_id,
        payload.message_text,
        payload.authorized_content_scan,
    )
    data_state = payload.data_state.upper() if payload.data_state.upper() in {"LIVE", "HISTORICAL", "TEST"} else "LIVE"

    sms_rec = SMSEvent(
        sender_id=payload.sender_id,
        message_preview=payload.message_text[:200] if payload.authorized_content_scan else "[REDACTED - NO CONTENT CONSENT]",
        authorized_content_scan=payload.authorized_content_scan,
        risk_score=analysis["risk_score"],
        risk_level=analysis["risk_level"],
        phishing_patterns=json.dumps(analysis["phishing_patterns"]),
        suspicious_urls=json.dumps(analysis["suspicious_urls"]),
        explanation=analysis["explanation"],
        provider="user_submission",
        data_state=data_state,
    )
    db.add(sms_rec)

    threat_ev = ThreatEvent(
        event_type="sms_threat",
        data_state=data_state,
        source="sms_intelligence",
        threat_classification=f"SMS_{analysis['risk_level']}_RISK",
        risk_score=analysis["risk_score"],
        severity=analysis["risk_level"],
        confidence_level=0.8 if payload.authorized_content_scan else 0.3,
        summary=f"SMS from {payload.sender_id}: {analysis['explanation']}",
        metadata_json=json.dumps({"sender_id": payload.sender_id, "urls": analysis["suspicious_urls"]}),
    )
    db.add(threat_ev)
    db.commit()
    db.refresh(sms_rec)

    await get_event_bus().publish(
        "threat_event",
        {
            "id": threat_ev.id,
            "event_type": "sms_threat",
            "data_state": data_state,
            "source": "sms_intelligence",
            "threat_classification": threat_ev.threat_classification,
            "risk_score": threat_ev.risk_score,
            "severity": threat_ev.severity,
            "summary": threat_ev.summary,
            "created_at": threat_ev.created_at.isoformat() if threat_ev.created_at else None,
        },
    )

    if data_state != "TEST":
        dispatch_alert(
            db,
            severity=analysis["risk_level"],
            title=f"SMS Threat ({analysis['risk_level']}) from {payload.sender_id}",
            message=analysis["explanation"],
            source="sms_intelligence",
            risk_score=analysis["risk_score"],
            dedup_key=f"sms:{payload.sender_id}:{analysis['risk_level']}",
        )

    return {
        "id": sms_rec.id,
        "sender_id": sms_rec.sender_id,
        "authorized_content_scan": sms_rec.authorized_content_scan,
        "risk_score": sms_rec.risk_score,
        "risk_level": sms_rec.risk_level,
        "phishing_patterns": analysis["phishing_patterns"],
        "suspicious_urls": analysis["suspicious_urls"],
        "explanation": sms_rec.explanation,
        "data_state": sms_rec.data_state,
        "created_at": sms_rec.created_at.isoformat() if sms_rec.created_at else None,
    }


@router.post("/webhook/twilio")
async def twilio_sms_webhook(
    From: str = Form(...),
    Body: str = Form(""),
    MessageSid: str = Form(""),
    db: Session = Depends(get_db),
):
    """Official Twilio incoming SMS webhook endpoint."""
    if not From:
        raise HTTPException(status_code=400, detail="Missing From parameter")

    analysis = _analyze_sms_payload(From, Body, True)
    sms_rec = SMSEvent(
        sender_id=From,
        message_preview=Body[:200],
        authorized_content_scan=True,
        risk_score=analysis["risk_score"],
        risk_level=analysis["risk_level"],
        phishing_patterns=json.dumps(analysis["phishing_patterns"]),
        suspicious_urls=json.dumps(analysis["suspicious_urls"]),
        explanation=analysis["explanation"],
        provider="twilio_webhook",
        provider_message_sid=MessageSid or None,
        data_state="LIVE",
    )
    db.add(sms_rec)
    db.commit()
    db.refresh(sms_rec)
    return {"status": "received", "id": sms_rec.id, "risk_level": sms_rec.risk_level}


@router.get("/events")
def list_sms_events(
    data_state: str = Query("LIVE,HISTORICAL"),
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
):
    states = [s.strip().upper() for s in data_state.split(",") if s.strip()]
    rows = (
        db.query(SMSEvent)
        .filter(SMSEvent.data_state.in_(states))
        .order_by(SMSEvent.created_at.desc())
        .limit(limit)
        .all()
    )
    return {
        "events": [
            {
                "id": r.id,
                "sender_id": r.sender_id,
                "message_preview": r.message_preview,
                "authorized_content_scan": r.authorized_content_scan,
                "risk_score": r.risk_score,
                "risk_level": r.risk_level,
                "phishing_patterns": json.loads(r.phishing_patterns or "[]"),
                "suspicious_urls": json.loads(r.suspicious_urls or "[]"),
                "explanation": r.explanation,
                "provider": r.provider,
                "provider_message_sid": r.provider_message_sid,
                "data_state": r.data_state,
                "created_at": r.created_at.isoformat() if r.created_at else None,
            }
            for r in rows
        ],
        "count": len(rows),
    }
