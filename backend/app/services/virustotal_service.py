import base64
from datetime import datetime, timezone

import httpx

from app.core.config import get_settings
from app.services.ipinfo_service import validate_public_ip


def _vt_headers() -> dict[str, str] | None:
    key = get_settings().virustotal_api_key
    if not key:
        return None
    return {"x-apikey": key, "Accept": "application/json"}


def _handle_vt_response(resp: httpx.Response, resource: str) -> dict:
    if resp.status_code == 429:
        return {"provider": "virustotal", "status": "RATE_LIMITED", "error": "VirusTotal rate limit exceeded."}
    if resp.status_code in (401, 403):
        return {"provider": "virustotal", "status": "AUTH_FAILED", "error": "VirusTotal authentication failed."}
    if resp.status_code == 404:
        return {
            "provider": "virustotal",
            "status": "NO_REPORT",
            "resource": resource,
            "message": "No existing VirusTotal report found; absence of a report does not guarantee safety.",
            "lookup_timestamp": datetime.now(timezone.utc).isoformat(),
        }
    if resp.status_code != 200:
        return {"provider": "virustotal", "status": "ERROR", "error": f"HTTP {resp.status_code}"}

    attrs = resp.json().get("data", {}).get("attributes", {})
    return {
        "provider": "virustotal",
        "status": "OK",
        "resource": resource,
        "last_analysis_stats": attrs.get("last_analysis_stats", {}),
        "reputation": attrs.get("reputation"),
        "lookup_timestamp": datetime.now(timezone.utc).isoformat(),
    }


def query_virustotal_ip(ip_str: str) -> dict:
    ip = validate_public_ip(ip_str)
    headers = _vt_headers()
    if not headers:
        return {"provider": "virustotal", "status": "NOT_CONFIGURED", "error": "VIRUSTOTAL_API_KEY is not set."}
    try:
        resp = httpx.get(f"https://www.virustotal.com/api/v3/ip_addresses/{ip}", headers=headers, timeout=10.0)
        return _handle_vt_response(resp, ip)
    except httpx.TimeoutException:
        return {"provider": "virustotal", "status": "TIMEOUT", "error": "VirusTotal request timed out."}
    except Exception as exc:
        return {"provider": "virustotal", "status": "ERROR", "error": str(exc)}


def query_virustotal_domain(domain: str) -> dict:
    headers = _vt_headers()
    if not headers:
        return {"provider": "virustotal", "status": "NOT_CONFIGURED", "error": "VIRUSTOTAL_API_KEY is not set."}
    try:
        resp = httpx.get(f"https://www.virustotal.com/api/v3/domains/{domain.strip()}", headers=headers, timeout=10.0)
        return _handle_vt_response(resp, domain.strip())
    except httpx.TimeoutException:
        return {"provider": "virustotal", "status": "TIMEOUT", "error": "VirusTotal request timed out."}
    except Exception as exc:
        return {"provider": "virustotal", "status": "ERROR", "error": str(exc)}


def query_virustotal_url(url: str) -> dict:
    headers = _vt_headers()
    if not headers:
        return {"provider": "virustotal", "status": "NOT_CONFIGURED", "error": "VIRUSTOTAL_API_KEY is not set."}
    try:
        url_id = base64.urlsafe_b64encode(url.strip().encode()).decode().rstrip("=")
        resp = httpx.get(f"https://www.virustotal.com/api/v3/urls/{url_id}", headers=headers, timeout=10.0)
        return _handle_vt_response(resp, url.strip())
    except httpx.TimeoutException:
        return {"provider": "virustotal", "status": "TIMEOUT", "error": "VirusTotal request timed out."}
    except Exception as exc:
        return {"provider": "virustotal", "status": "ERROR", "error": str(exc)}
