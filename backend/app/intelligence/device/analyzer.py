from typing import Any


def analyze_device_indicators(
    remote_apps_installed: list[str],
    active_remote_session: bool,
    screen_sharing_active: bool,
    accessibility_service_enabled: bool,
    screen_overlay_active: bool,
    during_payment_session: bool,
) -> dict[str, Any]:
    """
    Evaluate simulated device & remote-access indicators.
    An installed remote-access app by itself never triggers a fraud classification.
    """
    score = 0.0
    reasons: list[str] = []

    if remote_apps_installed:
        reasons.append(
            f"Remote-access app(s) present ({', '.join(remote_apps_installed)}) — benign on its own"
        )

    if active_remote_session:
        score += 0.35
        reasons.append("Active remote-control session indicator detected")

    if screen_sharing_active:
        score += 0.25
        reasons.append("Active screen-sharing or screen-capture indicator")

    if accessibility_service_enabled:
        score += 0.15
        reasons.append("Elevated accessibility-service permission indicator")

    if screen_overlay_active:
        score += 0.15
        reasons.append("Screen overlay permission active")

    if during_payment_session and (active_remote_session or screen_sharing_active):
        score += 0.25
        reasons.append("Remote-access/screen-sharing occurred during an active payment session")

    score = round(min(score, 1.0), 3)
    if score >= 0.70:
        risk_level = "CRITICAL"
    elif score >= 0.45:
        risk_level = "HIGH"
    elif score >= 0.20:
        risk_level = "MODERATE"
    else:
        risk_level = "LOW"

    if not reasons:
        reasons.append("No remote-access or screen-sharing risk indicators detected")

    return {
        "risk_score": score,
        "risk_level": risk_level,
        "is_simulated_telemetry": True,
        "reasons": reasons,
    }
