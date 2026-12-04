const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "/api/v1";

export interface GraphAccount {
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

export interface GraphOverview {
  total_accounts: number;
  total_edges: number;
  connected_components: number;
  high_risk_count: number;
  watchlist_count: number;
  normal_count: number;
  top_flagged_accounts: GraphAccount[];
  is_synthetic_demo: boolean;
}

export interface GraphCluster {
  center_account_id: string;
  nodes: GraphAccount[];
  edges: { source: string; target: string; amount: number; count: number }[];
}

export async function fetchGraphOverview(): Promise<GraphOverview> {
  const res = await fetch(`${API_BASE}/graph/overview`);
  if (!res.ok) throw new Error(`Failed to load graph overview (${res.status})`);
  return res.json() as Promise<GraphOverview>;
}

export async function fetchGraphCluster(accountId: string): Promise<GraphCluster> {
  const res = await fetch(`${API_BASE}/graph/cluster/${encodeURIComponent(accountId)}`);
  if (!res.ok) throw new Error(`Failed to load cluster for ${accountId}`);
  return res.json() as Promise<GraphCluster>;
}
