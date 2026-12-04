from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_integrations_status():
    res = client.get("/api/v1/integrations/status")
    assert res.status_code == 200
    data = res.json()
    assert "providers" in data
    assert len(data["providers"]) >= 9


def test_event_ingest_and_map_separation():
    res = client.post(
        "/api/v1/events/ingest",
        json={
            "event_type": "ip_intel",
            "data_state": "TEST",
            "source": "pytest",
            "ip_address": "198.51.100.1",
            "latitude": 51.5074,
            "longitude": -0.1278,
            "country": "United Kingdom",
            "threat_classification": "TEST_EVENT",
            "risk_score": 0.9,
            "summary": "Test event",
        },
    )
    assert res.status_code == 200
    assert res.json()["data_state"] == "TEST"

    live_map = client.get("/api/v1/map/events?data_state=LIVE")
    assert live_map.status_code == 200
    assert all(e["data_state"] == "LIVE" for e in live_map.json()["events"])


def test_sms_analyze_and_notifications():
    res = client.post(
        "/api/v1/sms/analyze",
        json={
            "sender_id": "BANK-VERIFY",
            "message_text": "URGENT: Your account is suspended. Verify OTP now at http://bit.ly/fake",
            "authorized_content_scan": True,
            "data_state": "TEST",
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert data["risk_level"] in ("HIGH", "CRITICAL")
    assert len(data["suspicious_urls"]) == 1

    sms_test = client.post("/api/v1/notifications/test-sms", json={"to_number": "+15550001111"})
    assert sms_test.status_code == 200
    assert sms_test.json()["delivery_status"] in ("NOT_CONFIGURED", "DELIVERED", "FAILED")


def test_report_generate_and_pdf():
    gen = client.post("/api/v1/reports/generate", json={"report_type": "global_threat_activity"})
    assert gen.status_code == 200
    report_id = gen.json()["report_id"]

    pdf = client.get(f"/api/v1/reports/{report_id}/pdf")
    assert pdf.status_code == 200
    assert pdf.headers["content-type"] == "application/pdf"
    assert pdf.content[:4] == b"%PDF"


def test_map_geojson_endpoint():
    res = client.get("/api/v1/map/events.geojson?data_state=TEST")
    assert res.status_code == 200
    data = res.json()
    assert data["type"] == "FeatureCollection"
    assert isinstance(data["features"], list)
