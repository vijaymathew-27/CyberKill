from dataclasses import dataclass
from app.schemas.payment import BehaviourSignals


@dataclass
class BehaviourAssessment:
    score: float
    reasons: list[str]


def evaluate_behaviour(signals: BehaviourSignals) -> BehaviourAssessment:
    """
    Evaluate derived interaction signals against a simulated normal baseline.
    Never collects raw keystrokes, passwords, PINs, or OTPs.
    """
    score = 0.0
    reasons: list[str] = []

    # Very fast or robotic typing (< 45 ms) or unusually slow/hesitant (> 900 ms)
    if signals.mean_typing_interval_ms > 0 and signals.mean_typing_interval_ms < 45:
        score += 0.25
        reasons.append("Unusually rapid typing cadence (possible scripted/coerced input)")
    elif signals.mean_typing_interval_ms > 900:
        score += 0.20
        reasons.append("High typing hesitation detected during amount entry")

    # Excessive paste events
    if signals.paste_count >= 2:
        score += 0.25
        reasons.append(f"Multiple paste events ({signals.paste_count}) during payment entry")
    elif signals.paste_count == 1:
        score += 0.10
        reasons.append("Paste event detected in payment flow")

    # High hesitation / pauses
    if signals.pause_count >= 3:
        score += 0.20
        reasons.append(f"Frequent interaction pauses ({signals.pause_count}) indicating uncertainty")

    # Repeated corrections / backspaces
    if signals.backspace_count >= 6 or signals.field_corrections >= 3:
        score += 0.20
        reasons.append("Repeated field edits and corrections detected")

    # Navigation back-and-forth
    if signals.navigation_back_count >= 2:
        score += 0.15
        reasons.append("Repeated navigation between payment steps")

    # Very short session (< 3s) for a payment
    if 0 < signals.session_duration_ms < 3000:
        score += 0.15
        reasons.append("Rushed payment session duration (< 3 seconds)")

    return BehaviourAssessment(score=round(min(score, 1.0), 3), reasons=reasons)
