from fastapi.testclient import TestClient

from app.main import app


def test_ip_analyze_tor_exit_node():
    with TestClient(app) as client:
        res = client.post("/api/v1/ip/analyze", json={"ip_address": "185.220.101.4"})
        assert res.status_code == 200
        data = res.json()
        assert data["is_tor"] is True
        assert data["risk_score"] >= 0.8

        rep = client.get(f"/api/v1/ip/report/{data['report_id']}")
        assert rep.status_code == 200
        assert rep.json()["ip_address"] == "185.220.101.4"


def test_organisation_verify_match_and_mismatch():
    with TestClient(app) as client:
        ok = client.post(
            "/api/v1/organisation/verify",
            json={"organisation_id": "google", "observed_domain": "google.com", "observed_asn": "AS15169"},
        )
        assert ok.status_code == 200
        assert ok.json()["status"] == "VERIFIED_MATCH"

        bad = client.post(
            "/api/v1/organisation/verify",
            json={"organisation_id": "google", "observed_domain": "g00gle.com", "observed_asn": "AS49981"},
        )
        assert bad.status_code == 200
        assert bad.json()["status"] == "MISMATCH"
