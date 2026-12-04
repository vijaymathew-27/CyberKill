from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.api.events import _serialize_event
from app.database.session import get_db
from app.models.threat_event import ThreatEvent

router = APIRouter(prefix="/map", tags=["map"])


@router.get("/events")
def get_map_events(
    category: str | None = Query(None, description="Filter by event_type"),
    severity: str | None = Query(None, description="LOW | MEDIUM | HIGH | CRITICAL"),
    country: str | None = Query(None, description="Filter by country"),
    data_state: str = Query("LIVE,HISTORICAL", description="Comma-separated: LIVE,HISTORICAL,TEST"),
    limit: int = Query(200, ge=1, le=500),
    db: Session = Depends(get_db),
):
    """Return geolocated threat events for the 3D Global Intelligence Map."""
    states = [s.strip().upper() for s in data_state.split(",") if s.strip()]
    query = db.query(ThreatEvent).filter(
        ThreatEvent.data_state.in_(states),
        ThreatEvent.latitude.isnot(None),
        ThreatEvent.longitude.isnot(None),
    )

    if category and category != "ALL":
        query = query.filter(ThreatEvent.event_type == category)
    if severity and severity != "ALL":
        query = query.filter(ThreatEvent.severity == severity.upper())
    if country and country != "ALL":
        query = query.filter(ThreatEvent.country == country)

    rows = query.order_by(ThreatEvent.created_at.desc()).limit(limit).all()
    countries = sorted({r.country for r in rows if r.country})
    return {
        "events": [_serialize_event(r) for r in rows],
        "count": len(rows),
        "countries": countries,
        "geo_disclaimer": "IP geolocation is approximate and never represents the exact physical location of a person or device.",
    }


@router.get("/events.geojson")
def get_map_events_geojson(
    data_state: str = Query("LIVE,HISTORICAL", description="Comma-separated: LIVE,HISTORICAL,TEST"),
    limit: int = Query(200, ge=1, le=500),
    db: Session = Depends(get_db),
):
    """Return verified geolocated events as an RFC 7946 GeoJSON FeatureCollection."""
    states = [s.strip().upper() for s in data_state.split(",") if s.strip()]
    rows = (
        db.query(ThreatEvent)
        .filter(
            ThreatEvent.data_state.in_(states),
            ThreatEvent.latitude.isnot(None),
            ThreatEvent.longitude.isnot(None),
        )
        .order_by(ThreatEvent.created_at.desc())
        .limit(limit)
        .all()
    )
    features = [
        {
            "type": "Feature",
            "geometry": {
                "type": "Point",
                "coordinates": [r.longitude, r.latitude],
            },
            "properties": {
                "id": r.id,
                "event_type": r.event_type,
                "data_state": r.data_state,
                "source": r.source,
                "ip_address": r.ip_address,
                "country": r.country,
                "region": r.region,
                "city": r.city,
                "threat_classification": r.threat_classification,
                "risk_score": r.risk_score,
                "severity": r.severity,
                "confidence_level": r.confidence_level,
                "created_at": r.created_at.isoformat() if r.created_at else None,
            },
        }
        for r in rows
    ]
    return {
        "type": "FeatureCollection",
        "features": features,
        "metadata": {
            "count": len(features),
            "geo_disclaimer": "IP geolocation is approximate and never represents an exact physical location.",
        },
    }
