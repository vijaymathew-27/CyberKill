from abc import ABC, abstractmethod
import ipaddress
from dataclasses import dataclass
from typing import Any


@dataclass
class IPLookupResult:
    ip_address: str
    is_valid: bool
    is_public: bool
    country: str | None
    asn: str | None
    org: str | None
    is_vpn: bool
    is_proxy: bool
    is_tor: bool
    is_datacenter: bool
    risk_score: float
    provider: str
    is_demo: bool
    reasons: list[str]


class IPIntelligenceProvider(ABC):
    @abstractmethod
    def lookup(self, ip_address: str) -> IPLookupResult:
        raise NotImplementedError


class MockIPProvider(IPIntelligenceProvider):
    """DEMO IP intelligence provider using synthetic infrastructure records."""

    SYNTHETIC_IPS: dict[str, dict[str, Any]] = {
        "185.220.101.4": {
            "country": "DE",
            "asn": "AS205100",
            "org": "Tor Exit Node Network",
            "vpn": False,
            "proxy": True,
            "tor": True,
            "datacenter": True,
            "risk": 0.90,
            "reasons": ["Known Tor exit node", "High-risk anonymizing infrastructure"],
        },
        "45.133.1.22": {
            "country": "NL",
            "asn": "AS49981",
            "org": "Bulletproof Hosting Ltd",
            "vpn": True,
            "proxy": True,
            "tor": False,
            "datacenter": True,
            "risk": 0.80,
            "reasons": ["VPN/Proxy hosting indicator", "Datacenter infrastructure"],
        },
        "142.250.190.46": {
            "country": "US",
            "asn": "AS15169",
            "org": "Google LLC",
            "vpn": False,
            "proxy": False,
            "tor": False,
            "datacenter": True,
            "risk": 0.05,
            "reasons": ["Verified cloud/CDN ASN (Google LLC)"],
        },
    }

    def lookup(self, ip_address: str) -> IPLookupResult:
        ip_str = ip_address.strip()
        try:
            ip_obj = ipaddress.ip_address(ip_str)
        except ValueError:
            return IPLookupResult(
                ip_address=ip_str,
                is_valid=False,
                is_public=False,
                country=None,
                asn=None,
                org=None,
                is_vpn=False,
                is_proxy=False,
                is_tor=False,
                is_datacenter=False,
                risk_score=0.0,
                provider="MockIPProvider (DEMO)",
                is_demo=True,
                reasons=["Invalid IP address format"],
            )

        if not ip_obj.is_global:
            return IPLookupResult(
                ip_address=ip_str,
                is_valid=True,
                is_public=False,
                country="PRIVATE",
                asn="PRIVATE",
                org="Private/Reserved Network",
                is_vpn=False,
                is_proxy=False,
                is_tor=False,
                is_datacenter=False,
                risk_score=0.10,
                provider="MockIPProvider (DEMO)",
                is_demo=True,
                reasons=["Private or reserved IP range"],
            )

        entry = self.SYNTHETIC_IPS.get(ip_str)
        if entry:
            return IPLookupResult(
                ip_address=ip_str,
                is_valid=True,
                is_public=True,
                country=entry["country"],
                asn=entry["asn"],
                org=entry["org"],
                is_vpn=entry["vpn"],
                is_proxy=entry["proxy"],
                is_tor=entry["tor"],
                is_datacenter=entry["datacenter"],
                risk_score=entry["risk"],
                provider="MockIPProvider (DEMO)",
                is_demo=True,
                reasons=list(entry["reasons"]),
            )

        return IPLookupResult(
            ip_address=ip_str,
            is_valid=True,
            is_public=True,
            country="IN",
            asn="AS9498",
            org="Standard ISP Network",
            is_vpn=False,
            is_proxy=False,
            is_tor=False,
            is_datacenter=False,
            risk_score=0.15,
            provider="MockIPProvider (DEMO)",
            is_demo=True,
            reasons=["No threat indicators in synthetic IP dataset"],
        )


ORGANISATION_REGISTRY: dict[str, dict[str, Any]] = {
    "google": {
        "id": "google",
        "name": "Google LLC",
        "official_domains": ["google.com", "gmail.com"],
        "authorised_asns": ["AS15169"],
        "dmarc_policy": "reject",
        "verified_date": "2026-01-15",
    },
    "hdfcbank": {
        "id": "hdfcbank",
        "name": "HDFC Bank Ltd",
        "official_domains": ["hdfcbank.com", "hdfcbank.net"],
        "authorised_asns": ["AS18207", "AS13335"],
        "dmarc_policy": "reject",
        "verified_date": "2026-01-15",
    },
}


def verify_organisation_infrastructure(
    organisation_id: str,
    observed_domain: str | None = None,
    observed_asn: str | None = None,
) -> dict[str, Any]:
    org = ORGANISATION_REGISTRY.get(organisation_id.lower().strip())
    if not org:
        return {
            "organisation_id": organisation_id,
            "status": "INSUFFICIENT_EVIDENCE",
            "reasons": ["Organisation not found in Verified Infrastructure Registry"],
        }

    domain_match = (
        observed_domain.lower().strip() in org["official_domains"]
        if observed_domain
        else None
    )
    asn_match = (
        observed_asn.upper().strip() in org["authorised_asns"]
        if observed_asn
        else None
    )

    if domain_match is True and (asn_match is True or asn_match is None):
        status = "VERIFIED_MATCH"
        reasons = ["Observed domain matches official registry"]
    elif domain_match is False or asn_match is False:
        status = "MISMATCH"
        reasons = ["Observed domain or ASN does not match verified organisation infrastructure"]
    else:
        status = "PARTIAL_MATCH"
        reasons = ["Partial infrastructure evidence provided"]

    return {
        "organisation_id": org["id"],
        "organisation_name": org["name"],
        "status": status,
        "reasons": reasons,
        "registry_record": org,
    }
