import type {
  AlertRow,
  BehaviourSession,
  DeviceRecord,
  Incident,
  ModuleHealthRecord,
  OrgRecord,
  RiskLevel,
  ThreatCategory,
} from "../types/domain";

export const DEMO_NOTICE =
  "DEMO DATA — synthetic values for demonstration only. Not real customer or threat intelligence.";

export const analysts = [
  "A. Raman",
  "J. Fernandes",
  "S. Kulkarni",
  "M. Iyer",
  "P. Nair",
  "Unassigned",
];

export const kpis = [
  {
    key: "transactions",
    label: "Transactions Analysed",
    value: 4286391,
    display: "4.28M",
    delta: 6.2,
    tone: "brand" as const,
    hint: "Payment sessions evaluated across all channels in the selected period.",
    to: "/behaviour",
  },
  {
    key: "high-risk",
    label: "High-Risk Incidents",
    value: 1284,
    display: "1,284",
    delta: 11.4,
    tone: "crit" as const,
    hint: "Incidents scored HIGH or CRITICAL by the unified risk engine.",
    to: "/alerts",
  },
  {
    key: "accounts",
    label: "Suspicious Accounts",
    value: 3417,
    display: "3,417",
    delta: 4.8,
    tone: "warn" as const,
    hint: "Accounts flagged by KinesisGraph network analysis.",
    to: "/graph",
  },
  {
    key: "phishing",
    label: "Phishing Threats",
    value: 9862,
    display: "9,862",
    delta: -3.1,
    tone: "cyan" as const,
    hint: "Emails and websites classified as phishing in the period.",
    to: "/email",
  },
  {
    key: "investigations",
    label: "Active Investigations",
    value: 218,
    display: "218",
    delta: 2.4,
    tone: "brand" as const,
    hint: "Incidents currently assigned and under analyst review.",
    to: "/investigations",
  },
  {
    key: "detection",
    label: "Overall Detection Rate",
    value: 0.974,
    display: "97.4%",
    delta: 0.6,
    tone: "ok" as const,
    hint: "Measured over the synthetic benchmark corpus. Demonstration metric.",
    to: "/reports",
  },
];

export const threatTimeline = [
  { label: "00:00", normal: 412, highRisk: 18 },
  { label: "01:00", normal: 388, highRisk: 14 },
  { label: "02:00", normal: 342, highRisk: 11 },
  { label: "03:00", normal: 318, highRisk: 9 },
  { label: "04:00", normal: 356, highRisk: 12 },
  { label: "05:00", normal: 471, highRisk: 19 },
  { label: "06:00", normal: 596, highRisk: 24 },
  { label: "07:00", normal: 782, highRisk: 33 },
  { label: "08:00", normal: 918, highRisk: 41 },
  { label: "09:00", normal: 1042, highRisk: 52 },
  { label: "10:00", normal: 1128, highRisk: 61 },
  { label: "11:00", normal: 1204, highRisk: 72 },
  { label: "12:00", normal: 1176, highRisk: 68 },
  { label: "13:00", normal: 1088, highRisk: 57 },
  { label: "14:00", normal: 1142, highRisk: 63 },
  { label: "15:00", normal: 1218, highRisk: 71 },
  { label: "16:00", normal: 1164, highRisk: 66 },
  { label: "17:00", normal: 1048, highRisk: 54 },
  { label: "18:00", normal: 932, highRisk: 47 },
  { label: "19:00", normal: 861, highRisk: 39 },
  { label: "20:00", normal: 744, highRisk: 31 },
  { label: "21:00", normal: 662, highRisk: 26 },
  { label: "22:00", normal: 578, highRisk: 22 },
  { label: "23:00", normal: 486, highRisk: 19 },
];

export const threatDistribution = [
  { name: "Caller", value: 2361, color: "var(--color-brand)" },
  { name: "Email", value: 2088, color: "var(--color-cyan)" },
  { name: "Website", value: 1764, color: "var(--color-highlight)" },
  { name: "IP", value: 1382, color: "var(--color-faint)" },
  { name: "Device", value: 1146, color: "var(--color-warn)" },
  { name: "Payment", value: 1121, color: "var(--color-crit)" },
];

export const riskDistribution = { critical: 148, high: 412, medium: 1190, low: 3842 };

export const moduleHealth: ModuleHealthRecord[] = [
  { key: "behaviour", name: "Behaviour Engine", status: "Operational", latencyMs: 38, uptime: 99.98, processed24h: 84210, flagged24h: 412 },
  { key: "graph", name: "KinesisGraph", status: "Operational", latencyMs: 64, uptime: 99.95, processed24h: 33140, flagged24h: 287 },
  { key: "caller", name: "Caller Intelligence", status: "Operational", latencyMs: 121, uptime: 99.91, processed24h: 12860, flagged24h: 198 },
  { key: "email", name: "Email Intelligence", status: "Operational", latencyMs: 88, uptime: 99.97, processed24h: 22480, flagged24h: 356 },
  { key: "website", name: "Website Intelligence", status: "Degraded", latencyMs: 246, uptime: 99.62, processed24h: 9870, flagged24h: 241 },
  { key: "ip", name: "IP Intelligence", status: "Operational", latencyMs: 54, uptime: 99.99, processed24h: 17630, flagged24h: 173 },
  { key: "device", name: "Device Intelligence", status: "Operational", latencyMs: 42, uptime: 99.96, processed24h: 6420, flagged24h: 96 },
];

