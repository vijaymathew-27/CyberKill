import ipaddress
from datetime import datetime, timezone

import httpx

from app.core.config import get_settings


def validate_public_ip(ip_str: str) -> str:
    addr = ipaddress.ip_address(ip_str.strip())
    if addr.is_private or addr.is_loopback or addr.is_reserved or addr.is_multicast:
        raise ValueError(f"IP address {ip_str} is private or reserved.")
    return str(addr)


def query_ipinfo(ip_str: str) -> dict:
    """Query IPinfo official API for approximate geolocation and network metadata."""
    ip = validate_public_ip(ip_str)
    token = get_settings().ipinfo_token
    if not token:
        return {"provider": "ipinfo", "status": "NOT_CONFIGURED", "error": "IPINFO_TOKEN is not set."}

    try:
        resp = httpx.get(
            f"https://ipinfo.io/{ip}/json",
            params={"token": token},
            timeout=8.0,
        )
        if resp.status_code == 429:
            return {"provider": "ipinfo", "status": "RATE_LIMITED", "error": "IPinfo rate limit exceeded."}
        if resp.status_code in (401, 403):
            return {"provider": "ipinfo", "status": "AUTH_FAILED", "error": "IPinfo authentication failed."}
        if resp.status_code != 200:
            return {"provider": "ipinfo", "status": "ERROR", "error": f"HTTP {resp.status_code}"}

        data = resp.json()
        lat, lon = None, None
        loc = data.get("loc")
        if loc and "," in loc:
            lat_s, lon_s = loc.split(",", 1)
            lat, lon = float(lat_s), float(lon_s)

        org = data.get("org", "")
        asn = org.split(" ", 1)[0] if org.startswith("AS") else None
        isp = org.split(" ", 1)[1] if org.startswith("AS") and " " in org else (org or None)

        return {
            "provider": "ipinfo",
            "status": "OK",
            "ip_address": data.get("ip", ip),
            "city": data.get("city"),
            "region": data.get("region"),
            "country": data.get("country"),
            "latitude": lat,
            "longitude": lon,
            "isp": isp,
            "asn": asn,
            "timezone": data.get("timezone"),
            "lookup_timestamp": datetime.now(timezone.utc).isoformat(),
            "limitations": "IP geolocation is approximate and never represents an exact physical location.",
        }
    except httpx.TimeoutException:
        return {"provider": "ipinfo", "status": "TIMEOUT", "error": "IPinfo request timed out."}
    except Exception as exc:
        return {"provider": "ipinfo", "status": "ERROR", "error": str(exc)}
