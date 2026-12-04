from fastapi.testclient import TestClient

from app.main import app


def test_normal_payment_low_risk():
    with TestClient(app) as client:
        res = client.post(
            "/api/v1/payment/assess",
            json={
                "session_id": "sim-normal-01",
                "recipient_id": "ben-01",
                "recipient_name": "Aarav Mehta (Trusted)",
                "recipient_upi": "aarav.mehta@okaxis",
                "is_new_beneficiary": False,
                "amount": 1500,
                "currency": "INR",
                "behaviour": {
                    "session_duration_ms": 12000,
                    "amount_entry_ms": 3500,
                    "mean_typing_interval_ms": 220,
                    "backspace_count": 0,
                    "paste_count": 0,
                    "pause_count": 0,
                    "field_corrections": 0,
                    "navigation_back_count": 0,
                },
            },
        )
        assert res.status_code == 200
        data = res.json()
        assert data["risk_level"] == "LOW"
        assert data["is_simulation"] is True


def test_suspicious_behaviour_high_risk():
    with TestClient(app) as client:
        res = client.post(
            "/api/v1/payment/assess",
            json={
                "session_id": "sim-risk-01",
                "recipient_id": "ben-04",
                "recipient_name": "SafeVault Escrow (New)",
                "recipient_upi": "safevault.escrow@paytm",
                "is_new_beneficiary": True,
                "amount": 75000,
                "currency": "INR",
                "behaviour": {
                    "session_duration_ms": 2500,
                    "amount_entry_ms": 1200,
                    "mean_typing_interval_ms": 30,
                    "backspace_count": 8,
                    "paste_count": 2,
                    "pause_count": 4,
                    "field_corrections": 4,
                    "navigation_back_count": 2,
                },
            },
        )
        assert res.status_code == 200
        data = res.json()
        assert data["risk_level"] in ("HIGH", "CRITICAL")
        assert data["behaviour_risk_score"] > 0.5


def test_simulate_payment_and_history():
    with TestClient(app) as client:
        sim = client.post(
            "/api/v1/payment/simulate",
            json={
                "session_id": "sim-hist-01",
                "recipient_id": "ben-02",
                "recipient_name": "Priya Sharma (Trusted)",
                "recipient_upi": "priya.s@okicici",
                "is_new_beneficiary": False,
                "amount": 2200,
                "currency": "INR",
                "behaviour": {
                    "session_duration_ms": 9500,
                    "amount_entry_ms": 2800,
                    "mean_typing_interval_ms": 190,
                    "backspace_count": 1,
                    "paste_count": 0,
                    "pause_count": 0,
                    "field_corrections": 1,
                    "navigation_back_count": 0,
                },
            },
        )
        assert sim.status_code == 200
        tx_id = sim.json()["id"]

        hist = client.get("/api/v1/payment/history?limit=10")
        assert hist.status_code == 200
        ids = [item["id"] for item in hist.json()]
        assert tx_id in ids
