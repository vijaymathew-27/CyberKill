from pydantic import BaseModel, Field


class IPAnalyzeRequest(BaseModel):
    ip_address: str = Field(min_length=3, max_length=64)


class OrganisationVerifyRequest(BaseModel):
    organisation_id: str = Field(min_length=2, max_length=64)
    observed_domain: str | None = None
    observed_asn: str | None = None
