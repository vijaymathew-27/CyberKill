from fastapi import APIRouter

from app.core.config import get_settings

router = APIRouter(prefix="/integrations", tags=["integrations"])


@router.get("/status")
def get_integrations_status():
    """Return honest connection status for all external intelligence & messaging providers."""
    s = get_settings()

    providers = [
        {
            "id": "ipinfo",
            "name": "IPinfo Geolocation",
            "category": "IP Intelligence",
            "status": "CONNECTED" if bool(s.ipinfo_token) else "NOT_CONNECTED",
            "mode": "lookup",
            "required_env": ["IPINFO_TOKEN"],
            "description": "Approximate IP geolocation, ASN, ISP, and hosting/VPN detection.",
        },
        {
            "id": "abuseipdb",
            "name": "AbuseIPDB",
            "category": "IP Reputation",
            "status": "CONNECTED" if bool(s.abuseipdb_api_key) else "NOT_CONNECTED",
            "mode": "lookup",
            "required_env": ["ABUSEIPDB_API_KEY"],
            "description": "Community-reported malicious IP abuse confidence scores.",
        },
        {
            "id": "virustotal",
            "name": "VirusTotal",
            "category": "Threat Intelligence",
            "status": "CONNECTED" if bool(s.virustotal_api_key) else "NOT_CONNECTED",
            "mode": "lookup",
            "required_env": ["VIRUSTOTAL_API_KEY"],
            "description": "Multi-engine URL, domain, IP, and attachment hash scanning.",
        },
        {
            "id": "google_safe_browsing",
            "name": "Google Safe Browsing",
            "category": "URL Safety",
            "status": "CONNECTED" if bool(s.google_safe_browsing_api_key) else "NOT_CONNECTED",
            "mode": "lookup",
            "required_env": ["GOOGLE_SAFE_BROWSING_API_KEY"],
            "description": "Real-time malicious URL and phishing site verification.",
        },
        {
            "id": "gmail_api",
            "name": "Google Gmail API (OAuth)",
            "category": "Email Intelligence",
            "status": "CONNECTED" if bool(s.gmail_client_id and s.gmail_client_secret) else "NOT_CONNECTED",
            "mode": "oauth_periodic",
            "required_env": ["GMAIL_CLIENT_ID", "GMAIL_CLIENT_SECRET"],
            "description": "Authorized Gmail inbox header & attachment inspection via OAuth2.",
        },
        {
            "id": "microsoft_graph",
            "name": "Microsoft Graph Mail (OAuth)",
            "category": "Email Intelligence",
            "status": "CONNECTED" if bool(s.microsoft_client_id and s.microsoft_client_secret) else "NOT_CONNECTED",
            "mode": "oauth_periodic",
            "required_env": ["MICROSOFT_CLIENT_ID", "MICROSOFT_CLIENT_SECRET"],
            "description": "Authorized Microsoft 365 / Outlook mail security inspection.",
        },
        {
            "id": "twilio",
            "name": "Twilio SMS Gateway",
            "category": "SMS & Alerts",
            "status": "CONNECTED"
            if bool(s.twilio_account_sid and s.twilio_auth_token and s.twilio_from_number)
            else "NOT_CONNECTED",
            "mode": "live_webhook_and_delivery",
            "required_env": ["TWILIO_ACCOUNT_SID", "TWILIO_AUTH_TOKEN", "TWILIO_FROM_NUMBER"],
            "description": "Authorized SMS webhook ingestion and real-time SMS alert delivery.",
        },
        {
            "id": "truecaller",
            "name": "Caller Reputation API",
            "category": "Caller Intelligence",
            "status": "CONNECTED" if bool(s.truecaller_api_key) else "NOT_CONNECTED",
            "mode": "lookup",
            "required_env": ["TRUECALLER_API_KEY"],
            "description": "Authorized caller ID, spam score, and numbering metadata lookup.",
        },
        {
            "id": "smtp",
            "name": "SMTP Email Alerts",
            "category": "Notifications",
            "status": "CONNECTED" if bool(s.smtp_host and s.smtp_user and s.smtp_password) else "NOT_CONNECTED",
            "mode": "delivery",
            "required_env": ["SMTP_HOST", "SMTP_USER", "SMTP_PASSWORD"],
            "description": "Automated email alert delivery for critical security incidents.",
        },
    ]

    connected_count = sum(1 for p in providers if p["status"] == "CONNECTED")
    return {
        "providers": providers,
        "connected_count": connected_count,
        "total_count": len(providers),
    }
