import { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, MessageSquareWarning, ShieldCheck } from "lucide-react";

const API_BASE = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api/v1";

interface SMSEventItem {
  id: number;
  sender_id: string;
  message_preview: string;
  authorized_content_scan: boolean;
  risk_score: number;
  risk_level: string;
  phishing_patterns: string[];
  suspicious_urls: string[];
  explanation: string;
  provider: string;
  data_state: string;
  created_at: string | null;
}

export function SMSIntelligencePage() {
  const [senderId, setSenderId] = useState("");
  const [messageText, setMessageText] = useState("");
  const [authorized, setAuthorized] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [events, setEvents] = useState<SMSEventItem[]>([]);
  const [result, setResult] = useState<SMSEventItem | null>(null);

  const loadEvents = async () => {
    const res = await fetch(`${API_BASE}/sms/events?data_state=LIVE,HISTORICAL`);
    if (res.ok) {
      const data = await res.json();
      setEvents(data.events || []);
    }
  };

  useEffect(() => {
    loadEvents();
  }, []);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!senderId.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/sms/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sender_id: senderId.trim(),
          message_text: messageText,
          authorized_content_scan: authorized,
          data_state: "LIVE",
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setResult(data);
        loadEvents();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-xl font-semibold text-ink">
          <MessageSquareWarning className="h-5 w-5 text-cyan" />
          Real-Time SMS Intelligence
        </h1>
        <p className="text-xs text-muted">
          Authorized SMS phishing analysis, URL extraction, and official provider webhook ingestion (Twilio).
        </p>
      </div>

      <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 text-xs text-amber-200">
        <strong>Privacy & Carrier Boundary:</strong> CyberKill only inspects SMS content when explicitly authorized by the user or received via an official connected provider webhook (<code className="text-cyan">/api/v1/sms/webhook/twilio</code>).
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <form onSubmit={handleAnalyze} className="space-y-4 rounded-xl border border-line bg-panel p-5">
          <h2 className="text-sm font-semibold text-ink">Analyze Suspicious SMS</h2>
          <div>
            <label className="block text-xs text-muted">Sender ID / Phone Number</label>
            <input
              value={senderId}
              onChange={(e) => setSenderId(e.target.value)}
              placeholder="e.g. +14155550199 or BANK-ALERT"
              className="mt-1 w-full rounded-lg border border-line bg-canvas px-3 py-2 text-xs text-ink"
              required
            />
          </div>
          <div>
            <label className="block text-xs text-muted">Message Text</label>
            <textarea
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              rows={4}
              placeholder="Paste suspicious SMS content..."
              className="mt-1 w-full rounded-lg border border-line bg-canvas px-3 py-2 text-xs text-ink"
            />
          </div>
          <label className="flex items-start gap-2 text-xs text-muted">
            <input
              type="checkbox"
              checked={authorized}
              onChange={(e) => setAuthorized(e.target.checked)}
              className="mt-0.5"
            />
            <span>I explicitly authorize CyberKill to scan this SMS message text for phishing patterns and malicious URLs.</span>
          </label>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-cyan px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan/90 disabled:opacity-50"
          >
            {submitting ? "Analyzing..." : "Run SMS Threat Analysis"}
          </button>

          {result && (
            <div className="rounded-lg border border-line bg-canvas p-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-ink">Risk Classification: {result.risk_level}</span>
                <span className="font-mono text-cyan">{(result.risk_score * 100).toFixed(0)}%</span>
              </div>
              <p className="mt-1 text-muted">{result.explanation}</p>
            </div>
          )}
        </form>

        <div className="rounded-xl border border-line bg-panel p-5">
          <h2 className="mb-3 text-sm font-semibold text-ink">Live SMS Activity</h2>
          {events.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <ShieldCheck className="h-8 w-8 text-muted" />
              <p className="mt-2 text-xs text-muted">No SMS events recorded yet.</p>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[360px] overflow-y-auto">
              {events.map((ev) => (
                <div key={ev.id} className="rounded-lg border border-line bg-canvas p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-semibold text-ink">{ev.sender_id}</span>
                    <span className="inline-flex items-center gap-1 rounded bg-panel px-2 py-0.5 text-[10px] font-semibold text-amber-400">
                      {ev.risk_level === "LOW" ? <CheckCircle2 className="h-3 w-3 text-emerald-400" /> : <AlertTriangle className="h-3 w-3" />}
                      {ev.risk_level} ({(ev.risk_score * 100).toFixed(0)}%)
                    </span>
                  </div>
                  <p className="mt-1 text-muted">{ev.explanation}</p>
                  <p className="mt-1 text-[10px] text-faint">Provider: {ev.provider} · {ev.created_at ? new Date(ev.created_at).toLocaleString() : ""}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