export const incidents: Incident[] = [
  {
    id: "INC-2026-0412",
    title: "KYC impersonation call linked to mule network",
    category: "Caller",
    riskLevel: "CRITICAL",
    riskScore: 0.94,
    status: "Investigating",
    analyst: "A. Raman",
    openedAt: "2026-12-04T09:12:00Z",
    updatedAt: "2026-12-04T09:41:00Z",
    phone: "+91 98765 43210",
    email: "kyc-verify@hdfcbank-secure.in",
    domain: "hdfcbank-secure.in",
    ipAddresses: ["185.220.101.4", "45.133.1.22"],
    deviceId: "DEV-SHARED-1-0",
    accounts: ["ACC-0196", "ACC-0197", "ACC-0203"],
    behaviourEvidence: [
      "Caller active during ₹48,500 payment session",
      "New beneficiary added 42 seconds before transfer",
      "Paste event on UPI field and 9-second pause before confirmation",
    ],
    transactions: [
      { id: "TX-884201", amount: 48500, direction: "out", counterparty: "ACC-0196", time: "09:26" },
      { id: "TX-884337", amount: 47200, direction: "out", counterparty: "ACC-0197", time: "09:33" },
    ],
    timeline: [
      { time: "09:12", title: "Inbound call flagged", detail: "Caller reputation 0.91 — reported 214 times for KYC fraud.", tone: "warn" },
      { time: "09:18", title: "Payment session opened", detail: "Customer entered ₹48,500 transfer to a new beneficiary.", tone: "brand" },
      { time: "09:22", title: "Behavioral anomaly", detail: "Typing cadence 3.4× slower than baseline, paste on UPI field.", tone: "warn" },
      { time: "09:26", title: "Transfer initiated", detail: "Funds routed to ACC-0196, a 12-day-old mule account.", tone: "crit" },
      { time: "09:31", title: "KinesisGraph correlation", detail: "ACC-0196 shares device DEV-SHARED-1-0 with 6 accounts.", tone: "violet" },
      { time: "09:41", title: "Analyst assigned", detail: "A. Raman opened investigation and requested cooling-off.", tone: "cyan" },
    ],
    recommendedAction:
      "Hold the transfer, contact the customer through the registered channel, and escalate the connected mule cluster to the financial intelligence unit.",
    summary:
      "A customer was guided through a payment by a caller with a high fraud reputation. KinesisGraph connected the receiving account to a coordinated money-mule cluster sharing devices and rapid pass-through behaviour.",
    confidence: 0.93,
  },
  {
    id: "INC-2026-0411",
    title: "Lookalike bank domain in credential-harvest email",
    category: "Email",
    riskLevel: "HIGH",
    riskScore: 0.86,
    status: "Escalated",
    analyst: "J. Fernandes",
    openedAt: "2026-12-04T08:54:00Z",
    updatedAt: "2026-12-04T09:22:00Z",
    email: "security@hdfcbank-alerts.net",
    domain: "hdfcbank-alerts.net",
    ipAddresses: ["45.133.1.22"],
    accounts: [],
    behaviourEvidence: [
      "SPF softfail and DMARC policy none",
      "Reply-To domain differs from sender domain",
      "Credential request within urgent payment deadline copy",
    ],
    transactions: [],
    timeline: [
      { time: "08:54", title: "Email ingested", detail: "Sender lookalike similarity 0.91 to hdfcbank.com.", tone: "warn" },
      { time: "09:03", title: "Authentication failed", detail: "SPF softfail, DKIM missing, DMARC none.", tone: "crit" },
      { time: "09:14", title: "Link infrastructure correlated", detail: "Hosting ASN matches known bulletproof provider.", tone: "violet" },
      { time: "09:22", title: "Escalated", detail: "J. Fernandes escalated to takedown queue.", tone: "cyan" },
    ],
    recommendedAction:
      "Block sender domain at the gateway, notify customers who received the campaign, and submit the domain for takedown.",
    summary:
      "A phishing campaign impersonating HDFC Bank used a lookalike domain, failed authentication, and directed recipients to a credential-harvest page.",
    confidence: 0.9,
  },
  {
    id: "INC-2026-0410",
    title: "Remote-access session during high-value transfer",
    category: "Device",
    riskLevel: "CRITICAL",
    riskScore: 0.91,
    status: "Investigating",
    analyst: "S. Kulkarni",
    openedAt: "2026-12-04T08:31:00Z",
    updatedAt: "2026-12-04T09:05:00Z",
    phone: "+91 90000 12345",
    deviceId: "DEV-ANDROID-7741",
    ipAddresses: ["49.36.12.88"],
    accounts: ["ACC-0188"],
    behaviourEvidence: [
      "AnyDesk session active during payment confirmation",
      "Screen sharing and accessibility service enabled",
      "Overlay permission activated 6 minutes before transfer",
    ],
    transactions: [{ id: "TX-883902", amount: 96000, direction: "out", counterparty: "ACC-0188", time: "08:44" }],
    timeline: [
      { time: "08:31", title: "Remote app launched", detail: "AnyDesk process started on customer device.", tone: "warn" },
      { time: "08:38", title: "Overlay permission granted", detail: "Screen overlay enabled — possible UI tampering.", tone: "crit" },
      { time: "08:44", title: "Payment confirmed", detail: "₹96,000 transfer to a watchlisted account.", tone: "crit" },
      { time: "09:05", title: "Session blocked", detail: "Step-up authentication forced; session suspended.", tone: "ok" },
    ],
    recommendedAction:
      "Terminate remote session, force device re-enrolment, and contact the customer to confirm no OTP or credential was shared.",
    summary:
      "Simulated telemetry shows a remote-access tool active alongside screen sharing and overlay permissions during a high-value payment.",
    confidence: 0.88,
  },
  {
    id: "INC-2026-0409",
    title: "Mule cluster fan-in from 14 victim accounts",
    category: "Payment",
    riskLevel: "HIGH",
    riskScore: 0.83,
    status: "New",
    analyst: "Unassigned",
    openedAt: "2026-12-04T07:58:00Z",
    updatedAt: "2026-12-04T07:58:00Z",
    ipAddresses: [],
    deviceId: "DEV-SHARED-2-1",
    accounts: ["ACC-0204", "ACC-0205", "ACC-0206", "ACC-0207"],
    behaviourEvidence: [
      "Fan-in from 14 unique senders within 40 minutes",
      "Pass-through ratio 0.94 with 6-minute median dwell time",
      "Shared device across four cluster accounts",
    ],
    transactions: [
      { id: "TX-883611", amount: 124000, direction: "in", counterparty: "14 senders", time: "07:44" },
      { id: "TX-883702", amount: 118500, direction: "out", counterparty: "ACC-0207", time: "07:52" },
    ],
    timeline: [
      { time: "07:58", title: "Cluster detected", detail: "KinesisGraph flagged rapid fan-in and pass-through layering.", tone: "violet" },
      { time: "07:58", title: "Incident created", detail: "Awaiting analyst assignment.", tone: "brand" },
    ],
    recommendedAction:
      "Assign to financial crime team, freeze cluster accounts, and trace the originating victim payments for recovery.",
    summary:
      "KinesisGraph detected a coordinated mule cluster receiving payments from many victims and passing funds through newly opened accounts.",
    confidence: 0.86,
  },
  {
    id: "INC-2026-0408",
    title: "Tor exit node used for account takeover attempts",
    category: "IP / Infrastructure",
    riskLevel: "HIGH",
    riskScore: 0.79,
    status: "Investigating",
    analyst: "M. Iyer",
    openedAt: "2026-12-04T07:20:00Z",
    updatedAt: "2026-12-04T08:02:00Z",
    ipAddresses: ["185.220.101.4"],
    accounts: ["ACC-0112"],
    behaviourEvidence: [
      "12 login attempts from a known Tor exit node",
      "Credential stuffing pattern across 8 accounts",
      "IP geolocation inconsistent with customer region",
    ],
    transactions: [],
    timeline: [
      { time: "07:20", title: "Auth anomaly", detail: "Tor exit node triggered velocity rule.", tone: "warn" },
      { time: "07:36", title: "Pattern correlated", detail: "8 accounts targeted with reused credentials.", tone: "crit" },
      { time: "08:02", title: "Containment", detail: "Accounts locked pending verification.", tone: "ok" },
    ],
    recommendedAction:
      "Block the exit node range, force password resets, and enable step-up authentication for targeted accounts.",
    summary:
      "Credential-stuffing attempts originated from a Tor exit node. The IP indicator is corroborated by authentication and behaviour telemetry.",
    confidence: 0.81,
  },
  {
    id: "INC-2026-0407",
    title: "Phishing website impersonating payment gateway",
    category: "Website",
    riskLevel: "HIGH",
    riskScore: 0.84,
    status: "Investigating",
    analyst: "P. Nair",
    openedAt: "2026-12-04T06:44:00Z",
    updatedAt: "2026-12-04T07:31:00Z",
    domain: "secure-pay-verify.top",
    ipAddresses: ["45.133.1.22"],
    accounts: [],
    behaviourEvidence: [
      "Domain registered 5 days ago with privacy protection",
      "Lookalike similarity 0.88 to official payment gateway",
      "Login form posts credentials to a different origin",
    ],
    transactions: [],
    timeline: [
      { time: "06:44", title: "URL submitted", detail: "Phishing URL reported by customer support.", tone: "brand" },
      { time: "06:52", title: "Domain analysed", detail: "Suspicious TLD, new registration, obfuscated redirect.", tone: "warn" },
      { time: "07:31", title: "Takedown requested", detail: "Hosting provider notified.", tone: "cyan" },
    ],
    recommendedAction:
      "Add the domain to the blocklist, warn customers, and escalate for registrar takedown.",
    summary:
      "A newly registered lookalike domain hosts a credential-harvest page impersonating a payment gateway.",
    confidence: 0.87,
  },
  {
    id: "INC-2026-0406",
    title: "New beneficiary scam with paste-injected UPI ID",
    category: "Behavioural",
    riskLevel: "MODERATE",
    riskScore: 0.58,
    status: "Investigating",
    analyst: "A. Raman",
    openedAt: "2026-12-04T05:58:00Z",
    updatedAt: "2026-12-04T06:30:00Z",
    phone: "+91 91234 56789",
    ipAddresses: [],
    accounts: ["ACC-0154"],
    behaviourEvidence: [
      "UPI ID pasted instead of typed",
      "3 field corrections and 2 navigation-back events",
      "Payment amount changed twice after call began",
    ],
    transactions: [{ id: "TX-883410", amount: 22000, direction: "out", counterparty: "ACC-0154", time: "06:12" }],
    timeline: [
      { time: "05:58", title: "Behaviour risk elevated", detail: "Paste and correction signals above baseline.", tone: "warn" },
      { time: "06:12", title: "Contextual warning shown", detail: "Customer completed transfer after warning.", tone: "brand" },
      { time: "06:30", title: "Follow-up queued", detail: "Analyst to contact customer.", tone: "cyan" },
    ],
    recommendedAction:
      "Contact the customer to verify the beneficiary relationship and monitor the receiving account.",
    summary:
      "Behavioural signals suggest possible social-engineering during payment. Evidence is moderate and requires customer confirmation.",
    confidence: 0.68,
  },
  {
    id: "INC-2026-0405",
    title: "Bulk suspicious caller reports — loan scam",
    category: "Caller",
    riskLevel: "MODERATE",
    riskScore: 0.62,
    status: "New",
    analyst: "Unassigned",
    openedAt: "2026-12-04T04:36:00Z",
    updatedAt: "2026-12-04T04:36:00Z",
    phone: "+91 88001 22334",
    ipAddresses: [],
    accounts: [],
    behaviourEvidence: ["37 community reports in 24 hours", "Caller category: fraudulent loan approval"],
    transactions: [],
    timeline: [
      { time: "04:36", title: "Report threshold crossed", detail: "Community reports exceeded 30 in 24h.", tone: "warn" },
    ],
    recommendedAction: "Add the number to the warning list and monitor correlated payment sessions.",
    summary: "A phone number received a cluster of community fraud reports related to fake loan approvals.",
    confidence: 0.71,
  },
  {
    id: "INC-2026-0404",
    title: "Legitimate merchant misclassified — reviewed",
    category: "Payment",
    riskLevel: "LOW",
    riskScore: 0.18,
    status: "False Positive",
    analyst: "J. Fernandes",
    openedAt: "2026-12-03T19:12:00Z",
    updatedAt: "2026-12-03T20:04:00Z",
    ipAddresses: [],
    accounts: ["ACC-0176"],
    behaviourEvidence: ["High transaction volume consistent with merchant settlement"],
    transactions: [],
    timeline: [
      { time: "19:12", title: "Volume rule triggered", detail: "Merchant account exceeded daily threshold.", tone: "warn" },
      { time: "20:04", title: "Closed as false positive", detail: "Merchant verified against settlement records.", tone: "ok" },
    ],
    recommendedAction: "No action. Add merchant to volume-rule allowlist.",
    summary: "A legitimate merchant was flagged by a volume heuristic; analyst review confirmed normal settlement behaviour.",
    confidence: 0.22,
  },
  {
    id: "INC-2026-0403",
    title: "Email attachment with macro dropper",
    category: "Email",
    riskLevel: "HIGH",
    riskScore: 0.77,
    status: "Investigating",
    analyst: "M. Iyer",
    openedAt: "2026-12-03T18:22:00Z",
    updatedAt: "2026-12-03T18:55:00Z",
    email: "billing@vendor-invoices.co",
    domain: "vendor-invoices.co",
    ipAddresses: ["142.250.190.46"],
    accounts: [],
    behaviourEvidence: ["Macro-enabled attachment", "Sender domain registered 9 days ago", "Invoice urgency language"],
    transactions: [],
    timeline: [
      { time: "18:22", title: "Attachment sandboxed", detail: "Macro executes dropper on open.", tone: "crit" },
      { time: "18:55", title: "Gateway rule updated", detail: "Attachment hash blocked.", tone: "ok" },
    ],
    recommendedAction: "Quarantine campaign, block attachment hash, and notify affected recipients.",
    summary: "An invoice-themed email carried a macro dropper. Authentication partially passed, so content analysis was decisive.",
    confidence: 0.82,
  },
  {
    id: "INC-2026-0402",
    title: "Resolved: coordinated SIM-swap attempt",
    category: "Device",
    riskLevel: "HIGH",
    riskScore: 0.81,
    status: "Resolved",
    analyst: "S. Kulkarni",
    openedAt: "2026-12-03T14:10:00Z",
    updatedAt: "2026-12-03T16:42:00Z",
    phone: "+91 90000 77881",
    deviceId: "DEV-IOS-2210",
    ipAddresses: ["103.21.58.4"],
    accounts: ["ACC-0144"],
    behaviourEvidence: ["SIM reassignment followed by OTP request", "Device fingerprint change within 3 minutes"],
    transactions: [],
    timeline: [
      { time: "14:10", title: "SIM change detected", detail: "Carrier event ingested.", tone: "crit" },
      { time: "14:18", title: "Account frozen", detail: "Automatic containment applied.", tone: "ok" },
      { time: "16:42", title: "Resolved", detail: "Customer verified and new SIM registered.", tone: "ok" },
    ],
    recommendedAction: "Completed. Retain evidence for regulatory reporting.",
    summary: "A SIM-swap attempt was contained before any transfer. The customer re-verified identity and resumed access.",
    confidence: 0.84,
  },
  {
    id: "INC-2026-0401",
    title: "Impersonation email claiming account suspension",
    category: "Email",
    riskLevel: "CRITICAL",
    riskScore: 0.89,
    status: "Escalated",
    analyst: "P. Nair",
    openedAt: "2026-12-03T11:05:00Z",
    updatedAt: "2026-12-03T12:20:00Z",
    email: "support@secure-verify-account.com",
    domain: "secure-verify-account.com",
    ipAddresses: ["45.133.1.22"],
    accounts: [],
    behaviourEvidence: ["Threat language with account suspension deadline", "Sender domain unregistered with bank", "Credential form on linked page"],
    transactions: [],
    timeline: [
      { time: "11:05", title: "Campaign detected", detail: "412 recipients in the same wave.", tone: "crit" },
      { time: "11:42", title: "Domain correlated", detail: "Linked to bulletproof hosting ASN.", tone: "violet" },
      { time: "12:20", title: "Escalated", detail: "Legal and takedown teams engaged.", tone: "cyan" },
    ],
    recommendedAction: "Block the campaign, protect credential-entry pages, and complete takedown.",
    summary: "A high-volume impersonation campaign threatened account suspension to harvest credentials.",
    confidence: 0.91,
  },
];

