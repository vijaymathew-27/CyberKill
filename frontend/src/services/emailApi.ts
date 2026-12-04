const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "/api/v1";

export interface EmailAnalysisResult {
  report_id: string;
  sender: string;
  reply_to: string | null;
  sender_domain: string | null;
  subject: string;
  lookalike_match: {
    is_lookalike: boolean;
    matched_trusted: string | null;
    similarity: number;
    reason: string | null;
  };
  spf_status: string;
  dkim_status: string;
  dmarc_status: string;
  links: string[];
  suspicious_links: { url: string; reason: string }[];
  content_risk_indicators: string[];
  risk_score: number;
  classification: string;
}

export async function analyzeEmail(payload: {
  raw_eml?: string;
  subject?: string;
  sender?: string;
  reply_to?: string;
  body?: string;
  raw_headers?: string;
}): Promise<EmailAnalysisResult> {
  const res = await fetch(`${API_BASE}/email/analyze`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`Email analysis failed (${res.status})`);
  return res.json() as Promise<EmailAnalysisResult>;
}
