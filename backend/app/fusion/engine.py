from datetime import datetime, timezone
from typing import Any

from app.intelligence.behaviour.service import evaluate_behaviour
from app.intelligence.caller.provider import MockCallerProvider
from app.intelligence.device.analyzer import analyze_device_indicators
from app.intelligence.email.analyzer import analyze_email_content
from app.intelligence.graph.engine import get_kinesis_engine
from app.intelligence.ip.provider import MockIPProvider
from app.intelligence.website.analyzer import analyze_url_safety
from app.schemas.payment import BehaviourSignals


def _evidence_item(
    module_name: str,
    risk_score: float | None,
    confidence: float,
    description: str,
    source: str,
    status: str = "AVAILABLE",
    is_simulated: bool = True,
) -> dict[str, Any]:
    return {
        "module_name": module_name,
        "risk_score": round(risk_score, 3) if risk_score is not None else None,
        "confidence_score": round(confidence, 3),
        "evidence_description": description,
        "source": source,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "freshness": "REALTIME_DEMO",
        "data_quality": "HIGH" if status == "AVAILABLE" else "UNAVAILABLE",
        "analysis_status": status,
        "is_simulated": is_simulated,
    }


def run_unified_assessment(payload: dict[str, Any]) -> dict[str, Any]:
    """
    Two-stage Unified Risk Intelligence Engine:
    Stage 1: Individual module evaluation in common evidence format.
    Stage 2: Cross-module correlation & explainable decision.
    """
    evidences: list[dict[str, Any]] = []
    unavailable_modules: list[str] = []
    correlations: list[str] = []

    # 1. Behavioural
    if payload.get("behaviour"):
        b_sig = BehaviourSignals(**payload["behaviour"])
        b_res = evaluate_behaviour(b_sig)
        evidences.append(
            _evidence_item(
                "behaviour",
                b_res.score,
                0.85,
                "; ".join(b_res.reasons) or "Normal interaction cadence",
                "CyberKill Behavioural Tracker",
            )
        )
    else:
        unavailable_modules.append("behaviour")

    # 2. Financial Graph (KinesisGraph)
    acc_id = payload.get("recipient_account_id")
    if acc_id:
        acc = get_kinesis_engine().get_account(acc_id)
        if acc:
            evidences.append(
                _evidence_item(
                    "kinesis_graph",
                    acc["risk_score"],
                    0.90,
                    "; ".join(acc["reasons"]) or f"Account {acc_id} tier: {acc['risk_tier']}",
                    "KinesisGraph Engine",
                )
            )
        else:
            unavailable_modules.append("kinesis_graph")
    else:
        unavailable_modules.append("kinesis_graph")

    # 3. Caller Intelligence
    phone = payload.get("caller_number")
    if phone:
        c_res = MockCallerProvider().lookup(phone)
        evidences.append(
            _evidence_item(
                "caller",
                c_res.base_risk_score,
                0.80,
                "; ".join(c_res.reasons),
                c_res.provider,
            )
        )
    else:
        unavailable_modules.append("caller")

    # 4. Email Intelligence
    email_data = payload.get("email")
    email_domain = None
    if email_data:
        e_res = analyze_email_content(**email_data)
        email_domain = e_res.get("sender_domain")
        evidences.append(
            _evidence_item(
                "email",
                e_res["risk_score"],
                0.88,
                "; ".join(e_res["content_risk_indicators"]) or e_res["classification"],
                "CyberKill Email Analyzer",
                is_simulated=False,
            )
        )
    else:
        unavailable_modules.append("email")

    # 5. Website / URL Intelligence
    url = payload.get("url")
    url_domain = None
    if url:
        u_res = analyze_url_safety(url)
        url_domain = u_res.get("domain")
        evidences.append(
            _evidence_item(
                "website",
                u_res["risk_score"],
                0.85,
                "; ".join(u_res["reasons"]),
                "CyberKill URL Analyzer",
                is_simulated=False,
            )
        )
    else:
        unavailable_modules.append("website")

    # 6. IP Intelligence
    ip_addr = payload.get("ip_address")
    if ip_addr:
        ip_res = MockIPProvider().lookup(ip_addr)
        evidences.append(
            _evidence_item(
                "ip_infrastructure",
                ip_res.risk_score,
                0.80,
                "; ".join(ip_res.reasons),
                ip_res.provider,
            )
        )
    else:
        unavailable_modules.append("ip_infrastructure")

    # 7. Device & Remote Access
    dev = payload.get("device")
    if dev:
        d_res = analyze_device_indicators(**dev)
        evidences.append(
            _evidence_item(
                "device",
                d_res["risk_score"],
                0.85,
                "; ".join(d_res["reasons"]),
                "CyberKill Device Telemetry (SIMULATED)",
            )
        )
    else:
        unavailable_modules.append("device")

    # Stage 2: Cross-module correlation (weighted confidence, no naive addition)
    active_scores = [e["risk_score"] for e in evidences if e["risk_score"] is not None]
    if not active_scores:
        combined = 0.0
    else:
        max_score = max(active_scores)
        avg_score = sum(active_scores) / len(active_scores)
        combined = 0.60 * max_score + 0.40 * avg_score

    if email_domain and url_domain and email_domain == url_domain:
        combined = min(combined + 0.08, 1.0)
        correlations.append(f"Email sender domain and suspicious URL share domain '{email_domain}'")

    high_modules = [e["module_name"] for e in evidences if (e["risk_score"] or 0) >= 0.60]
    if len(high_modules) >= 3:
        combined = min(combined + 0.12, 1.0)
        correlations.append(
            f"Coordinated multi-layer threat indicators across: {', '.join(high_modules)}"
        )

    combined = round(min(combined, 1.0), 3)

    if combined >= 0.75:
        risk_level = "CRITICAL"
        decision = "RECOMMEND_BLOCK_AND_INVESTIGATION"
        next_action = "Recommend blocking simulated transfer and escalating to analyst investigation."
    elif combined >= 0.50:
        risk_level = "HIGH"
        decision = "STRONG_WARNING_COOLING_OFF"
        next_action = "Display strong warning and recommend a simulated cooling-off period."
    elif combined >= 0.25:
        risk_level = "MODERATE"
        decision = "CONTEXTUAL_WARNING"
        next_action = "Display contextual warning to customer before proceeding."
    else:
        risk_level = "LOW"
        decision = "ALLOW_WITH_MONITORING"
        next_action = "Allow simulated transaction with normal monitoring."

    return {
        "combined_risk_score": combined,
        "risk_level": risk_level,
        "decision": decision,
        "recommended_next_action": next_action,
        "contributing_modules": [e["module_name"] for e in evidences],
        "unavailable_modules": unavailable_modules,
        "correlations": correlations,
        "evidences": evidences,
        "limitations": (
            "Prototype uses synthetic/demo providers where external credentials are unavailable. "
            "Missing modules are not treated as proof of safety."
        ),
    }