export const alerts: AlertRow[] = incidents.slice(0, 9).map((incident, index) => ({
  id: `ALT-${9200 - index}`,
  category: incident.category,
  entity:
    incident.phone ??
    incident.email ??
    incident.domain ??
    incident.accounts[0] ??
    incident.deviceId ??
    incident.ipAddresses[0] ??
    "Unknown entity",
  detail: incident.title,
  riskLevel: incident.riskLevel,
  riskScore: incident.riskScore,
  detectedAt: incident.openedAt,
  status: incident.status,
  analyst: incident.analyst,
  incidentId: incident.id,
}));

export const organisations: OrgRecord[] = [
  {
    id: "hdfcbank",
    name: "HDFC Bank Ltd",
    sector: "Banking & Financial Services",
    officialDomains: ["hdfcbank.com", "hdfcbank.net"],
    mailInfrastructure: ["mx1.hdfcbank.com", "mx2.hdfcbank.com", "smtp-out.hdfcbank.com"],
    ipRanges: ["202.87.32.0/24", "203.197.44.0/24"],
    authorisedAsns: ["AS18207", "AS13335"],
    dmarcPolicy: "reject",
    verifiedDate: "2026-01-15",
    matchConfidence: 0.98,
    contactEmail: "fraud-alerts@hdfcbank.com",
  },
  {
    id: "google",
    name: "Google LLC",
    sector: "Cloud & Technology",
    officialDomains: ["google.com", "gmail.com"],
    mailInfrastructure: ["aspmx.l.google.com", "alt1.aspmx.l.google.com"],
    ipRanges: ["142.250.0.0/15", "172.217.0.0/16"],
    authorisedAsns: ["AS15169"],
    dmarcPolicy: "reject",
    verifiedDate: "2026-01-15",
    matchConfidence: 0.99,
    contactEmail: "security@google.com",
  },
  {
    id: "meridiantel",
    name: "Meridian Telecom",
    sector: "Telecommunications",
    officialDomains: ["meridiantel.in", "meridiantel.net"],
    mailInfrastructure: ["mx.meridiantel.in", "relay.meridiantel.net"],
    ipRanges: ["49.36.0.0/14", "103.21.58.0/24"],
    authorisedAsns: ["AS9498", "AS55410"],
    dmarcPolicy: "quarantine",
    verifiedDate: "2026-02-02",
    matchConfidence: 0.92,
    contactEmail: "abuse@meridiantel.in",
  },
  {
    id: "sentinelpay",
    name: "Sentinel Payments",
    sector: "Payment Gateway",
    officialDomains: ["sentinelpay.com", "checkout.sentinelpay.com"],
    mailInfrastructure: ["mail.sentinelpay.com"],
    ipRanges: ["198.51.100.0/24"],
    authorisedAsns: ["AS64501"],
    dmarcPolicy: "reject",
    verifiedDate: "2026-03-11",
    matchConfidence: 0.95,
    contactEmail: "trust@sentinelpay.com",
  },
  {
    id: "northstarretail",
    name: "Northstar Retail Group",
    sector: "Retail & E-commerce",
    officialDomains: ["northstar-retail.in"],
    mailInfrastructure: ["mx.northstar-retail.in"],
    ipRanges: ["203.0.113.0/24"],
    authorisedAsns: ["AS64510"],
    dmarcPolicy: "quarantine",
    verifiedDate: "2026-04-19",
    matchConfidence: 0.87,
    contactEmail: "security@northstar-retail.in",
  },
  {
    id: "reservetrust",
    name: "Reserve Trust Bank",
    sector: "Banking & Financial Services",
    officialDomains: ["reservetrust.bank", "reservetrust.co.in"],
    mailInfrastructure: ["mx1.reservetrust.bank", "mx2.reservetrust.bank"],
    ipRanges: ["192.0.2.0/24"],
    authorisedAsns: ["AS64520"],
    dmarcPolicy: "reject",
    verifiedDate: "2026-05-08",
    matchConfidence: 0.96,
    contactEmail: "fraud@reservetrust.bank",
  },
];

