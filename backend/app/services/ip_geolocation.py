import ipaddress
import json
from datetime import datetime, timedelta, timezone

import httpx
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models.threat_event import ThreatEvent


def validate_public_ip(ip_str: str) -> str:
    """Validate IP address and ensure it is not private/loopback/reserved."""
    addr = ipaddress.ip_address(ip_str.strip())
    if addr.is_private or addr.is_loopback or addr.is_reserved or addr.is_multicast:
        raise ValueError(f"IP address {ip_str} is private/reserved and cannot be geolocated.")
    return str(addr)


def lookup_ip_geolocation(ip_str: str, db: Session) -> dict:
    """Query configured IP geolocation provider, cache in DB, and never invent coordinates."""
    ip = validate_public_ip(ip_str)
    settings = get_settings()

    # Check 24h cache in ThreatEvent
    cutoff = datetime.now(timezone.utc) - timedelta(hours=24)
    cached = (
        db.query(ThreatEvent)
        .filter(
            ThreatEvent.ip_address == ip,
            ThreatEvent.event_type == "ip_intel",
            ThreatEvent.created_at >= cutoff,
        )
        .order_by(ThreatEvent.created_at.desc())
        .first()
    )
    if cached:
        return {
            "ip_address": cached.ip_address,
            "country": cached.country,
            "region": cached.region,
            "city": cached.city,
            "latitude": cached.latitude,
            "longitude": cached.longitude,
            "isp": cached.isp,
            "asn": cached.asn,
            "is_vpn_or_proxy": cached.is_vpn_or_proxy,
            "is_hosting": cached.is_hosting,
            "source": cached.source,
            "cached": True,
            "lookup_timestamp": cached.created_at.isoformat() if cached.created_at else None,
            "limitations": "IP geolocation is approximate and never represents an exact physical address.",
        }

    lat = None
    lon = None
    country = None
    region = None
    city = None
    isp = None
    asn = None
    is_vpn = False
    is_hosting = False
    source = "none"

    if settings.ipinfo_token:
        source = "ipinfo.io"
        resp = httpx.get(
            f"https://ipinfo.io/{ip}/json",
            params={"token": settings.ipinfo_token},
            timeout=8.0,
        )
        if resp.status_code == 200:
            data = resp.json()
            country = data.get("country")
            region = data.get("region")
            city = data.get("city")
            org = data.get("org", "")
            if org.startswith("AS"):
                parts = org.split(" ", 1)
                asn = parts[0]
                isp = parts[1] if len(parts) > 1 else org
            else:
                isp = org or None
            loc = data.get("loc")
            if loc and "," in loc:
                lat_s, lon_s = loc.split(",", 1)
                lat, lon = float(lat_s), float(lon_s)
    else:
        # Live fallback to ip-api.com (no key required for non-commercial lookup)
        source = "ip-api.com"
        resp = httpx.get(
            f"http://ip-api.com/json/{ip}",
            params={"fields": "status,message,country,regionName,city,lat,lon,isp,as,proxy,hosting"},
            timeout=8.0,
        )
        if resp.status_code == 200:
            data = resp.json()
            if data.get("status") == "success":
                country = data.get("country")
                region = data.get("regionName")
                city = data.get("city")
                lat = data.get("lat")
                lon = data.get("lon")
                isp = data.get("isp")
                asn = data.get("as", "").split(" ")[0] if data.get("as") else None
                is_vpn = bool(data.get("proxy", False))
                is_hosting = bool(data.get("hosting", False))

    return {
        "ip_address": ip,
        "country": country,
        "region": region,
        "city": city,
        "latitude": lat,
        "longitude": lon,
        "isp": isp,
        "asn": asn,
        "is_vpn_or_proxy": is_vpn,
        "is_hosting": is_hosting,
        "source": source,
        "cached": False,
        "lookup_timestamp": datetime.now(timezone.utc).isoformat(),
        "limitations": "IP geolocation is approximate and never represents an exact physical address.",
    }
