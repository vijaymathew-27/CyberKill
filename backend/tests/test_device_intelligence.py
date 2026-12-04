from fastapi.testclient import TestClient

from app.main import app


def test_installed_app_alone_is_low_risk():
    with TestClient(app) as client:
        res = client.post(
            "/api/v1/device/analyze",
            json={
                "remote_apps_installed": ["TeamViewer"],
                "active_remote_session": False,
                "screen_sharing_active": False,
                "accessibility_service_enabled": False,
                "screen_overlay_active": False,
                "during_payment_session": False,
            },
        )
        assert res.status_code == 200
        assert res.json()["risk_level"] == "LOW"


def test_active_remote_session_during_payment_is_critical():
    with TestClient(app) as client:
        res = client.post(
            "/api/v1/device/analyze",
            json={
                "remote_apps_installed": ["AnyDesk"],
                "active_remote_session": True,
                "screen_sharing_active": True,
                "accessibility_service_enabled": True,
                "screen_overlay_active": False,
                "during_payment_session": True,
            },
        )
        assert res.status_code == 200
        data = res.json()
        assert data["risk_level"] == "CRITICAL"

        rep = client.get(f"/api/v1/device/report/{data['report_id']}")
        assert rep.status_code == 200
        assert rep.json()["is_simulated_telemetry"] is True
