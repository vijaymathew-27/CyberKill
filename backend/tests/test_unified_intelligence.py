from fastapi.testclient import TestClient

from app.main import app


def test_unified_coordinated_scam_critical():
    with TestClient(app) as client:
        res = client.post(
            "/api/v1/intelligence/assess",
            json={
                "recipient_account_id": "ACC-0196",
                "caller_number": "+919876543210",
                "email": {
                    "sender": "security@g00gle.com",
                    "subject": "URGENT: Account suspended — verify OTP",
                    "body": "Transfer to safe account: http://g00gle.com/login",
                    "raw_headers": "Authentication-Results: spf=fail dkim=fail dmarc=fail",
                },
                "url": "http://g00gle.com/login",
                "ip_address": "185.220.101.4",
                "device": {
                    "remote_apps_installed": ["AnyDesk"],
                    "active_remote_session": True,
                    "screen_sharing_active": True,
                    "accessibility_service_enabled": False,
                    "screen_overlay_active": False,
                    "during_payment_session": True,
                },
            },
        )
        assert res.status_code == 200
        data = res.json()
        assert data["risk_level"] == "CRITICAL"
        assert len(data["correlations"]) >= 1
        assert "behaviour" in data["unavailable_modules"]

        rep = client.get(f"/api/v1/intelligence/report/{data['incident_id']}")
        assert rep.status_code == 200
        assert rep.json()["risk_level"] == "CRITICAL"

        upd = client.patch(
            f"/api/v1/intelligence/report/{data['incident_id']}",
            json={"status": "IN_REVIEW", "note": "Escalated to fraud ops"},
        )
        assert upd.status_code == 200
        assert upd.json()["status"] == "IN_REVIEW"
        assert "Escalated to fraud ops" in upd.json()["notes"]

        lst = client.get("/api/v1/intelligence/incidents")
        assert lst.status_code == 200
        assert any(i["incident_id"] == data["incident_id"] for i in lst.json())


def test_unified_low_risk_scenario():
    with TestClient(app) as client:
        res = client.post(
            "/api/v1/intelligence/correlate",
            json={
                "caller_number": "+919000011111",
                "ip_address": "142.250.190.46",
            },
        )
        assert res.status_code == 200
        assert res.json()["risk_level"] == "LOW"
