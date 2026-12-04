import asyncio
import hashlib
import json
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, Query
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.threat_event import ThreatEvent
from app.services.event_bus import get_event_bus
from app.services.notifier import dispatch_alert

router = APIRouter(prefix="/events", tags=["events"])


class EventIngestRequest(BaseModel):
    event_type: str = Field(..., description="ip_intel | email_phishing | sms_threat | caller_reputation | network_event | url_threat")
    data_state: str = Field("LIVE", description="LIVE | HISTORICAL | TEST")
    source: str = Field("api_ingest")
    ip_address: str | None = None
    latitude: float | None = None
    longitude: float | None = None
    country: str | None = None
    region: str | None = None
    city: str | None = None
    isp: str | None = None
    asn: str | None = None
    is_vpn_or_proxy: bool = False
    is_hosting: bool = False
    dest_latitude: float | None = None
    dest_longitude: float | None = None
    dest_label: str | None = None
    threat_classification: str = "SUSPICIOUS_ACTIVITY"
    risk_score: float = Field(0.5, ge=0.0, le=1.0)
    confidence_level: float = Field(0.75, ge=0.0, le=1.0)
    summary: str = ""
    metadata: dict = Field(default_factory=dict)


def _score_to_severity(score: float) -> str:
    if score >= 0.85:
        return "CRITICAL"
    if score >= 0.65:
        return "HIGH"
    if score >= 0.4:
        return "MEDIUM"
    return "LOW"


def _serialize_event(ev: ThreatEvent) -> dict:
    return {
        "id": ev.id,
        "event_type": ev.event_type,
        "data_state": ev.data_state,
        "source": ev.source,
        "ip_address": ev.ip_address,
        "latitude": ev.latitude,
        "longitude": ev.longitude,
        "country": ev.country,
        "region": ev.region,
        "city": ev.city,
        "isp": ev.isp,
        "asn": ev.asn,
        "is_vpn_or_proxy": ev.is_vpn_or_proxy,
        "is_hosting": ev.is_hosting,
        "dest_latitude": ev.dest_latitude,
        "dest_longitude": ev.dest_longitude,
        "dest_label": ev.dest_label,
        "threat_classification": ev.threat_classification,
        "risk_score": ev.risk_score,
        "severity": ev.severity,
        "confidence_level": ev.confidence_level,
        "summary": ev.summary,
        "metadata": json.loads(ev.metadata_json or "{}"),
        "created_at": ev.created_at.isoformat() if ev.created_at else None,
    }


@router.get("/stream")
async def stream_events():
    """Server-Sent Events (SSE) stream for real-time threat intelligence updates."""
    bus = get_event_bus()
    queue = bus.subscribe()

    async def event_generator():
        try:
            yield f"event: connected\ndata: {json.dumps({'status': 'connected', 'timestamp': datetime.now(timezone.utc).isoformat()})}\n\n"
            while True:
                try:
                    msg = await asyncio.wait_for(queue.get(), timeout=20.0)
                    yield msg
                except asyncio.TimeoutError:
                    yield f"event: heartbeat\ndata: {json.dumps({'timestamp': datetime.now(timezone.utc).isoformat()})}\n\n"
        finally:
            bus.unsubscribe(queue)

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@router.post("/ingest")
async def ingest_event(payload: EventIngestRequest, db: Session = Depends(get_db)):
    """Ingest, deduplicate, store, broadcast, and alert on a security event."""
    data_state = payload.data_state.upper()
    if data_state not in {"LIVE", "HISTORICAL", "TEST"}:
        data_state = "LIVE"

    raw_key = f"{payload.event_type}:{data_state}:{payload.source}:{payload.ip_address}:{payload.threat_classification}:{payload.summary[:80]}"
    dedup_hash = hashlib.sha256(raw_key.encode()).hexdigest()[:32]

    severity = _score_to_severity(payload.risk_score)
    ev = ThreatEvent(
        event_type=payload.event_type,
        data_state=data_state,
        source=payload.source,
        ip_address=payload.ip_address,
        latitude=payload.latitude,
        longitude=payload.longitude,
        country=payload.country,
        region=payload.region,
        city=payload.city,
        isp=payload.isp,
        asn=payload.asn,
        is_vpn_or_proxy=payload.is_vpn_or_proxy,
        is_hosting=payload.is_hosting,
        dest_latitude=payload.dest_latitude,
        dest_longitude=payload.dest_longitude,
        dest_label=payload.dest_label,
        threat_classification=payload.threat_classification,
        risk_score=payload.risk_score,
        severity=severity,
        confidence_level=payload.confidence_level,
        summary=payload.summary,
        metadata_json=json.dumps(payload.metadata),
        dedup_hash=dedup_hash,
    )
    db.add(ev)
    db.commit()
    db.refresh(ev)

    serialized = _serialize_event(ev)
    await get_event_bus().publish("threat_event", serialized)

    if data_state != "TEST":
        dispatch_alert(
            db,
            severity=severity,
            title=f"{payload.threat_classification} ({payload.event_type})",
            message=payload.summary or f"Risk score {payload.risk_score:.2f} from {payload.source}",
            source=payload.source,
            risk_score=payload.risk_score,
            dedup_key=dedup_hash,
        )

    return serialized


@router.get("/recent")
def recent_events(
    data_state: str = Query("LIVE,HISTORICAL", description="Comma-separated: LIVE,HISTORICAL,TEST"),
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
):
    states = [s.strip().upper() for s in data_state.split(",") if s.strip()]
    rows = (
        db.query(ThreatEvent)
        .filter(ThreatEvent.data_state.in_(states))
        .order_by(ThreatEvent.created_at.desc())
        .limit(limit)
        .all()
    )
    return {"events": [_serialize_event(r) for r in rows], "count": len(rows)}