export const behaviourSessions: BehaviourSession[] = [
  {
    id: "SES-88421",
    createdAt: "2026-12-04T09:18:00Z",
    customer: "Customer #48213",
    channel: "Mobile app",
    amount: 48500,
    riskScore: 0.88,
    riskLevel: "CRITICAL",
    decision: "RECOMMEND_BLOCK_AND_REVIEW",
    recipient: "Vivek Enterprises",
    recipientUpi: "vivek.ent@okaxis",
    isNewBeneficiary: true,
    flagged: true,
    metrics: {
      sessionDurationMs: 214000,
      amountEntryMs: 16800,
      meanTypingIntervalMs: 412,
      backspaceCount: 14,
      pasteCount: 3,
      pauseCount: 6,
      fieldCorrections: 5,
      navigationBackCount: 2,
    },
    typingSeries: [
      { label: "0s", intervalMs: 210, baselineMs: 180 },
      { label: "20s", intervalMs: 280, baselineMs: 186 },
      { label: "40s", intervalMs: 460, baselineMs: 178 },
      { label: "60s", intervalMs: 720, baselineMs: 182 },
      { label: "80s", intervalMs: 540, baselineMs: 188 },
      { label: "100s", intervalMs: 930, baselineMs: 180 },
      { label: "120s", intervalMs: 680, baselineMs: 184 },
      { label: "140s", intervalMs: 820, baselineMs: 179 },
      { label: "160s", intervalMs: 460, baselineMs: 183 },
      { label: "180s", intervalMs: 390, baselineMs: 181 },
      { label: "200s", intervalMs: 340, baselineMs: 186 },
    ],
    pauseBuckets: [
      { label: "0–1s", count: 18, baseline: 22 },
      { label: "1–3s", count: 11, baseline: 9 },
      { label: "3–6s", count: 7, baseline: 2 },
      { label: "6–10s", count: 4, baseline: 1 },
      { label: ">10s", count: 3, baseline: 0 },
    ],
    events: [
      { time: "09:18:04", label: "Session started", detail: "Mobile app session opened.", tone: "brand" },
      { time: "09:18:42", label: "New beneficiary added", detail: "Recipient not in trusted list.", tone: "warn" },
      { time: "09:19:06", label: "Paste event", detail: "UPI ID pasted into field (3 total).", tone: "warn" },
      { time: "09:19:58", label: "Long pause", detail: "9.4s pause before confirming amount.", tone: "warn" },
      { time: "09:20:31", label: "Field corrections", detail: "5 corrections across payee and amount.", tone: "brand" },
      { time: "09:21:40", label: "Risk threshold exceeded", detail: "Behavioural score 0.88 — review recommended.", tone: "crit" },
    ],
    reasons: [
      "Typing cadence 2.1× slower than the customer baseline",
      "3 paste events on the beneficiary and UPI fields",
      "New beneficiary added 42 seconds before transfer",
      "High-value amount entered after an inbound call",
    ],
  },
  {
    id: "SES-88417",
    createdAt: "2026-12-04T08:44:00Z",
    customer: "Customer #12907",
    channel: "Web",
    amount: 12000,
    riskScore: 0.41,
    riskLevel: "MODERATE",
    decision: "CONTEXTUAL_WARNING",
    recipient: "R. Sharma",
    recipientUpi: "r.sharma@okhdfcbank",
    isNewBeneficiary: true,
    flagged: true,
    metrics: {
      sessionDurationMs: 96000,
      amountEntryMs: 6100,
      meanTypingIntervalMs: 232,
      backspaceCount: 5,
      pasteCount: 1,
      pauseCount: 2,
      fieldCorrections: 2,
      navigationBackCount: 1,
    },
    typingSeries: [
      { label: "0s", intervalMs: 190, baselineMs: 178 },
      { label: "10s", intervalMs: 210, baselineMs: 182 },
      { label: "20s", intervalMs: 320, baselineMs: 180 },
      { label: "30s", intervalMs: 280, baselineMs: 176 },
      { label: "40s", intervalMs: 240, baselineMs: 181 },
      { label: "50s", intervalMs: 265, baselineMs: 179 },
      { label: "60s", intervalMs: 225, baselineMs: 183 },
      { label: "70s", intervalMs: 240, baselineMs: 180 },
      { label: "80s", intervalMs: 218, baselineMs: 178 },
    ],
    pauseBuckets: [
      { label: "0–1s", count: 15, baseline: 16 },
      { label: "1–3s", count: 8, baseline: 7 },
      { label: "3–6s", count: 2, baseline: 2 },
      { label: "6–10s", count: 1, baseline: 1 },
      { label: ">10s", count: 0, baseline: 0 },
    ],
    events: [
      { time: "08:44:02", label: "Session started", detail: "Web banking session.", tone: "brand" },
      { time: "08:44:49", label: "New beneficiary", detail: "Added recipient R. Sharma.", tone: "warn" },
      { time: "08:45:12", label: "Contextual warning", detail: "Customer acknowledged warning.", tone: "warn" },
      { time: "08:45:38", label: "Payment submitted", detail: "₹12,000 transfer completed.", tone: "brand" },
    ],
    reasons: ["New beneficiary", "One paste event", "Moderate cadence deviation"],
  },
  {
    id: "SES-88399",
    createdAt: "2026-12-04T07:22:00Z",
    customer: "Customer #77104",
    channel: "Mobile app",
    amount: 1800,
    riskScore: 0.09,
    riskLevel: "LOW",
    decision: "ALLOW_WITH_MONITORING",
    recipient: "Metro Utilities",
    recipientUpi: "metro.util@okicici",
    isNewBeneficiary: false,
    flagged: false,
    metrics: {
      sessionDurationMs: 44000,
      amountEntryMs: 2900,
      meanTypingIntervalMs: 168,
      backspaceCount: 1,
      pasteCount: 0,
      pauseCount: 0,
      fieldCorrections: 0,
      navigationBackCount: 0,
    },
    typingSeries: [
      { label: "0s", intervalMs: 170, baselineMs: 174 },
      { label: "10s", intervalMs: 165, baselineMs: 172 },
      { label: "20s", intervalMs: 172, baselineMs: 176 },
      { label: "30s", intervalMs: 160, baselineMs: 173 },
    ],
    pauseBuckets: [
      { label: "0–1s", count: 9, baseline: 9 },
      { label: "1–3s", count: 1, baseline: 1 },
      { label: "3–6s", count: 0, baseline: 0 },
      { label: "6–10s", count: 0, baseline: 0 },
      { label: ">10s", count: 0, baseline: 0 },
    ],
    events: [
      { time: "07:22:01", label: "Session started", detail: "Recurring bill payment.", tone: "brand" },
      { time: "07:22:39", label: "Payment submitted", detail: "Known beneficiary, normal cadence.", tone: "ok" },
    ],
    reasons: ["Consistent with customer baseline"],
  },
  {
    id: "SES-88382",
    createdAt: "2026-12-04T06:15:00Z",
    customer: "Customer #33028",
    channel: "Branch tablet",
    amount: 65000,
    riskScore: 0.73,
    riskLevel: "HIGH",
    decision: "STRONG_WARNING_COOLING_OFF",
    recipient: "Global Invest Co",
    recipientUpi: "global.invest@okaxis",
    isNewBeneficiary: true,
    flagged: true,
    metrics: {
      sessionDurationMs: 186000,
      amountEntryMs: 12900,
      meanTypingIntervalMs: 365,
      backspaceCount: 9,
      pasteCount: 2,
      pauseCount: 4,
      fieldCorrections: 4,
      navigationBackCount: 3,
    },
    typingSeries: [
      { label: "0s", intervalMs: 220, baselineMs: 185 },
      { label: "20s", intervalMs: 310, baselineMs: 182 },
      { label: "40s", intervalMs: 480, baselineMs: 188 },
      { label: "60s", intervalMs: 640, baselineMs: 181 },
      { label: "80s", intervalMs: 520, baselineMs: 184 },
      { label: "100s", intervalMs: 700, baselineMs: 186 },
      { label: "120s", intervalMs: 410, baselineMs: 180 },
      { label: "140s", intervalMs: 350, baselineMs: 183 },
    ],
    pauseBuckets: [
      { label: "0–1s", count: 14, baseline: 18 },
      { label: "1–3s", count: 9, baseline: 7 },
      { label: "3–6s", count: 5, baseline: 2 },
      { label: "6–10s", count: 3, baseline: 1 },
      { label: ">10s", count: 1, baseline: 0 },
    ],
    events: [
      { time: "06:15:03", label: "Assisted session", detail: "Branch tablet session started.", tone: "brand" },
      { time: "06:16:22", label: "New investment beneficiary", detail: "High-value recipient added.", tone: "warn" },
      { time: "06:17:48", label: "Multiple back-navigation", detail: "3 navigation-back events.", tone: "warn" },
      { time: "06:18:09", label: "Cooling-off warning", detail: "Strong warning displayed to customer.", tone: "crit" },
    ],
    reasons: [
      "High-value transfer to a new beneficiary",
      "Multiple navigation-back and field-correction events",
      "Elevated pauses suggest guided interaction",
    ],
  },
];

