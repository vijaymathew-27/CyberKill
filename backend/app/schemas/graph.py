from pydantic import BaseModel


class GraphAnalyzeRequest(BaseModel):
    account_id: str
    target_account_id: str | None = None
