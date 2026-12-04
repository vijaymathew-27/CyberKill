export type RiskLevel = "LOW" | "MODERATE" | "HIGH" | "CRITICAL";
export type IncidentStatus = "New" | "Investigating" | "Escalated" | "Resolved" | "False Positive";
export type ThreatCategory =
  | "Caller"
  | "Email"
  | "Website"
  | "IP / Infrastructure"
  | "Device"
  | "Payment"
  | "Behavioural";

export type TimelineTone = "brand" | "cyan" | "ok" | "warn" | "crit" | "violet";

export interface TimelineEvent {
  time: string;
  title: string;
  detail: string;
  tone: TimelineTone;
}

export interface TransactionLine {
  id: string;
  amount: number;
  direction: "in" | "out";
  counterparty: string;
  time: string;
}

export interface Incident {
  id: string;
  title: string;
  category: ThreatCategory;
  riskLevel: RiskLevel;
  riskScore: number;
  status: IncidentStatus;
  analyst: string;
  openedAt: string;
  updatedAt: string;
  phone?: string;
  email?: string;
  domain?: string;
  ipAddresses: string[];
  deviceId?: string;
  accounts: string[];
  behaviourEvidence: string[];
  transactions: TransactionLine[];
  timeline: TimelineEvent[];
  recommendedAction: string;
  summary: string;
  confidence: number;
}

export interface AlertRow {
  id: string;
  category: ThreatCategory;
  entity: string;
  detail: string;
  riskLevel: RiskLevel;
  riskScore: number;
  detectedAt: string;
  status: IncidentStatus;
  analyst: string;
  incidentId: string;
}

export interface ModuleHealthRecord {
  key: string;
  name: string;
  status: "Operational" | "Degraded" | "Maintenance";
  latencyMs: number;
  uptime: number;
  processed24h: number;
  flagged24h: number;
}

export interface OrgRecord {
  id: string;
  name: string;
  sector: string;
  officialDomains: string[];
  mailInfrastructure: string[];
  ipRanges: string[];
  authorisedAsns: string[];
  dmarcPolicy: "reject" | "quarantine" | "none";
  verifiedDate: string;
  matchConfidence: number;
  contactEmail: string;
}

export interface BehaviourSession {
  id: string;
  createdAt: string;
  customer: string;
  channel: "Mobile app" | "Web" | "Branch tablet";
  amount: number;
  riskScore: number;
  riskLevel: RiskLevel;
  decision: string;
  recipient: string;
  recipientUpi: string;
  isNewBeneficiary: boolean;
  flagged: boolean;
  metrics: {
    sessionDurationMs: number;
    amountEntryMs: number;
    meanTypingIntervalMs: number;
    backspaceCount: number;
    pasteCount: number;
    pauseCount: number;
    fieldCorrections: number;
    navigationBackCount: number;
  };
  typingSeries: { label: string; intervalMs: number; baselineMs: number }[];
  pauseBuckets: { label: string; count: number; baseline: number }[];
  events: { time: string; label: string; detail: string; tone: TimelineTone }[];
  reasons: string[];
}

export interface DeviceRecord {
  id: string;
  name: string;
  platform: string;
  owner: string;
  lastSeen: string;
  riskScore: number;
  riskLevel: RiskLevel;
  remoteApps: string[];
  activeRemoteSession: boolean;
  screenSharingActive: boolean;
  accessibilityEnabled: boolean;
  overlayActive: boolean;
  duringPayment: boolean;
  alerts: string[];
  paymentSessions: { sessionId: string; amount: number; time: string; outcome: string }[];
}
