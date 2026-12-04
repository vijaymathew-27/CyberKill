from pydantic import BaseModel


class EmailAnalyzeRequest(BaseModel):
    raw_eml: str | None = None
    subject: str = ""
    sender: str = ""
    reply_to: str = ""
    body: str = ""
    raw_headers: str = ""


class EmailHeadersAnalyzeRequest(BaseModel):
    raw_headers: str