export const devices: DeviceRecord[] = [
  {
    id: "DEV-ANDROID-7741",
    name: "Pixel 7a",
    platform: "Android 15",
    owner: "Customer #48213",
    lastSeen: "2026-12-04T09:31:00Z",
    riskScore: 0.91,
    riskLevel: "CRITICAL",
    remoteApps: ["AnyDesk", "TeamViewer QuickSupport"],
    activeRemoteSession: true,
    screenSharingActive: true,
    accessibilityEnabled: true,
    overlayActive: true,
    duringPayment: true,
    alerts: [
      "Active AnyDesk session during payment confirmation",
      "Screen overlay permission granted at 08:38",
      "Accessibility service enabled for an unrecognised app",
    ],
    paymentSessions: [
      { sessionId: "SES-88421", amount: 48500, time: "09:18", outcome: "Blocked — review" },
      { sessionId: "SES-88390", amount: 96000, time: "08:44", outcome: "Blocked — step-up auth" },
    ],
  },
  {
    id: "DEV-IOS-2210",
    name: "iPhone 14",
    platform: "iOS 18.2",
    owner: "Customer #12907",
    lastSeen: "2026-12-04T08:52:00Z",
    riskScore: 0.38,
    riskLevel: "MODERATE",
    remoteApps: ["TeamViewer QuickSupport"],
    activeRemoteSession: false,
    screenSharingActive: false,
    accessibilityEnabled: false,
    overlayActive: false,
    duringPayment: false,
    alerts: ["Remote-access app installed, no active session"],
    paymentSessions: [{ sessionId: "SES-88417", amount: 12000, time: "08:44", outcome: "Allowed with warning" }],
  },
  {
    id: "DEV-ANDROID-6612",
    name: "Samsung Galaxy S23",
    platform: "Android 14",
    owner: "Customer #77104",
    lastSeen: "2026-12-04T07:24:00Z",
    riskScore: 0.06,
    riskLevel: "LOW",
    remoteApps: [],
    activeRemoteSession: false,
    screenSharingActive: false,
    accessibilityEnabled: false,
    overlayActive: false,
    duringPayment: false,
    alerts: [],
    paymentSessions: [{ sessionId: "SES-88399", amount: 1800, time: "07:22", outcome: "Allowed" }],
  },
  {
    id: "DEV-TABLET-118",
    name: "Lenovo Tab P12",
    platform: "Android 14",
    owner: "Branch — Andheri East",
    lastSeen: "2026-12-04T06:20:00Z",
    riskScore: 0.64,
    riskLevel: "HIGH",
    remoteApps: ["AnyDesk"],
    activeRemoteSession: false,
    screenSharingActive: true,
    accessibilityEnabled: true,
    overlayActive: false,
    duringPayment: true,
    alerts: ["Screen sharing active in assisted branch session", "Accessibility service enabled"],
    paymentSessions: [{ sessionId: "SES-88382", amount: 65000, time: "06:15", outcome: "Cooling-off applied" }],
  },
];

export interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  time: string;
  unread: boolean;
  tone: "crit" | "warn" | "brand" | "ok";
}

export const notifications: NotificationItem[] = [
  { id: "n1", title: "Critical incident escalated", detail: "INC-2026-0412 requires analyst action.", time: "09:41", unread: true, tone: "crit" },
  { id: "n2", title: "KinesisGraph cluster detected", detail: "Fan-in of 14 senders into ACC-0204.", time: "07:58", unread: true, tone: "warn" },
  { id: "n3", title: "Website module latency", detail: "Website Intelligence elevated to 246 ms.", time: "07:31", unread: true, tone: "warn" },
  { id: "n4", title: "Daily intelligence digest ready", detail: "Reports & Analytics summary generated.", time: "06:00", unread: false, tone: "brand" },
  { id: "n5", title: "Takedown confirmed", detail: "Phishing domain secured-pay-verify.top removed.", time: "05:48", unread: false, tone: "ok" },
];

const riskPalette = ["var(--color-crit)", "var(--color-ok)", "var(--color-warn)", "var(--color-brand)"];

export const reportsTrend = [
  { label: "Mon", value: 1180, prevented: 940 },
  { label: "Tue", value: 1320, prevented: 1044 },
  { label: "Wed", value: 1264, prevented: 990 },
  { label: "Thu", value: 1480, prevented: 1182 },
  { label: "Fri", value: 1592, prevented: 1276 },
  { label: "Sat", value: 1218, prevented: 1004 },
  { label: "Sun", value: 1042, prevented: 872 },
];

