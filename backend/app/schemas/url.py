from pydantic import BaseModel, Field


class URLAnalyzeRequest(BaseModel):
    url: str = Field(min_length=4, max_length=1024)
