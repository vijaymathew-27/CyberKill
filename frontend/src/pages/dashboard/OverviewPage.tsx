import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  Activity,
  AlertTriangle,
  CreditCard,
  FileSearch,
  Globe,
  MailWarning,
  Network,
  PhoneCall,
  Server,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { fetchHealth } from "../../services/api";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "/api/v1";

interface DashboardMetrics {
  total_incidents: number;
  high_risk_incidents: number;
  suspicious_payments: number;
  phishing_emails_detected: number;
  suspicious_domains: number;
  caller_reputation_alerts: number;
  suspicious_ip_indicators: number;
  potential_mule_accounts: number;
  remote_access_alerts: number;
}

export function OverviewPage() {
  const healthQuery = useQuery({
    queryKey: ["health"],
    queryFn: fetchHealth,
    refetchInterval: 30000,
  });

  const metricsQuery = useQuery({
    queryKey: ["dashboard-overview"],
    queryFn: async () => {
      const res = await fetch(`${API_BASE}/dashboard/overview`);
      if (!res.ok) throw new Error("Failed to load dashboard metrics");
      return res.json() as Promise<DashboardMetrics>;
    },
  });

  const m = metricsQuery.data;

  const cards = [
    { label: "Total Analysed Incidents", value: m?.total_incidents ?? 0, icon: FileSearch, to: "/investigations" },
    { label: "High-Risk Incidents", value: m?.high_risk_incidents ?? 0, icon: AlertTriangle, to: "/investigations" },
    { label: "Suspicious Payments", value: m?.suspicious_payments ?? 0, icon: CreditCard, to: "/investigations" },
    { label: "Phishing Emails Detected", value: m?.phishing_emails_detected ?? 0, icon: MailWarning, to: "/email" },
    { label: "Suspicious Domains / URLs", value: m?.suspicious_domains ?? 0, icon: Globe, to: "/websites" },
    { label: "Caller Reputation Alerts", value: m?.caller_reputation_alerts ?? 0, icon: PhoneCall, to: "/callers" },
    { label: "Suspicious IP Indicators", value: m?.suspicious_ip_indicators ?? 0, icon: Server, to: "/ip" },
    { label: "Potential Mule Accounts", value: m?.potential_mule_accounts ?? 0, icon: Network, to: "/graph" },
    { label: "Remote-Access Alerts", value: m?.remote_access_alerts ?? 0, icon: Smartphone, to: "/devices" },
  ];

  return (
    <div className="space-y-6">
      <div className="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-xl px-5 py-4">
        <div className="flex items-center gap-3">
          <Activity className="h-5 w-5 text-cyan" />
          <div>
            <h2 className="text-base font-semibold text-ink">
              CyberKill Security Operations Overview
            </h2>
            <p className="text-xs text-muted">
              Multi-layer digital fraud intelligence & KinesisGraph network monitoring
            </p>
          </div>
        </div>
        {healthQuery.data ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-ok/15 px-3 py-1 text-xs font-medium text-ok">
            <ShieldCheck className="h-3.5 w-3.5" />
            API & DB Operational ({healthQuery.data.database})
          </span>
        ) : (
          <span className="rounded-full bg-raised px-3 py-1 text-xs text-muted">
            Checking system health...
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <Link
              key={c.label}
              to={c.to}
              className="glass-card rounded-xl p-5 transition hover:border-line-strong"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted">{c.label}</span>
                <Icon className="h-4 w-4 text-cyan" />
              </div>
              <p className="tnum mt-2 text-2xl font-bold text-ink">
                {metricsQuery.isLoading ? "—" : c.value}
              </p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
