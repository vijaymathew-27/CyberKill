import { organisations } from "../data/demo";
import type {
  CallerResult,
  DeviceResult,
  EmailResult,
  IpResult,
  OrgVerifyResult,
  UrlResult,
} from "./intelligenceApi";

export const demoCallerResult = (phone: string, activeCall: boolean): CallerResult => {
  const normalized = phone.replace(/[\s()-]/g, "");
  const knownHighRisk = ["+919876543210", "+919000012345", "+918800122334"].includes(normalized);
  const valid = /^\+?\d{7,15}$/.test(normalized);
  const risk = knownHighRisk ? (activeCall ? 0.94 : 0.86) : 0.24;
  return {
    phone_number: normalized || phone,
    is_valid: valid,
    caller_name: knownHighRisk ? "Suspected KYC impersonator" : "Unverified caller",
    category: knownHighRisk ? "KYC / BANK IMPERSONATION" : "UNCLASSIFIED",
    risk_score: risk,
    risk_level: risk >= 0.75 ? "CRITICAL" : risk >= 0.5 ? "HIGH" : risk >= 0.25 ? "MODERATE" : "LOW",
    report_count: knownHighRisk ? 214 : 3,
    provider: "MockCallerProvider (DEMO)",
    is_demo: true,
    warning_message: knownHighRisk
      ? "You are attempting a payment while interacting with a caller reported as suspicious. Verify the caller independently before proceeding."
      : null,
    reasons: knownHighRisk
      ? [
          "214 community reports citing bank KYC impersonation",
          "Number linked to 6 prior suspicious payment sessions",
          "Caller requests remote-access installation",
          activeCall ? "Active call correlated with an in-progress payment session" : "Prior active-call payment correlation",
        ]
      : ["Limited community reports", "No high-risk category identified in demo dataset"],
  };
};

export const demoEmailResult: EmailResult = {
  sender: "HDFC Bank Security <security@hdfcbank-alerts.net>",
  reply_to: "recovery@secure-mailer.co",
  sender_domain: "hdfcbank-alerts.net",
  subject: "URGENT: Your account will be suspended in 24 hours",
  lookalike_match: {
    is_lookalike: true,
    matched_trusted: "hdfcbank.com",
    similarity: 0.91,
    reason: "Extra characters inserted into a trusted banking domain (hdfcbank-alerts.net)",
  },
  spf_status: "SOFTFAIL",
  dkim_status: "MISSING",
  dmarc_status: "NONE",
  links: ["https://secure-verify-account.com/login", "https://hdfcbank-alerts.net/kyc"],
  suspicious_links: ["https://secure-verify-account.com/login"],
  content_risk_indicators: [
    "Urgency language with a 24-hour account suspension deadline",
    "Request to re-enter credentials through an external link",
    "Threat of permanent account closure",
    "Reply-To address uses an unrelated domain",
  ],
  risk_score: 0.88,
  classification: "HIGH_RISK_PHISHING",
};

export const demoUrlResult = (url: string): UrlResult => {
  let domain = url;
  try {
    domain = new URL(url.includes("://") ? url : `https://${url}`).hostname;
  } catch {
    /* keep input */
  }
  return {
    submitted_url: url,
    is_valid: true,
    ssrf_blocked: false,
    domain,
    uses_https: true,
    lookalike_match: {
      is_lookalike: true,
      matched_trusted: "sentinelpay.com",
      similarity: 0.88,
      reason: "Lookalike domain uses a hyphenated brand fragment and suspicious TLD",
    },
    risk_score: 0.84,
    classification: "HIGH_RISK_PHISHING_URL",
    reasons: [
      "Lookalike similarity of 0.88 to sentinelpay.com",
      "High-risk .top TLD commonly used for short-lived phishing",
      "Credential form posts to a different origin",
      "Certificate issued 4 days ago",
    ],
  };
};

