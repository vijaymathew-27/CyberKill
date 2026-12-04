from fastapi.testclient import TestClient

from app.main import app


def test_url_ssrf_protection():
    with TestClient(app) as client:
        res = client.post(
            "/api/v1/url/analyze",
            json={"url": "http://127.0.0.1:8000/admin"},
        )
        assert res.status_code == 200
        data = res.json()
        assert data["ssrf_blocked"] is True
        assert data["classification"] == "BLOCKED_SSRF_TARGET"


def test_url_phishing_detection_and_report():
    with TestClient(app) as client:
        res = client.post(
            "/api/v1/url/analyze",
            json={"url": "http://g00gle.com/login?verify=1"},
        )
        assert res.status_code == 200
        data = res.json()
        assert data["classification"] == "HIGH_RISK_PHISHING_URL"
        assert data["uses_https"] is False

        rep = client.get(f"/api/v1/url/report/{data['report_id']}")
        assert rep.status_code == 200
        assert rep.json()["domain"] == "g00gle.com"
