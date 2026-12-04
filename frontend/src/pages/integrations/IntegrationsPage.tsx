import { useEffect, useState } from "react";
import { CheckCircle2, Plug, XCircle } from "lucide-react";

const API_BASE = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api/v1";

interface ProviderStatus {
  id: string;
  name: string;
  category: string;
  status: "CONNECTED" | "NOT_CONNECTED";
  mode: string;
  required_env: string[];
  description: string;
}

export function IntegrationsPage() {
  const [providers, setProviders] = useState<ProviderStatus[]>([]);
  const [connectedCount, setConnectedCount] = useState(0);

  useEffect(() => {
    fetch(`${API_BASE}/integrations/status`)
      .then((r) => (r.ok ? r.json() : { providers: [], connected_count: 0 }))
      .then((d) => {
        setProviders(d.providers || []);
        setConnectedCount(d.connected_count || 0);
      })
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-semibold text-ink">
            <Plug className="h-5 w-5 text-cyan" />
            Integrations & Data Sources
          </h1>
          <p className="text-xs text-muted">
            Honest connection status for external threat intelligence, email OAuth, and SMS/caller providers.
          </p>
        </div>
        <span className="rounded-full border border-line bg-panel px-3 py-1 text-xs text-ink">
          {connectedCount} / {providers.length} Connected
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {providers.map((p) => (
          <div key={p.id} className="rounded-xl border border-line bg-panel p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-muted">{p.category}</p>
                <h2 className="text-sm font-semibold text-ink">{p.name}</h2>
              </div>
              {p.status === "CONNECTED" ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-400">
                  <CheckCircle2 className="h-3 w-3" /> CONNECTED
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] font-semibold text-rose-400">
                  <XCircle className="h-3 w-3" /> NOT CONNECTED
                </span>
              )}
            </div>
            <p className="mt-2 text-xs text-muted">{p.description}</p>
            <div className="mt-3 border-t border-line pt-2 text-[11px] text-faint">
              Mode: <span className="text-ink">{p.mode}</span>
              <div className="mt-1">
                Required Env: <span className="font-mono text-cyan">{p.required_env.join(", ")}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
