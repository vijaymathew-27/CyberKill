import { apiRequest } from "./http";

export interface BackendHealth {
  status: string;
  app: string;
  environment: string;
  database: string;
}

export interface CallerResult {
  phone_number: string;
  is_valid: boolean;
  caller_name: string | null;
  category: string;
  risk_score: number;
  risk_level: string;
  report_count: number;
  provider: string;
  is_demo: boolean;
  warning_message: string | null;
  reasons: string[];
}

export interface LookalikeMatch {
  is_lookalike: boolean;
  matched_trusted: string | null;
  similarity: number;
  reason: string | null;
}

export interface EmailResult {
  report_id?: string;
  sender: string;
  reply_to: string | null;
  sender_domain: string | null;
  subject: string;
  lookalike_match: LookalikeMatch;
  spf_status: string;
  dkim_status: string;
  dmarc_status: string;
  links: string[];
  suspicious_links: string[];
  content_risk_indicators: string[];
  risk_score: number;
  classification: string;
  created_at?: string;
}

export interface UrlResult {
  report_id?: string;
  submitted_url: string;
  is_valid: boolean;
  ssrf_blocked: boolean;
  domain: string;
  uses_https: boolean;
  lookalike_match: LookalikeMatch | null;
  risk_score: number;
  classification: string;
  reasons: string[];
  created_at?: string;
}

export interface IpResult {
  report_id?: string;
  ip_address: string;
  is_valid: boolean;
  is_public: boolean;
  country: string | null;
  asn: string | null;
  org: string | null;
  is_vpn: boolean;
  is_proxy: boolean;
  is_tor: boolean;
  is_datacenter: boolean;
  risk_score: number;
  provider: string;
  is_demo: boolean;
  reasons: string[];
  reverse_dns?: string | null;
  created_at?: string;
}

export interface DeviceResult {
  report_id?: string;
  risk_score: number;
  risk_level: string;
  is_simulated_telemetry: boolean;
  reasons: string[];
  created_at?: string;
}

export interface OrgVerifyResult {
  organisation_id: string;
  organisation_name?: string;
  status: "VERIFIED_MATCH" | "PARTIAL_MATCH" | "MISMATCH" | "INSUFFICIENT_EVIDENCE";
  reasons: string[];
  registry_record?: {
    id: string;
    name: string;
    official_domains: string[];
    authorised_asns: string[];
    dmarc_policy: string;
    verified_date: string;
  };
}

export interface GraphAccountResult {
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
  incoming_transfers?: { from: string; amount: number; count: number }[];
  outgoing_transfers?: { to: string; amount: number; count: number }[];
}

export interface GraphOverviewResult {
  total_accounts: number;
  total_edges: number;
  connected_components: number;
  high_risk_count: number;
  watchlist_count: number;
  normal_count: number;
  top_flagged_accounts: GraphAccountResult[];
  is_synthetic_demo: boolean;
}

export interface GraphClusterResult {
  center_account_id: string;
  nodes: GraphAccountResult[];
  edges: { source: string; target: string; amount: number; count: number }[];
}

export interface BehaviourSignals {
  session_duration_ms: number;
  amount_entry_ms: number;
  mean_typing_interval_ms: number;
  backspace_count: number;
  paste_count: number;
  pause_count: number;
  field_corrections: number;
  navigation_back_count: number;
}

export interface BehaviourAssessResult {
  risk_score: number;
  behaviour_risk_score: number;
  risk_level: string;
  decision: string;
  reasons: string[];
  is_simulation: boolean;
}

export const api = {
  health: () => apiRequest<BackendHealth>("/health"),

  graphOverview: () => apiRequest<GraphOverviewResult>("/graph/overview"),
  graphCluster: (accountId: string) =>
    apiRequest<GraphClusterResult>(`/graph/cluster/${encodeURIComponent(accountId)}`),
  graphAccount: (accountId: string) =>
    apiRequest<GraphAccountResult>(`/graph/account/${encodeURIComponent(accountId)}`),

  callerLookup: (phoneNumber: string, activeCallDuringPayment: boolean) =>
    apiRequest<CallerResult>("/caller/analyze", {
      method: "POST",
      body: { phone_number: phoneNumber, active_call_during_payment: activeCallDuringPayment },
    }),
  callerReport: (phoneNumber: string, category: string, description: string) =>
    apiRequest<{ id: string }>("/caller/report", {
      method: "POST",
      body: { phone_number: phoneNumber, category, description },
    }),

  emailAnalyze: (payload: {
    subject?: string;
    sender?: string;
    reply_to?: string;
    body?: string;
    raw_eml?: string;
    raw_headers?: string;
  }) => apiRequest<EmailResult>("/email/analyze", { method: "POST", body: payload }),

  urlAnalyze: (url: string) => apiRequest<UrlResult>("/url/analyze", { method: "POST", body: { url } }),

  ipAnalyze: (ip: string) => apiRequest<IpResult>("/ip/analyze", { method: "POST", body: { ip_address: ip } }),

  orgVerify: (organisationId: string, observedDomain?: string, observedAsn?: string) =>
    apiRequest<OrgVerifyResult>("/organisation/verify", {
      method: "POST",
      body: {
        organisation_id: organisationId,
        observed_domain: observedDomain || undefined,
        observed_asn: observedAsn || undefined,
      },
    }),

  deviceAnalyze: (payload: {
    remote_apps_installed: string[];
    active_remote_session: boolean;
    screen_sharing_active: boolean;
    accessibility_service_enabled: boolean;
    screen_overlay_active: boolean;
    during_payment_session: boolean;
  }) => apiRequest<DeviceResult>("/device/analyze", { method: "POST", body: payload }),

  behaviourAssess: (payload: {
    session_id: string;
    recipient_id: string;
    recipient_name: string;
    recipient_upi: string;
    is_new_beneficiary: boolean;
    amount: number;
    currency: string;
    behaviour: BehaviourSignals;
  }) => apiRequest<BehaviourAssessResult>("/payment/assess", { method: "POST", body: payload }),

  incidents: () => apiRequest<{ id: string; risk_level: string; status: string }[]>("/intelligence/incidents"),

  updateIncident: (incidentId: string, payload: { status?: string; note?: string }) =>
    apiRequest<{ incident_id: string; status: string; notes: string[] }>(`/intelligence/report/${incidentId}`, {
      method: "PATCH",
      body: payload,
    }),
};
