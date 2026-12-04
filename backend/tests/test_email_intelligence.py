from fastapi.testclient import TestClient

from app.main import app


def test_email_phishing_lookalike_and_auth_fail():
    with TestClient(app) as client:
        res = client.post(
            "/api/v1/email/analyze",
            json={
                "sender": "security@g00gle.com",
                "reply_to": "scam@evil-domain.com",
                "subject": "URGENT: Account suspended — verify OTP",
                "body": "Transfer to safe account immediately: https://rnicrosoft.com/verify",
                "raw_headers": "Authentication-Results: spf=fail dkim=fail dmarc=fail",
            },
        )
        assert res.status_code == 200
        data = res.json()
        assert data["classification"] == "HIGH_RISK_PHISHING"
        assert data["lookalike_match"]["is_lookalike"] is True
        assert data["spf_status"] == "FAIL"

        rep = client.get(f"/api/v1/email/report/{data['report_id']}")
        assert rep.status_code == 200
        assert rep.json()["classification"] == "HIGH_RISK_PHISHING"


def test_email_headers_analyze():
    with TestClient(app) as client:
        res = client.post(
            "/api/v1/email/headers/analyze",
            json={"raw_headers": "Authentication-Results: spf=pass dkim=pass dmarc=pass"},
        )
        assert res.status_code == 200
        assert res.json() == {"spf": "PASS", "dkim": "PASS", "dmarc": "PASS"}
