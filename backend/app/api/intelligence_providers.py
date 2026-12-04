from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.services.abuseipdb_service import query_abuseipdb
from app.services.ipinfo_service import query_ipinfo
from app.services.virustotal_service import (
    query_virustotal_domain,
    query_virustotal_ip,
    query_virustotal_url,
)

router = APIRouter(prefix="/intelligence", tags=["intelligence-providers"])


class URLCheckRequest(BaseModel):
    url: str = Field(..., min_length=4, max_length=2048)


@router.get("/ip/{ip_address}")
def get_ip_intelligence(ip_address: str):
    try:
        return query_ipinfo(ip_address)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.get("/ip/{ip_address}/reputation")
def get_ip_reputation(ip_address: str):
    try:
        return query_abuseipdb(ip_address)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.get("/ip/{ip_address}/virustotal")
def get_ip_virustotal(ip_address: str):
    try:
        return query_virustotal_ip(ip_address)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.get("/domain/{domain}")
def get_domain_virustotal(domain: str):
    return query_virustotal_domain(domain)


@router.post("/url/check")
def check_url_virustotal(payload: URLCheckRequest):
    return query_virustotal_url(payload.url)
