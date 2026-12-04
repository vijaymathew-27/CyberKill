from fastapi.testclient import TestClient

from app.main import app


def test_audit_logs_endpoint():
    with TestClient(app) as client:
        res = client.get("/api/v1/audit/logs?limit=10")
        assert res.status_code == 200
        assert isinstance(res.json(), list)
