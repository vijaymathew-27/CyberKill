from fastapi.testclient import TestClient

from app.main import app


def test_graph_overview_has_200_plus_accounts():
    with TestClient(app) as client:
        res = client.get("/api/v1/graph/overview")
        assert res.status_code == 200
        data = res.json()
        assert data["total_accounts"] >= 200
        assert data["high_risk_count"] > 0
        assert data["is_synthetic_demo"] is True


def test_graph_account_and_cluster():
    with TestClient(app) as client:
        acc_res = client.get("/api/v1/graph/account/ACC-0196")
        assert acc_res.status_code == 200
        acc = acc_res.json()
        assert acc["account_id"] == "ACC-0196"
        assert acc["risk_tier"] in ("WATCHLIST", "HIGH_RISK")

        cluster_res = client.get("/api/v1/graph/cluster/ACC-0196")
        assert cluster_res.status_code == 200
        cluster = cluster_res.json()
        assert len(cluster["nodes"]) >= 2
        assert len(cluster["edges"]) >= 1


def test_graph_analyze_path():
    with TestClient(app) as client:
        res = client.post(
            "/api/v1/graph/analyze",
            json={"account_id": "ACC-0196", "target_account_id": "ACC-0197"},
        )
        assert res.status_code == 200
        data = res.json()
        assert data["path_analysis"]["found"] is True
        assert len(data["path_analysis"]["path"]) >= 2
