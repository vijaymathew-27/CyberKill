import json
from dataclasses import asdict
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.intelligence.ip.provider import (
    ORGANISATION_REGISTRY,
    MockIPProvider,
    verify_organisation_infrastructure,
)
from app.models.ip_report import IPReport
from app.schemas.ip import IPAnalyzeRequest, OrganisationVerifyRequest

router = APIRouter(tags=["ip-infrastructure"])
_ip_provider = MockIPProvider()


@router.post("/ip/analyze")
def analyze_ip(payload: IPAnalyzeRequest, db: Session = Depends(get_db)):
    res = asdict(_ip_provider.lookup(payload.ip_address))
    row = IPReport(
        ip_address=res["ip_address"],
        risk_score=res["risk_score"],
        report_json=json.dumps(res),
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return {"report_id": row.id, **res}


@router.get("/ip/report/{report_id}")
def get_ip_report(report_id: str, db: Session = Depends(get_db)):
    row = db.query(IPReport).filter(IPReport.id == report_id).first()
    if not row:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="IP report not found",
        )
    return {"report_id": row.id, "created_at": row.created_at, **json.loads(row.report_json)}


@router.post("/organisation/verify")
def verify_organisation(payload: OrganisationVerifyRequest):
    return verify_organisation_infrastructure(
        organisation_id=payload.organisation_id,
        observed_domain=payload.observed_domain,
        observed_asn=payload.observed_asn,
    )


@router.get("/organisation/{organisation_id}")
def get_organisation(organisation_id: str):
    org = ORGANISATION_REGISTRY.get(organisation_id.lower().strip())
    if not org:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Organisation not found",
        )
    return org
