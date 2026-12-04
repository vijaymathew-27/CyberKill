import email
import re
import unicodedata
from email import policy
from typing import Any

TRUSTED_DOMAINS = [
    "google.com",
    "microsoft.com",
    "amazon.com",
    "apple.com",
    "paypal.com",
    "hdfcbank.com",
    "icicibank.com",
    "sbi.co.in",
    "axisbank.com",
]

CONFUSABLE_MAP = str.maketrans(
    {
        "0": "o",
        "1": "l",
        "3": "e",
        "4": "a",
        "5": "s",
        "7": "t",
        "@": "a",
        "$": "s",
    }
)

SOCIAL_ENGINEERING_PATTERNS = [
    (r"\b(urgent|immediately|within 24 hours|act now)\b", "Urgent action or payment demand", 0.18),
    (r"\b(arrest|warrant|police|legal action|cyber crime)\b", "Threat of arrest or legal action", 0.28),
    (r"\b(suspended|locked|unauthorized|verify your account)\b", "Account suspension warning", 0.20),
    (r"\b(otp|pin|password|cvv|passcode)\b", "Request for sensitive credentials or OTP", 0.30),
    (r"\b(refund|prize|winner|lottery|claim now)\b", "Fake refund or prize claim indicator", 0.22),
    (r"\b(safe account|escrow account|transfer immediately)\b", "Request to transfer money to a 'safe' account", 0.30),
]


def damerau_levenshtein(a: str, b: str) -> int:
    la, lb = len(a), len(b)
    d = [[0] * (lb + 1) for _ in range(la + 1)]
    for i in range(la + 1):
        d[i][0] = i
    for j in range(lb + 1):
        d[0][j] = j
    for i in range(1, la + 1):
        for j in range(1, lb + 1):
            cost = 0 if a[i - 1] == b[j - 1] else 1
            d[i][j] = min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost)
            if i > 1 and j > 1 and a[i - 1] == b[j - 2] and a[i - 2] == b[j - 1]:
                d[i][j] = min(d[i][j], d[i - 2][j - 2] + cost)
    return d[la][lb]


def check_lookalike_domain(domain: str) -> dict[str, Any]:
    domain = domain.lower().strip()
    is_punycode = domain.startswith("xn--") or ".xn--" in domain
    normalized = unicodedata.normalize("NFKC", domain)
    has_non_ascii = any(ord(c) > 127 for c in domain)
    deconfused = normalized.translate(CONFUSABLE_MAP).replace("rn", "m").replace("vv", "w")

    if domain in TRUSTED_DOMAINS:
        return {"is_lookalike": False, "matched_trusted": domain, "similarity": 1.0, "reason": None}

    best_match = None
    best_sim = 0.0
    for trusted in TRUSTED_DOMAINS:
        dist = damerau_levenshtein(deconfused, trusted)
        max_len = max(len(deconfused), len(trusted), 1)
        sim = round(1.0 - dist / max_len, 3)
        if sim > best_sim:
            best_sim = sim
            best_match = trusted

    is_lookalike = (best_sim >= 0.72 and deconfused != best_match) or (
        deconfused == best_match and domain != best_match
    ) or is_punycode or has_non_ascii

    reason = None
    if is_lookalike and best_match:
        reason = f"Domain '{domain}' resembles trusted domain '{best_match}' (similarity {best_sim:.2f})"
        if is_punycode or has_non_ascii:
            reason += " with Unicode/punycode confusables"

    return {
        "is_lookalike": is_lookalike,
        "matched_trusted": best_match if is_lookalike else None,
        "similarity": best_sim,
        "reason": reason,
    }


def parse_auth_headers(raw_headers: str) -> dict[str, str]:
    lower = raw_headers.lower()
    def _extract(mech: str) -> str:
        m = re.search(rf"{mech}=(pass|fail|softfail|neutral|none|temperror|permerror)", lower)
        return m.group(1).upper() if m else "UNKNOWN"

    return {
        "spf": _extract("spf"),
        "dkim": _extract("dkim"),
        "dmarc": _extract("dmarc"),
    }


def analyze_email_content(
    raw_eml: str | None = None,
    subject: str = "",
    sender: str = "",
    reply_to: str = "",
    body: str = "",
    raw_headers: str = "",
) -> dict[str, Any]:
    if raw_eml:
        msg = email.message_from_string(raw_eml, policy=policy.default)
        subject = str(msg.get("Subject", subject))
        sender = str(msg.get("From", sender))
        reply_to = str(msg.get("Reply-To", reply_to))
        raw_headers = "\n".join(f"{k}: {v}" for k, v in msg.items())
        if msg.is_multipart():
            parts = [
                p.get_content()
                for p in msg.walk()
                if p.get_content_type() in ("text/plain", "text/html")
            ]
            body = "\n".join(str(p) for p in parts)
        else:
            body = str(msg.get_content() or body)

    sender_match = re.search(r"[\w\.\-+]+@([\w\.\-]+)", sender)
    sender_domain = sender_match.group(1).lower() if sender_match else ""
    reply_match = re.search(r"[\w\.\-+]+@([\w\.\-]+)", reply_to)
    reply_domain = reply_match.group(1).lower() if reply_match else ""

    auth = parse_auth_headers(raw_headers)
    lookalike = check_lookalike_domain(sender_domain) if sender_domain else {
        "is_lookalike": False, "matched_trusted": None, "similarity": 0.0, "reason": None
    }

    links = list(dict.fromkeys(re.findall(r"https?://[^\s<>\"']+", f"{subject}\n{body}")))
    suspicious_links = []
    for link in links:
        dom_m = re.search(r"https?://([^/:]+)", link)
        if dom_m:
            l_check = check_lookalike_domain(dom_m.group(1))
            if l_check["is_lookalike"]:
                suspicious_links.append({"url": link, "reason": l_check["reason"]})

    text_blob = f"{subject}\n{body}".lower()
    content_hits: list[str] = []
    score = 0.0

    for pattern, label, weight in SOCIAL_ENGINEERING_PATTERNS:
        if re.search(pattern, text_blob):
            content_hits.append(label)
            score += weight

    if lookalike["is_lookalike"]:
        score += 0.35
        if lookalike["reason"]:
            content_hits.append(lookalike["reason"])

    if reply_domain and sender_domain and reply_domain != sender_domain:
        score += 0.25
        content_hits.append(f"Reply-To domain ({reply_domain}) mismatches sender ({sender_domain})")

    if auth["spf"] == "FAIL" or auth["dkim"] == "FAIL" or auth["dmarc"] == "FAIL":
        score += 0.25
        content_hits.append("Email authentication failure (SPF/DKIM/DMARC)")

    if suspicious_links:
        score += 0.25
        content_hits.append(f"{len(suspicious_links)} suspicious lookalike link(s) detected")

    score = round(min(score, 1.0), 3)

    if not sender_domain and not body.strip():
        classification = "INSUFFICIENT_EVIDENCE"
    elif score >= 0.65:
        classification = "HIGH_RISK_PHISHING"
    elif score >= 0.30:
        classification = "SUSPICIOUS"
    else:
        classification = "SAFE_INDICATORS_FOUND"

    return {
        "sender": sender,
        "reply_to": reply_to or None,
        "sender_domain": sender_domain or None,
        "subject": subject,
        "lookalike_match": lookalike,
        "spf_status": auth["spf"],
        "dkim_status": auth["dkim"],
        "dmarc_status": auth["dmarc"],
        "links": links,
        "suspicious_links": suspicious_links,
        "content_risk_indicators": content_hits,
        "risk_score": score,
        "classification": classification,
    }
