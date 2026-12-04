import secrets
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.location_session import LocationShareSession
from app.models.threat_event import ThreatEvent
from app.services.event_bus import get_event_bus

router = APIRouter(prefix="/location-share", tags=["location-share"])


class CreateSessionRequest(BaseModel):
    label: str = Field("Authorized Verification Session", max_length=128)
    expires_in_minutes: int = Field(15, ge=5, le=60)


class LocationUpdateRequest(BaseModel):
    consent_granted: bool = Field(..., description="Must be True; recipient explicitly granted browser geolocation.")
    latitude: float = Field(..., ge=-90.0, le=90.0)
    longitude: float = Field(..., ge=-180.0, le=180.0)
    accuracy_meters: float | None = Field(None, ge=0.0)


def _check_expiry(sess: LocationShareSession, db: Session) -> LocationShareSession:
    now = datetime.now(timezone.utc)
    exp = sess.expires_at
    if exp.tzinfo is None:
        exp = exp.replace(tzinfo=timezone.utc)
    if exp <= now and sess.status not in ("STOPPED", "EXPIRED"):
        sess.status = "EXPIRED"
        db.commit()
    return sess


@router.post("/sessions")
def create_session(payload: CreateSessionRequest, db: Session = Depends(get_db)):
    token = secrets.token_urlsafe(24)
    expires_at = datetime.now(timezone.utc) + timedelta(minutes=payload.expires_in_minutes)
    sess = LocationShareSession(
        session_token=token,
        label=payload.label,
        status="PENDING",
        expires_at=expires_at,
    )
    db.add(sess)
    db.commit()
    db.refresh(sess)
    return {
        "session_token": sess.session_token,
        "label": sess.label,
        "status": sess.status,
        "expires_at": sess.expires_at.isoformat(),
        "share_path": f"/share-location/{sess.session_token}",
    }


@router.get("/sessions")
def list_sessions(db: Session = Depends(get_db)):
    rows = db.query(LocationShareSession).order_by(LocationShareSession.created_at.desc()).limit(30).all()
    results = []
    for r in rows:
        _check_expiry(r, db)
        results.append(
            {
                "session_token": r.session_token,
                "label": r.label,
                "status": r.status,
                "latitude": r.latitude,
                "longitude": r.longitude,
                "accuracy_meters": r.accuracy_meters,
                "last_updated_at": r.last_updated_at.isoformat() if r.last_updated_at else None,
                "expires_at": r.expires_at.isoformat(),
            }
        )
    return {"sessions": results}


@router.get("/sessions/{token}")
def get_session(token: str, db: Session = Depends(get_db)):
    sess = db.query(LocationShareSession).filter(LocationShareSession.session_token == token).first()
    if not sess:
        raise HTTPException(status_code=404, detail="Location sharing session not found")
    _check_expiry(sess, db)
    return {
        "session_token": sess.session_token,
        "label": sess.label,
        "status": sess.status,
        "latitude": sess.latitude,
        "longitude": sess.longitude,
        "accuracy_meters": sess.accuracy_meters,
        "last_updated_at": sess.last_updated_at.isoformat() if sess.last_updated_at else None,
        "expires_at": sess.expires_at.isoformat(),
    }


@router.post("/sessions/{token}/update")
async def update_location(token: str, payload: LocationUpdateRequest, db: Session = Depends(get_db)):
    if not payload.consent_granted:
        raise HTTPException(status_code=403, detail="Explicit recipient consent is required.")

    sess = db.query(LocationShareSession).filter(LocationShareSession.session_token == token).first()
    if not sess:
        raise HTTPException(status_code=404, detail="Session not found")
    _check_expiry(sess, db)
    if sess.status in ("STOPPED", "EXPIRED"):
        raise HTTPException(status_code=400, detail=f"Session is {sess.status}")

    now = datetime.now(timezone.utc)
    sess.status = "ACTIVE"
    sess.latitude = payload.latitude
    sess.longitude = payload.longitude
    sess.accuracy_meters = payload.accuracy_meters
    sess.last_updated_at = now

    ev = ThreatEvent(
        event_type="location_share",
        data_state="LIVE",
        source="consent_geolocation",
        latitude=payload.latitude,
        longitude=payload.longitude,
        threat_classification="CONSENT_LOCATION_SHARE",
        risk_score=0.1,
        severity="LOW",
        confidence_level=0.95,
        summary=f"Consent-based location update for '{sess.label}' (accuracy: {payload.accuracy_meters or 'N/A'}m)",
    )
    db.add(ev)
    db.commit()
    db.refresh(ev)

    await get_event_bus().publish(
        "threat_event",
        {
            "id": ev.id,
            "event_type": ev.event_type,
            "data_state": ev.data_state,
            "source": ev.source,
            "latitude": ev.latitude,
            "longitude": ev.longitude,
            "threat_classification": ev.threat_classification,
            "risk_score": ev.risk_score,
            "severity": ev.severity,
            "confidence_level": ev.confidence_level,
            "summary": ev.summary,
            "created_at": ev.created_at.isoformat() if ev.created_at else None,
        },
    )
    return {"status": sess.status, "last_updated_at": now.isoformat()}


@router.post("/sessions/{token}/stop")
def stop_session(token: str, db: Session = Depends(get_db)):
    sess = db.query(LocationShareSession).filter(LocationShareSession.session_token == token).first()
    if not sess:
        raise HTTPException(status_code=404, detail="Session not found")
    sess.status = "STOPPED"
    db.commit()
    return {"status": "STOPPED"}
