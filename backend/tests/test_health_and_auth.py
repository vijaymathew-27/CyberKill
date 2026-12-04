from fastapi.testclient import TestClient

from app.main import app

def test_health_endpoint():
    with TestClient(app) as client:
        response = client.get("/api/v1/health")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "ok"
        assert data["app"] == "CyberKill"
        assert data["database"] == "connected"


def test_register_and_login_flow():
    email = "analyst@cyberkill.example.com"
    with TestClient(app) as client:
        reg = client.post(
            "/api/v1/auth/register",
            json={
                "email": email,
                "full_name": "Lead Analyst",
                "password": "StrongPassword123!",
            },
        )
        assert reg.status_code in (201, 409)

        login = client.post(
            "/api/v1/auth/login",
            json={"email": email, "password": "StrongPassword123!"},
        )
        assert login.status_code == 200
        token = login.json()["access_token"]

        me = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token}"})
        assert me.status_code == 200
        assert me.json()["email"] == email
