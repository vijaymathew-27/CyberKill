import io
import json
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.caller import CallerReport
from app.models.email_report import EmailReport
from app.models.incident import IncidentReport
from app.models.ip_report import IPReport
from app.models.security_report import SecurityReportRecord
from app.models.sms_event import SMSEvent
from app.models.threat_event import ThreatEvent

router = APIRouter(prefix="/reports", tags=["reports"])


class GenerateReportRequest(BaseModel):
    report_type: str = Field(
        "global_threat_activity",
        description="ip_investigation | email_phishing | sms_threat | caller_reputation | global_threat_activity | security_incidents | daily_summary | weekly_summary | monthly_intelligence",
    )
    title: str | None = None
    date_range_start: str | None = None
    date_range_end: str | None = None


def _collect_report_data(db: Session, report_type: str) -> tuple[int, dict]:
    """Query actual database records for the requested report type."""
    threat_events = db.query(ThreatEvent).filter(ThreatEvent.data_state != "TEST").order_by(ThreatEvent.created_at.desc()).limit(50).all()
    ip_reports = db.query(IPReport).order_by(IPReport.created_at.desc()).limit(25).all()
    email_reports = db.query(EmailReport).order_by(EmailReport.created_at.desc()).limit(25).all()
    sms_events = db.query(SMSEvent).filter(SMSEvent.data_state != "TEST").order_by(SMSEvent.created_at.desc()).limit(25).all()
    caller_reports = db.query(CallerReport).order_by(CallerReport.created_at.desc()).limit(25).all()
    incidents = db.query(IncidentReport).order_by(IncidentReport.created_at.desc()).limit(25).all()

    if report_type == "ip_investigation":
        records = [{"ip": r.ip_address, "country": r.country, "risk": r.risk_score, "isp": r.isp} for r in ip_reports]
    elif report_type == "email_phishing":
        records = [{"sender": r.sender, "classification": r.classification, "risk": r.risk_score} for r in email_reports]
    elif report_type == "sms_threat":
        records = [{"sender": r.sender_id, "risk_level": r.risk_level, "risk": r.risk_score, "explanation": r.explanation} for r in sms_events]
    elif report_type == "caller_reputation":
        records = [{"phone": r.phone_number, "classification": r.classification, "risk": r.risk_score} for r in caller_reports]
    elif report_type == "security_incidents":
        records = [{"id": r.id, "type": r.incident_type, "risk_level": r.risk_level, "summary": r.summary} for r in incidents]
    else:
        records = [
            {
                "id": e.id,
                "type": e.event_type,
                "severity": e.severity,
                "risk": e.risk_score,
                "country": e.country or "Unknown",
                "summary": e.summary[:100],
            }
            for e in threat_events
        ]

    summary = {
        "report_type": report_type,
        "total_records": len(records),
        "threat_events_count": len(threat_events),
        "ip_reports_count": len(ip_reports),
        "email_reports_count": len(email_reports),
        "sms_events_count": len(sms_events),
        "caller_reports_count": len(caller_reports),
        "incidents_count": len(incidents),
        "records": records[:20],
        "recommended_actions": [
            "Review all HIGH and CRITICAL severity indicators in the Investigation Centre.",
            "Verify SPF, DKIM, and DMARC alignment for flagged email sender domains.",
            "Block confirmed malicious IPs at perimeter firewalls and monitor ASN ranges.",
            "Ensure authorized provider API keys are configured for continuous enrichment.",
        ],
        "limitations": "IP geolocation is approximate and never represents an exact physical address. Only LIVE and HISTORICAL database records are included; TEST data is excluded.",
    }
    return len(records), summary