export const detectionPerformance = [
  { label: "Jan", value: 94.1 },
  { label: "Feb", value: 94.8 },
  { label: "Mar", value: 95.4 },
  { label: "Apr", value: 95.9 },
  { label: "May", value: 96.3 },
  { label: "Jun", value: 96.1 },
  { label: "Jul", value: 96.8 },
  { label: "Aug", value: 97.0 },
  { label: "Sep", value: 97.2 },
  { label: "Oct", value: 97.1 },
  { label: "Nov", value: 97.4 },
  { label: "Dec", value: 97.4 },
];

export const modulePerformance = [
  { label: "Behaviour", value: 96.8, color: "var(--color-brand)" },
  { label: "KinesisGraph", value: 94.2, color: "var(--color-highlight)" },
  { label: "Caller", value: 91.4, color: "var(--color-highlight)" },
  { label: "Email", value: 97.9, color: "var(--color-cyan)" },
  { label: "Website", value: 95.1, color: "var(--color-warn)" },
  { label: "IP", value: 93.6, color: "var(--color-muted)" },
  { label: "Device", value: 92.7, color: "var(--color-ok)" },
];

export const incidentCategories = [
  { label: "Caller", value: 2361, color: "var(--color-brand)" },
  { label: "Email", value: 2088, color: "var(--color-cyan)" },
  { label: "Website", value: 1764, color: "var(--color-highlight)" },
  { label: "IP", value: 1382, color: "var(--color-faint)" },
  { label: "Device", value: 1146, color: "var(--color-warn)" },
  { label: "Payment", value: 1121, color: "var(--color-crit)" },
];

export const resolutionBreakdown = [
  { label: "Resolved", value: 68, color: "var(--color-ok)" },
  { label: "In progress", value: 21, color: "var(--color-cyan)" },
  { label: "Escalated", value: 8, color: "var(--color-warn)" },
  { label: "False positive", value: 3, color: "var(--color-faint)" },
];

export const detectionRates = riskPalette;

export const users = [
  { name: "A. Raman", role: "Senior Fraud Analyst", initials: "AR" },
  { name: "J. Fernandes", role: "Threat Investigator", initials: "JF" },
  { name: "S. Kulkarni", role: "Device Intelligence Lead", initials: "SK" },
  { name: "M. Iyer", role: "Infrastructure Analyst", initials: "MI" },
  { name: "P. Nair", role: "Email & Web Analyst", initials: "PN" },
];

