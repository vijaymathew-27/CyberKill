import ipaddress
import re
from typing import Any
from urllib.parse import urlparse

from app.intelligence.email.analyzer import check_lookalike_domain

SUSPICIOUS_TLDS = {".tk", ".ml", ".ga", ".cf", ".gq", ".xyz", ".top", ".click", ".zip"}
PHISHING_PATH_KEYWORDS = (
    "login",
    "verify",
    "kyc",
    "update-account",
    "secure-bank",
    "refund",
    "unlock",
)


def is_private_or_loopback_host(host: str) -> bool:
    lower = host.lower().strip("[]")
    if lower in ("localhost", "localhost.localdomain"):
        return True
    try:
        ip = ipaddress.ip_address(lower)
        return (
            ip.is_private
            or ip.is_loopback
            or ip.is_link_local
            or ip.is_multicast
            or ip.is_reserved
        )
    except ValueError:
        return False


def analyze_url_safety(raw_url: str) -> dict[str, Any]:
    url = raw_url.strip()
    parsed = urlparse(url)

    if parsed.scheme not in ("http", "https") or not parsed.netloc:
        return {
            "submitted_url": url,
            "is_valid": False,
            "ssrf_blocked": True,
            "domain": None,
            "uses_https": False,
            "lookalike_match": None,
            "risk_score": 0.0,
            "classification": "INVALID_OR_BLOCKED_URL",
            "reasons": ["Only valid http:// or https:// URLs are permitted"],
        }

    host = (parsed.hostname or "").lower()
    if is_private_or_loopback_host(host):
        return {
            "submitted_url": url,
            "is_valid": False,
            "ssrf_blocked": True,
            "domain": host,
            "uses_https": parsed.scheme == "https",
            "lookalike_match": None,
            "risk_score": 1.0,
            "classification": "BLOCKED_SSRF_TARGET",
            "reasons": ["Private, loopback, or link-local IP targets are blocked (SSRF protection)"],
        }

    score = 0.0
    reasons: list[str] = []

    uses_https = parsed.scheme == "https"
    if not uses_https:
        score += 0.20
        reasons.append("Insecure HTTP scheme (no TLS/HTTPS)")

    lookalike = check_lookalike_domain(host)
    if lookalike["is_lookalike"]:
        score += 0.45
        if lookalike["reason"]:
            reasons.append(lookalike["reason"])

    if any(host.endswith(tld) for tld in SUSPICIOUS_TLDS):
        score += 0.20
        reasons.append("High-risk or commonly abused TLD detected")

    path_query = f"{parsed.path}?{parsed.query}".lower()
    matched_kw = [kw for kw in PHISHING_PATH_KEYWORDS if kw in path_query]
    if matched_kw:
        score += 0.20
        reasons.append(f"Phishing-related URL path keywords: {', '.join(matched_kw)}")

    if re.search(r"@", parsed.netloc):
        score += 0.25
        reasons.append("URL contains '@' userinfo obfuscation")

    score = round(min(score, 1.0), 3)
    if score >= 0.65:
        classification = "HIGH_RISK_PHISHING_URL"
    elif score >= 0.30:
        classification = "SUSPICIOUS_URL"
    else:
        classification = "LOW_RISK_URL"

    if not reasons:
        reasons.append("No obvious lookalike, scheme, or phishing path indicators found")

    return {
        "submitted_url": url,
        "is_valid": True,
        "ssrf_blocked": False,
        "domain": host,
        "uses_https": uses_https,
        "lookalike_match": lookalike,
        "risk_score": score,
        "classification": classification,
        "reasons": reasons,
    }
