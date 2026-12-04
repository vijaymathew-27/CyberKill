from abc import ABC, abstractmethod
import re
from dataclasses import dataclass


@dataclass
class CallerLookupResult:
    phone_number: str
    is_valid: bool
    caller_name: str | None
    category: str
    base_risk_score: float
    synthetic_report_count: int
    provider: str
    is_demo: bool
    reasons: list[str]


def normalize_phone(raw: str) -> tuple[str, bool]:
    cleaned = re.sub(r"[\s\-()]", "", raw.strip())
    is_valid = bool(re.match(r"^\+?\d{7,15}$", cleaned))
    return cleaned, is_valid


class CallerIntelligenceProvider(ABC):
    """Abstract provider interface for caller reputation lookups."""

    @abstractmethod
    def lookup(self, phone_number: str) -> CallerLookupResult:
        raise NotImplementedError


class MockCallerProvider(CallerIntelligenceProvider):
    """DEMO provider using a synthetic caller dataset."""

    SYNTHETIC_DB: dict[str, dict] = {
        "+919876543210": {
            "name": "Unknown (Reported Police Impersonator)",
            "category": "POLICE_IMPERSONATION",
            "risk": 0.90,
            "reports": 42,
            "reasons": ["Multiple reports of fake cyber-crime / digital arrest threats"],
        },
        "+919123456789": {
            "name": "Fake Bank KYC Desk",
            "category": "BANK_IMPERSONATION",
            "risk": 0.82,
            "reports": 27,
            "reasons": ["Reported for requesting OTPs and remote-access apps"],
        },
        "+919988776655": {
            "name": "Express Courier Customs Scam",
            "category": "COURIER_IMPERSONATION",
            "risk": 0.75,
            "reports": 18,
            "reasons": ["Reported for fake parcel customs fee demands"],
        },
        "+919000011111": {
            "name": "Verified Merchant Support",
            "category": "LEGITIMATE",
            "risk": 0.05,
            "reports": 0,
            "reasons": ["No suspicious reports in demo dataset"],
        },
    }

    def lookup(self, phone_number: str) -> CallerLookupResult:
        normalized, is_valid = normalize_phone(phone_number)
        if not is_valid:
            return CallerLookupResult(
                phone_number=normalized,
                is_valid=False,
                caller_name=None,
                category="INVALID_NUMBER",
                base_risk_score=0.0,
                synthetic_report_count=0,
                provider="MockCallerProvider (DEMO)",
                is_demo=True,
                reasons=["Invalid phone number format"],
            )

        entry = self.SYNTHETIC_DB.get(normalized)
        if entry:
            return CallerLookupResult(
                phone_number=normalized,
                is_valid=True,
                caller_name=entry["name"],
                category=entry["category"],
                base_risk_score=entry["risk"],
                synthetic_report_count=entry["reports"],
                provider="MockCallerProvider (DEMO)",
                is_demo=True,
                reasons=list(entry["reasons"]),
            )

        return CallerLookupResult(
            phone_number=normalized,
            is_valid=True,
            caller_name="Unlisted Caller",
            category="UNKNOWN",
            base_risk_score=0.15,
            synthetic_report_count=0,
            provider="MockCallerProvider (DEMO)",
            is_demo=True,
            reasons=["Number not found in synthetic threat registry"],
        )


class TruecallerProvider(CallerIntelligenceProvider):
    """Placeholder adapter for authorised Truecaller API integration."""

    def __init__(self, api_key: str | None = None) -> None:
        self.api_key = api_key

    def lookup(self, phone_number: str) -> CallerLookupResult:
        raise NotImplementedError(
            "TruecallerProvider requires authorised API credentials and documented endpoint access."
        )