export const threatCategoryOptions: ThreatCategory[] = [
  "Caller",
  "Email",
  "Website",
  "IP / Infrastructure",
  "Device",
  "Payment",
  "Behavioural",
];

export const riskLevelOptions: RiskLevel[] = ["CRITICAL", "HIGH", "MODERATE", "LOW"];

export interface DemoGraph {
  nodes: {
    id: string;
    label: string;
    riskScore: number;
    riskTier: "NORMAL" | "WATCHLIST" | "HIGH_RISK";
    isMerchant?: boolean;
    isCenter?: boolean;
  }[];
  links: { source: string; target: string; amount: number; count: number }[];
}

export const demoGraph: DemoGraph = (() => {
  const nodes: DemoGraph["nodes"] = [];
  const links: DemoGraph["links"] = [];

  const add = (n: DemoGraph["nodes"][number]) => nodes.push(n);
  const link = (source: string, target: string, amount: number, count = 1) =>
    links.push({ source, target, amount, count });

  const victims = ["VIC-01", "VIC-02", "VIC-03", "VIC-04", "VIC-05", "VIC-06", "VIC-07"];
  victims.forEach((id) =>
    add({ id, label: "Victim account", riskScore: 0.12, riskTier: "NORMAL" }),
  );

  const clusterA = ["ACC-1901", "ACC-1902", "ACC-1903", "ACC-1904", "ACC-1905", "ACC-1906"];
  clusterA.forEach((id, i) =>
    add({
      id,
      label: `Mule cluster A · ${i + 1}`,
      riskScore: [0.88, 0.94, 0.86, 0.79, 0.83, 0.9][i],
      riskTier: "HIGH_RISK",
      isCenter: id === "ACC-1902",
    }),
  );
  victims.forEach((v) => link(v, "ACC-1901", 24000 + Math.round(Math.random() * 22000)));
  for (let i = 0; i < clusterA.length - 1; i += 1) {
    link(clusterA[i], clusterA[i + 1], 58000 + i * 8000);
  }
  link("ACC-1902", "ACC-1905", 41000);
  link("ACC-1903", "ACC-1906", 36000);

  const clusterB = ["ACC-2001", "ACC-2002", "ACC-2003", "ACC-2004", "ACC-2005"];
  clusterB.forEach((id, i) =>
    add({
      id,
      label: `Mule cluster B · ${i + 1}`,
      riskScore: [0.72, 0.68, 0.75, 0.61, 0.66][i],
      riskTier: i === 0 || i === 2 ? "HIGH_RISK" : "WATCHLIST",
    }),
  );
  link("ACC-2001", "ACC-2002", 52000);
  link("ACC-2002", "ACC-2003", 48000);
  link("ACC-2003", "ACC-2004", 45500);
  link("ACC-2004", "ACC-2005", 42000);
  link("ACC-1904", "ACC-2001", 33000);

  const merchants = ["MER-01", "MER-02"];
  merchants.forEach((id) =>
    add({ id, label: "Verified merchant", riskScore: 0.05, riskTier: "NORMAL", isMerchant: true }),
  );
  link("VIC-01", "MER-01", 4200, 3);
  link("VIC-02", "MER-01", 2800, 2);
  link("VIC-03", "MER-02", 3600, 2);
  link("VIC-04", "MER-02", 1900, 1);

  const peers = ["ACC-3101", "ACC-3102", "ACC-3103", "ACC-3104"];
  peers.forEach((id) =>
    add({ id, label: "Retail account", riskScore: 0.18, riskTier: "NORMAL" }),
  );
  link("ACC-3101", "VIC-05", 2200);
  link("ACC-3102", "VIC-06", 3100);
  link("ACC-3103", "VIC-07", 1600);
  link("ACC-3104", "VIC-01", 2500);

  return { nodes, links };
})();

export const demoGraphAccounts: Record<
  string,
  {
    account_id: string;
    label: string;
    account_age_days: number;
    device_id: string;
    is_merchant: boolean;
    transaction_count: number;
    incoming_volume: number;
    outgoing_volume: number;
    unique_senders: number;
    unique_recipients: number;
    pass_through_ratio: number;
    velocity_per_day: number;
    shared_device_accounts: string[];
    risk_score: number;
    risk_tier: "NORMAL" | "WATCHLIST" | "HIGH_RISK";
    reasons: string[];
  }
> = Object.fromEntries(
  demoGraph.nodes.map((n, i) => [
    n.id,
    {
      account_id: n.id,
      label: n.label,
      account_age_days: n.riskScore > 0.6 ? 9 + (i % 30) : 420 + i * 17,
      device_id: n.riskScore > 0.6 ? `DEV-SHARED-${1 + (i % 3)}-${i % 2}` : `DEV-${n.id}`,
      is_merchant: Boolean(n.isMerchant),
      transaction_count: n.riskScore > 0.6 ? 38 + i * 7 : 6 + i,
      incoming_volume: n.riskScore > 0.6 ? 240000 + i * 41000 : 12000 + i * 900,
      outgoing_volume: n.riskScore > 0.6 ? 228000 + i * 39000 : 9500 + i * 700,
      unique_senders: n.riskScore > 0.6 ? 9 + (i % 6) : 1 + (i % 3),
      unique_recipients: n.riskScore > 0.6 ? 2 + (i % 3) : 1 + (i % 2),
      pass_through_ratio: n.riskScore > 0.6 ? 0.93 : 0.61,
      velocity_per_day: n.riskScore > 0.6 ? 1.8 : 0.07,
      shared_device_accounts:
        n.riskScore > 0.6 ? demoGraph.nodes.filter((x) => x.id !== n.id && x.riskScore > 0.6).slice(0, 3).map((x) => x.id) : [],
      risk_score: n.riskScore,
      risk_tier: n.riskTier,
      reasons:
        n.riskScore > 0.6
          ? [
              "High fan-in with pass-through ratio above 0.9",
              "Shared device across multiple recently opened accounts",
              "Short account age combined with high incoming volume",
            ]
          : ["Consistent transaction velocity for account age"],
    },
  ]),
);
