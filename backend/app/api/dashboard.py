from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.intelligence.graph.engine import get_kinesis_engine
from app.models.caller import CallerReport
from app.models.device_report import DeviceReport
from app.models.email_report import EmailReport
from app.models.incident import IncidentReport
from app.models.ip_report import IPReport
from app.models.payment import PaymentTransaction
from app.models.url_report import URLReport

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("/overview")
def dashboard_overview(db: Session = Depends(get_db)):
    """Return aggregated metrics from actual database records and KinesisGraph."""
    graph_overview = get_kinesis_engine().get_overview()

    total_incidents = db.query(IncidentReport).count()
    high_risk_incidents = (
        db.query(IncidentReport)
        .filter(IncidentReport.risk_level.in_(["HIGH", "CRITICAL"]))
        .count()
    )
    suspicious_payments = (
        db.query(PaymentTransaction)
        .filter(PaymentTransaction.risk_level.in_(["MODERATE", "HIGH", "CRITICAL"]))
        .count()
    )
    phishing_emails = (
        db.query(EmailReport)
        .filter(EmailReport.classification.in_(["SUSPICIOUS", "HIGH_RISK_PHISHING"]))
        .count()
    )
    suspicious_urls = (
        db.query(URLReport)
        .filter(URLReport.classification.in_(["SUSPICIOUS_URL", "HIGH_RISK_PHISHING_URL", "BLOCKED_SSRF_TARGET"]))
        .count()
    )
    caller_alerts = db.query(CallerReport).count()
    suspicious_ips = db.query(IPReport).filter(IPReport.risk_score >= 0.5).count()
    remote_access_alerts = (
        db.query(DeviceReport)
        .filter(DeviceReport.risk_level.in_(["HIGH", "CRITICAL"]))
        .count()
    )

    return {
        "total_incidents": total_incidents,
        "high_risk_incidents": high_risk_incidents,
        "suspicious_payments": suspicious_payments,
        "phishing_emails_detected": phishing_emails,
        "suspicious_domains": suspicious_urls,
        "caller_reputation_alerts": caller_alerts,
        "suspicious_ip_indicators": suspicious_ips,
        "potential_mule_accounts": graph_overview["high_risk_count"],
        "remote_access_alerts": remote_access_alerts,
    }
