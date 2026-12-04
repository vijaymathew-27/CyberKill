from fastapi.testclient import TestClient

from app.main import app


def test_caller_analyze_police_impersonator():
    with TestClient(app) as client:
        res = client.post(
            "/api/v1/caller/analyze",
            json={"phone_number": "+919876543210", "active_call_during_payment": True},
        )
        assert res.status_code == 200
        data = res.json()
        assert data["risk_level"] == "CRITICAL"
        assert data["category"] == "POLICE_IMPERSONATION"
        assert data["warning_message"] is not None
        assert data["is_demo"] is True


def test_caller_report_and_reputation():
    with TestClient(app) as client:
        rep = client.post(
            "/api/v1/caller/report",
            json={
                "phone_number": "+919555544444",
                "category": "BANK_IMPERSONATION",
                "description": "Asked for OTP",
            },
        )
        assert rep.status_code == 201

        lookup = client.get("/api/v1/caller/reputation/%2B919555544444")
        assert lookup.status_code == 200
        data = lookup.json()
        assert data["report_count"] >= 1