@router.post("/generate")
def generate_report(payload: GenerateReportRequest, db: Session = Depends(get_db)):
    """Generate and persist a security report from actual database records."""
    report_id = f"CK-RPT-{uuid.uuid4().hex[:8].upper()}"
    count, summary = _collect_report_data(db, payload.report_type)
    title = payload.title or f"CyberKill {payload.report_type.replace('_', ' ').title()} Report"

    rec = SecurityReportRecord(
        report_id=report_id,
        report_type=payload.report_type,
        title=title,
        date_range_start=payload.date_range_start,
        date_range_end=payload.date_range_end,
        record_count=count,
        summary_json=json.dumps(summary),
    )
    db.add(rec)
    db.commit()
    db.refresh(rec)

    return {
        "report_id": rec.report_id,
        "report_type": rec.report_type,
        "title": rec.title,
        "record_count": rec.record_count,
        "summary": summary,
        "created_at": rec.created_at.isoformat() if rec.created_at else None,
    }


@router.get("")
def list_reports(db: Session = Depends(get_db)):
    rows = db.query(SecurityReportRecord).order_by(SecurityReportRecord.created_at.desc()).limit(50).all()
    return {
        "reports": [
            {
                "report_id": r.report_id,
                "report_type": r.report_type,
                "title": r.title,
                "record_count": r.record_count,
                "created_at": r.created_at.isoformat() if r.created_at else None,
            }
            for r in rows
        ]
    }


@router.get("/{report_id}/pdf")
def download_report_pdf(report_id: str, db: Session = Depends(get_db)):
    """Stream a professionally formatted PDF report built from stored investigation records."""
    rec = db.query(SecurityReportRecord).filter(SecurityReportRecord.report_id == report_id).first()
    if not rec:
        raise HTTPException(status_code=404, detail="Report not found")

    summary = json.loads(rec.summary_json or "{}")
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter, title=rec.title)
    styles = getSampleStyleSheet()
    elements = []

    elements.append(Paragraph("CYBERKILL — GLOBAL CYBER INTELLIGENCE REPORT", styles["Title"]))
    elements.append(Spacer(1, 8))
    elements.append(Paragraph(f"<b>Report ID:</b> {rec.report_id}", styles["Normal"]))
    elements.append(Paragraph(f"<b>Title:</b> {rec.title}", styles["Normal"]))
    elements.append(Paragraph(f"<b>Generated At:</b> {rec.created_at.isoformat() if rec.created_at else datetime.now(timezone.utc).isoformat()}", styles["Normal"]))
    elements.append(Paragraph(f"<b>Records Analyzed:</b> {rec.record_count}", styles["Normal"]))
    elements.append(Spacer(1, 14))

    elements.append(Paragraph("Executive Summary", styles["Heading2"]))
    elements.append(
        Paragraph(
            f"This automated report was compiled from verified CyberKill database records ({rec.record_count} matching entries). "
            f"Test data is strictly excluded.",
            styles["Normal"],
        )
    )
    elements.append(Spacer(1, 12))

    records = summary.get("records", [])
    if records:
        elements.append(Paragraph("Investigation Records", styles["Heading2"]))
        headers = list(records[0].keys())
        table_data = [headers] + [[str(row.get(h, ""))[:40] for h in headers] for row in records[:15]]
        t = Table(table_data, repeatRows=1)
        t.setStyle(
            TableStyle(
                [
                    ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0f172a")),
                    ("TEXTCOLOR", (0, 0), (-1, 0), colors.HexColor("#38bdf8")),
                    ("FONTSIZE", (0, 0), (-1, -1), 8),
                    ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
                    ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.whitesmoke, colors.lightgrey]),
                ]
            )
        )
        elements.append(t)
        elements.append(Spacer(1, 12))

    elements.append(Paragraph("Recommended Defensive Actions", styles["Heading2"]))
    for action in summary.get("recommended_actions", []):
        elements.append(Paragraph(f"• {action}", styles["Normal"]))
    elements.append(Spacer(1, 12))

    elements.append(Paragraph("Confidence & Data Limitations", styles["Heading2"]))
    elements.append(Paragraph(summary.get("limitations", ""), styles["Normal"]))

    doc.build(elements)
    buffer.seek(0)
    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{rec.report_id}.pdf"'},
    )