export const demoIpResult = (ip: string): IpResult => {
  const tor = ip.startsWith("185.220.");
  const hosting = ip.startsWith("45.133.");
  const risk = tor ? 0.9 : hosting ? 0.8 : 0.15;
  return {
    ip_address: ip,
    is_valid: true,
    is_public: true,
    country: tor ? "DE" : hosting ? "NL" : "IN",
    asn: tor ? "AS205100" : hosting ? "AS49981" : "AS9498",
    org: tor ? "Tor Exit Node Network" : hosting ? "Bulletproof Hosting Ltd" : "Standard ISP Network",
    is_vpn: hosting,
    is_proxy: tor || hosting,
    is_tor: tor,
    is_datacenter: tor || hosting,
    risk_score: risk,
    provider: "MockIPProvider (DEMO)",
    is_demo: true,
    reverse_dns: tor ? "exit-4.tor-network.example" : hosting ? "srv-22.bulletproof.example" : "host.isp.example",
    reasons: tor
      ? ["Known Tor exit node", "High-risk anonymising infrastructure"]
      : hosting
        ? ["VPN/Proxy hosting indicator", "Datacenter infrastructure"]
        : ["No anonymising indicators in demo dataset"],
  };
};

export const demoDeviceResult = (payload: {
  remote_apps_installed: string[];
  active_remote_session: boolean;
  screen_sharing_active: boolean;
  accessibility_service_enabled: boolean;
  screen_overlay_active: boolean;
  during_payment_session: boolean;
}): DeviceResult => {
  let score = 0;
  const reasons: string[] = [];
  if (payload.remote_apps_installed.length > 0) {
    score += 0.12;
    reasons.push("Remote-access application installed");
  }
  if (payload.active_remote_session) {
    score += 0.3;
    reasons.push("Active remote-access session detected");
  }
  if (payload.screen_sharing_active) {
    score += 0.18;
    reasons.push("Screen sharing active");
  }
  if (payload.accessibility_service_enabled) {
    score += 0.2;
    reasons.push("Accessibility service enabled for an unrecognised app");
  }
  if (payload.screen_overlay_active) {
    score += 0.22;
    reasons.push("Screen overlay permission active — possible UI tampering");
  }
  if (payload.during_payment_session && score >= 0.4) {
    score += 0.15;
    reasons.push("Suspicious telemetry coincides with a payment session");
  }
  score = Math.min(1, Math.round(score * 100) / 100);
  return {
    risk_score: score,
    risk_level: score >= 0.75 ? "CRITICAL" : score >= 0.5 ? "HIGH" : score >= 0.25 ? "MODERATE" : "LOW",
    is_simulated_telemetry: true,
    reasons: reasons.length ? reasons : ["No high-risk device indicators in simulated telemetry"],
  };
};

export const demoOrgVerify = (
  organisationId: string,
  observedDomain?: string,
  observedAsn?: string,
): OrgVerifyResult => {
  const org = organisations.find((o) => o.id === organisationId.toLowerCase().trim());
  if (!org) {
    return {
      organisation_id: organisationId,
      status: "INSUFFICIENT_EVIDENCE",
      reasons: ["Organisation not found in Verified Infrastructure Registry"],
    };
  }
  const domainMatch = observedDomain
    ? org.officialDomains.includes(observedDomain.toLowerCase().trim())
    : undefined;
  const asnMatch = observedAsn ? org.authorisedAsns.includes(observedAsn.toUpperCase().trim()) : undefined;
  let status: OrgVerifyResult["status"] = "PARTIAL_MATCH";
  if (domainMatch === true && (asnMatch === true || asnMatch === undefined)) status = "VERIFIED_MATCH";
  else if (domainMatch === false || asnMatch === false) status = "MISMATCH";
  return {
    organisation_id: org.id,
    organisation_name: org.name,
    status,
    reasons:
      status === "VERIFIED_MATCH"
        ? ["Observed domain matches official registry"]
        : status === "MISMATCH"
          ? ["Observed domain or ASN does not match verified organisation infrastructure"]
          : ["Partial infrastructure evidence provided"],
    registry_record: {
      id: org.id,
      name: org.name,
      official_domains: org.officialDomains,
      authorised_asns: org.authorisedAsns,
      dmarc_policy: org.dmarcPolicy,
      verified_date: org.verifiedDate,
    },
  };
};
