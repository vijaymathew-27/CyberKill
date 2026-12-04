from fastapi.testclient import TestClient

from app.main import app


def test_scenario_a_normal_payment():
    with TestClient(app) as client:
        res = client.post(
            "/api/v1/payment/assess",
            json={
                "session_id": "scen-a",
                "recipient_id": "ben-01",
                "recipient_name": "Aarav Mehta",
                "recipient_upi": "aarav@okaxis",
                "is_new_beneficiary": False,
                "amount": 1200,
                "currency": "INR",
                "behaviour": {
                    "session_duration_ms": 11000,
                    "amount_entry_ms": 3000,
                    "mean_typing_interval_ms": 210,
                    "backspace_count": 0,
                    "paste_count": 0,
                    "pause_count": 0,
                    "field_corrections": 0,
                    "navigation_back_count": 0,
                },
            },
        )
        assert res.status_code == 200
        assert res.json()["risk_level"] == "LOW"


def test_scenario_b_new_beneficiary_not_auto_blocked():
    with TestClient(app) as client:
        res = client.post(
            "/api/v1/payment/assess",
            json={
                "session_id": "scen-b",
                "recipient_id": "ben-03",
                "recipient_name": "Kiran Logistics",
                "recipient_upi": "kiran@ybl",
                "is_new_beneficiary": True,
                "amount": 3000,
                "currency": "INR",
                "behaviour": {
                    "session_duration_ms": 12000,
                    "amount_entry_ms": 3200,
                    "mean_typing_interval_ms": 200,
                    "backspace_count": 0,
                    "paste_count": 0,
                    "pause_count": 0,
                    "field_corrections": 0,
                    "navigation_back_count": 0,
                },
            },
        )
        assert res.status_code == 200
        assert res.json()["risk_level"] in ("LOW", "MODERATE")
        assert res.json()["decision"] != "RECOMMEND_BLOCK_AND_REVIEW"


def test_scenario_c_police_impersonation_scam():
    with TestClient(app) as client:
        res = client.post(
            "/api/v1/intelligence/correlate",
            json={
                "caller_number": "+919876543210",
                "behaviour": {
                    "session_duration_ms": 2000,
                    "amount_entry_ms": 900,
                    "mean_typing_interval_ms": 30,
                    "backspace_count": 6,
                    "paste_count": 2,
                    "pause_count": 3,
                    "field_corrections": 3,
                    "navigation_back_count": 2,
                },
            },
        )
        assert res.status_code == 200
        assert res.json()["risk_level"] in ("HIGH", "CRITICAL")


def test_scenario_d_fake_bank_email():
    with TestClient(app) as client:
        res = client.post(
            "/api/v1/email/analyze",
            json={
                "sender": "alerts@hdfcbank-verify.com",
                "reply_to": "scam@other.com",
                "subject": "URGENT: Account suspended — verify OTP",
                "body": "Transfer to safe account immediately",
                "raw_headers": "Authentication-Results: spf=fail dkim=fail dmarc=fail",
            },
        )
        assert res.status_code == 200
        assert res.json()["classification"] == "HIGH_RISK_PHISHING"


def test_scenario_e_fake_website():
    with TestClient(app) as client:
        res = client.post(
            "/api/v1/url/analyze",
            json={"url": "http://amaz0n.com/login?verify=1"},
        )
        assert res.status_code == 200
        assert res.json()["classification"] == "HIGH_RISK_PHISHING_URL"


def test_scenario_f_suspicious_mule_account():
    with TestClient(app) as client:
        res = client.get("/api/v1/graph/account/ACC-0196")
        assert res.status_code == 200
        assert res.json()["risk_tier"] in ("WATCHLIST", "HIGH_RISK")


def test_scenario_g_remote_access_scam():
    with TestClient(app) as client:
        res = client.post(
            "/api/v1/device/analyze",
            json={
                "remote_apps_installed": ["AnyDesk"],
                "active_remote_session": True,
                "screen_sharing_active": True,
                "accessibility_service_enabled": False,
                "screen_overlay_active": False,
                "during_payment_session": True,
            },
        )
        assert res.status_code == 200
        assert res.json()["risk_level"] in ("HIGH", "CRITICAL")


def test_scenario_h_coordinated_scam():
    with TestClient(app) as client:
        res = client.post(
            "/api/v1/intelligence/assess",
            json={
                "recipient_account_id": "ACC-0196",
                "caller_number": "+919876543210",
                "email": {
                    "sender": "security@g00gle.com",
                    "subject": "URGENT: Verify OTP",
                    "body": "http://g00gle.com/login",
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
        assert res.json()["risk_level"] == "CRITICAL"


def test_scenario_i_false_positive_protection():
    with TestClient(app) as client:
        res = client.post(
            "/api/v1/intelligence/correlate",
            json={
                "caller_number": "+919000011111",
                "device": {
                    "remote_apps_installed": ["TeamViewer"],
                    "active_remote_session": False,
                    "screen_sharing_active": False,
                    "accessibility_service_enabled": False,
                    "screen_overlay_active": False,
                    "during_payment_session": False,
                },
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
        assert res.json()["risk_level"] == "LOW"
