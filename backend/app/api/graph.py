from fastapi import APIRouter, HTTPException, status

from app.intelligence.graph.engine import get_kinesis_engine
from app.schemas.graph import GraphAnalyzeRequest

router = APIRouter(prefix="/graph", tags=["kinesisgraph"])


@router.get("/overview")
def graph_overview():
    """Return KinesisGraph network summary and top flagged accounts."""
    return get_kinesis_engine().get_overview()


@router.get("/account/{account_id}")
def graph_account(account_id: str):
    """Return detailed metrics and transfers for a specific account."""
    data = get_kinesis_engine().get_account(account_id)
    if not data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Account {account_id} not found",
        )
    return data


@router.get("/cluster/{account_id}")
def graph_cluster(account_id: str):
    """Return 2-hop neighborhood subgraph around an account."""
    data = get_kinesis_engine().get_cluster(account_id)
    if not data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Account {account_id} not found",
        )
    return data


@router.post("/analyze")
def graph_analyze(payload: GraphAnalyzeRequest):
    """Analyze an account and optionally find the shortest transaction path to a target."""
    engine = get_kinesis_engine()
    acc = engine.get_account(payload.account_id)
    if not acc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Account {payload.account_id} not found",
        )
    path_info = (
        engine.analyze_path(payload.account_id, payload.target_account_id)
        if payload.target_account_id
        else None
    )
    return {"account": acc, "path_analysis": path_info}
