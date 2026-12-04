import json

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.threat_event import ThreatEvent
from app.services.event_bus import get_event_bus
from app.services.ip_geolocation import lookup_ip_geolocation

router = APIRouter(prefix="/ip", tags=["ip-geolocation"])


class IPGeolocateRequest(BaseModel):
    ip_address: str = Field(..., min_length=3, max_length=64)


@router.post("/geolocate")
async def geolocate_ip(payload: IPGeolocateRequest, db: Session = Depends(get_db)):
    """Validate IP, query real geolocation provider, store result, and broadcast to map."""
    try:
        geo = lookup_ip_geolocation(payload.ip_address, db)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Geolocation provider error: {exc}") from exc

    if not geo.get("cached"):
        risk_score = 0.65 if geo.get("is_vpn_or_proxy") else 0.35 if geo.get("is_hosting") else 0.15
        severity = "HIGH" if risk_score >= 0.65 else "LOW"
        ev = ThreatEvent(
            event_type="ip_intel",
            data_state="LIVE",
            source=geo["source"],
            ip_address=geo["ip_address"],
            latitude=geo["latitude"],
            longitude=geo["longitude"],
            country=geo["country"],
            region=geo["region"],
            city=geo["city"],
            isp=geo["isp"],
            asn=geo["asn"],
            is_vpn_or_proxy=geo["is_vpn_or_proxy"],
            is_hosting=geo["is_hosting"],
            threat_classification="IP_GEOLOCATION_LOOKUP",
            risk_score=risk_score,
            severity=severity,
            confidence_level=0.75,
            summary=f"IP {geo['ip_address']} geolocated to {geo.get('city') or 'Unknown'}, {geo.get('country') or 'Unknown'} via {geo['source']}",
            metadata_json=json.dumps(geo),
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
                "threat_classification": ev.threat_classification,
                "risk_score": ev.risk_score,
                "severity": ev.severity,
                "confidence_level": ev.confidence_level,
                "summary": ev.summary,
                "created_at": ev.created_at.isoformat() if ev.created_at else None,
            },
        )

    return geo
