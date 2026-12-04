from datetime import datetime, timezone

import httpx

from app.core.config import get_settings
from app.services.ipinfo_service import validate_public_ip


def query_abuseipdb(ip_str: str) -> dict:
    """Query AbuseIPDB v2 API for IP abuse confidence and report history."""
    ip = validate_public_ip(ip_str)
    api_key = get_settings().abuseipdb_api_key
    if not api_key:
        return {"provider": "abuseipdb", "status": "NOT_CONFIGURED", "error": "ABUSEIPDB_API_KEY is not set."}

    try:
        resp = httpx.get(
            "https://api.abuseipdb.com/api/v2/check",
            headers={"Key": api_key, "Accept": "application/json"},
            params={"ipAddress": ip, "maxAgeInDays": "90"},
            timeout=8.0,
        )
        if resp.status_code == 429:
            return {"provider": "abuseipdb", "status": "RATE_LIMITED", "error": "AbuseIPDB rate limit exceeded."}
        if resp.status_code in (401, 403):
            return {"provider": "abuseipdb", "status": "AUTH_FAILED", "error": "AbuseIPDB authentication failed."}
        if resp.status_code != 200:
            return {"provider": "abuseipdb", "status": "ERROR", "error": f"HTTP {resp.status_code}"}

        d = resp.json().get("data", {})
        return {
            "provider": "abuseipdb",
            "status": "OK",
            "ip_address": d.get("ipAddress", ip),
            "abuse_confidence_score": d.get("abuseConfidenceScore"),
            "total_reports": d.get("totalReports"),
            "last_reported_at": d.get("lastReportedAt"),
            "country_code": d.get("countryCode"),
            "isp": d.get("isp"),
            "usage_type": d.get("usageType"),
            "is_whitelisted": d.get("isWhitelisted"),
            "lookup_timestamp": datetime.now(timezone.utc).isoformat(),
        }
    except httpx.TimeoutException:
        return {"provider": "abuseipdb", "status": "TIMEOUT", "error": "AbuseIPDB request timed out."}
    except Exception as exc:
        return {"provider": "abuseipdb", "status": "ERROR", "error": str(exc)}
