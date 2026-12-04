import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  CalendarDays,
  ChevronRight,
  CircleDot,
  CreditCard,
  Globe2,
  MailWarning,
  Network,
  Pause,
  PhoneCall,
  Play,
  Radar,
  RefreshCw,
  ServerCog,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Terminal,
  Timer,
  Wifi,
} from "lucide-react";
import { PageHeader, SectionCard } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";
import { RiskBadge, StatusBadge, Badge } from "../../components/ui/Badge";
import { Select } from "../../components/ui/Field";
import { ProgressBar } from "../../components/ui/Feedback";
import { DemoNotice } from "../../components/ui/DemoNotice";
import {
  DistributionDonut,
  RiskDistributionBar,
  ThreatTimelineChart,
} from "../../components/charts/Charts";
import { NetworkActivityMap } from "../../components/visuals/NetworkActivityMap";
import { RiskHeatmap, type HeatmapRow } from "../../components/visuals/RiskHeatmap";
import { useToast } from "../../components/ui/Toast";
import { cn, compactNumber, formatPercent, formatTime, relativeTime } from "../../lib/utils";
import {
  incidents,
  moduleHealth,
  riskDistribution,
  threatDistribution,
  threatTimeline,
} from "../../data/demo";

const moduleRoutes: Record<string, string> = {
  behaviour: "/behaviour",
  graph: "/graph",
  caller: "/callers",
  email: "/email",
  website: "/websites",
  ip: "/ip",
  device: "/devices",
};

const rangeConfig = {
  "24h": { label: "last 24 hours", factor: 1, buckets: 24, suffix: "h" },
  "7d": { label: "last 7 days", factor: 6.4, buckets: 7, suffix: "d" },
  "30d": { label: "last 30 days", factor: 26.8, buckets: 10, suffix: "d" },
  qtr: { label: "this quarter", factor: 79.5, buckets: 12, suffix: "w" },
} as const;
type RangeKey = keyof typeof rangeConfig;

const posture = [
  { key: "critical", label: "Critical incidents", base: 148, tone: "crit", icon: ShieldAlert, to: "/alerts", note: "SLA triage 15m" },
  { key: "payments", label: "Suspicious payments", base: 412, tone: "warn", icon: CreditCard, to: "/behaviour", note: "behaviour engine" },
  { key: "network", label: "Financial network alerts", base: 287, tone: "cyan", icon: Network, to: "/graph", note: "mule clusters" },
  { key: "phishing", label: "Phishing threats", base: 356, tone: "warn", icon: MailWarning, to: "/email", note: "email + web" },
  { key: "caller", label: "Caller reputation flags", base: 198, tone: "cyan", icon: PhoneCall, to: "/callers", note: "social engineering" },
  { key: "ip", label: "IP reputation signals", base: 642, tone: "crit", icon: Globe2, to: "/ip", note: "proxy · hosting" },
  { key: "device", label: "Device security events", base: 241, tone: "warn", icon: Smartphone, to: "/devices", note: "endpoint telemetry" },
  { key: "domains", label: "Impersonation domains", base: 73, tone: "crit", icon: Radar, to: "/websites", note: "brand similarity" },
] as const;

const toneClasses = {
  crit: { text: "text-crit", border: "border-crit/25", bg: "bg-crit/[0.06]", iconBg: "bg-crit/10 border-crit/25" },
  warn: { text: "text-warn", border: "border-warn/25", bg: "bg-warn/[0.05]", iconBg: "bg-warn/10 border-warn/25" },
  cyan: { text: "text-cyan", border: "border-cyan/25", bg: "bg-cyan/[0.05]", iconBg: "bg-cyan/10 border-cyan/25" },
} as const;

interface LogLine {
  id: string;
  time: string;
  module: string;
  severity: "CRIT" | "HIGH" | "INFO";
  message: string;
  detail: string;
}

const signalLog: LogLine[] = [
  { id: "EVT-88412", time: "09:42:18", module: "KINESIS", severity: "CRIT", message: "Fan-in cluster threshold exceeded", detail: "14 senders → 4 accounts in 40m; pass-through 0.94. Synthetic demo event." },
  { id: "EVT-88409", time: "09:41:57", module: "EMAIL", severity: "HIGH", message: "Lookalike domain impersonating partner bank", detail: "DKIM alignment failure · SPF softfail · newly registered 6h ago." },
  { id: "EVT-88403", time: "09:41:22", module: "IP-INTEL", severity: "HIGH", message: "Datacenter ASN linked to 3 active cases", detail: "Hosting provider ASN · geolocation approximate · not proof of identity." },
  { id: "EVT-88398", time: "09:40:46", module: "DEVICE", severity: "HIGH", message: "Screen-sharing active during payment session", detail: "Remote-access app observed; requires analyst interpretation." },
  { id: "EVT-88391", time: "09:39:12", module: "CALLER", severity: "INFO", message: "Caller ID region mismatch recorded", detail: "Number region differs from customer profile · reputation only." },
  { id: "EVT-88387", time: "09:38:54", module: "FUSION", severity: "CRIT", message: "Unified risk crossed 0.80 threshold", detail: "Email + network + device signals correlated into incident." },
  { id: "EVT-88380", time: "09:38:11", module: "KINESIS", severity: "INFO", message: "Graph re-scored 12 connected accounts", detail: "Propagated risk from flagged seed account." },
  { id: "EVT-88374", time: "09:37:29", module: "WEB", severity: "HIGH", message: "Credential-harvest form pattern detected", detail: "Static analysis only · no page executed in analyst browser." },
  { id: "EVT-88369", time: "09:36:48", module: "BEHAVIOUR", severity: "INFO", message: "Paste + pause anomaly on new beneficiary", detail: "Derived timing features only · keystroke content never stored." },
];

const heatmapRows: HeatmapRow[] = [
  { label: "Payment", values: [0.32, 0.41, 0.38, 0.55, 0.62, 0.48, 0.71, 0.66, 0.52, 0.44, 0.38, 0.29] },
  { label: "KinesisGraph", values: [0.28, 0.35, 0.52, 0.61, 0.74, 0.69, 0.81, 0.72, 0.58, 0.47, 0.36, 0.31] },
  { label: "Email", values: [0.44, 0.51, 0.47, 0.62, 0.58, 0.72, 0.66, 0.54, 0.61, 0.49, 0.42, 0.36] },
  { label: "Caller", values: [0.22, 0.31, 0.29, 0.34, 0.42, 0.38, 0.45, 0.51, 0.43, 0.33, 0.27, 0.21] },
  { label: "IP / Infra", values: [0.38, 0.46, 0.63, 0.72, 0.68, 0.77, 0.84, 0.71, 0.62, 0.53, 0.41, 0.35] },
  { label: "Device", values: [0.18, 0.24, 0.27, 0.31, 0.36, 0.42, 0.39, 0.35, 0.29, 0.26, 0.22, 0.19] },
];

const heatColumns = ["00", "02", "04", "06", "08", "10", "12", "14", "16", "18", "20", "22"];

export function CommandCentrePage() {
  const navigate = useNavigate();
  const toast = useToast();
  const [range, setRange] = useState<RangeKey>("24h");
  const [refreshing, setRefreshing] = useState(false);
  const [updated, setUpdated] = useState(new Date());
  const [paused, setPaused] = useState(false);
  const [logFilter, setLogFilter] = useState("all");
  const [expandedLog, setExpandedLog] = useState<string | null>("EVT-88412");

  const cfg = rangeConfig[range];

  const refresh = () => {
    setRefreshing(true);
    window.setTimeout(() => {
      setRefreshing(false);
      setUpdated(new Date());
      toast.success("Posture refreshed", "Synthetic demo telemetry re-synchronised.");
    }, 900);
  };

  const changeRange = (value: RangeKey) => {
    setRange(value);
    toast.info("Time window applied", `Showing demo aggregates for the ${rangeConfig[value].label}.`);
  };

  const timeline = useMemo(() => {
    if (range === "24h") return threatTimeline;
    const totalNormal = threatTimeline.reduce((a, p) => a + p.normal, 0);
    const totalHigh = threatTimeline.reduce((a, p) => a + p.highRisk, 0);
    const labels =
      range === "7d"
        ? ["Fri", "Sat", "Sun", "Mon", "Tue", "Wed", "Thu"]
        : range === "30d"
          ? Array.from({ length: 10 }, (_, i) => `D${i * 3 + 1}`)
          : Array.from({ length: 12 }, (_, i) => `W${i + 1}`);
    return labels.map((label, i) => {
      const wave = 0.72 + 0.34 * Math.sin((i / labels.length) * Math.PI * 2 - 1.1);
      return {
        label,
        normal: Math.round((totalNormal * cfg.factor * wave) / labels.length),
        highRisk: Math.round((totalHigh * cfg.factor * wave) / labels.length),
      };
    });
  }, [range, cfg.factor]);

  const filteredLog = signalLog.filter((l) => logFilter === "all" || l.severity === logFilter);
  const critical = Math.round(148 * cfg.factor);
  const flaggedModules = moduleHealth.filter((m) => m.status !== "Operational").length;
  const recent = useMemo(
    () => [...incidents].sort((a, b) => +new Date(b.openedAt) - +new Date(a.openedAt)).slice(0, 6),
    [],
  );

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="SOC · Global Threat Monitoring"
        title="Security Command Centre"
        subtitle="Unified operational view across financial crime, network intelligence and digital forensics."
        meta={
          <>
            <Badge tone="ok" dot>Platform operational</Badge>
            <span className="inline-flex items-center gap-1.5 text-[11px] text-muted">
              <Timer className="h-3 w-3 text-faint" /> Synced {formatTime(updated)} IST
            </span>
            <DemoNotice compact />
          </>
        }
        actions={
          <>
            <div className="glass-input flex items-center gap-1.5 rounded-lg border border-line px-2">
              <CalendarDays className="h-3.5 w-3.5 text-faint" aria-hidden />
              <Select
                value={range}
                onChange={(e) => changeRange(e.target.value as RangeKey)}
                aria-label="Aggregate time window"
                className="h-8 border-0 bg-transparent pr-6 text-xs focus:ring-0"
              >
                <option value="24h">Last 24 hours</option>
                <option value="7d">Last 7 days</option>
                <option value="30d">Last 30 days</option>
                <option value="qtr">This quarter</option>
              </Select>
            </div>
            <Button variant="secondary" onClick={refresh} loading={refreshing}>
              <RefreshCw className="h-3.5 w-3.5" /> Refresh
            </Button>
          </>
        }
      />

      {flaggedModules > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-warn/20 bg-warn/[0.04] px-4 py-2.5">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warn" />
            <p className="text-[11px] text-muted">
              <span className="font-medium text-ink">{flaggedModules} module degraded.</span> Website Intelligence latency
              elevated at 246 ms — detection coverage remains within tolerance (demo telemetry).
            </p>
          </div>
          <Link to="/reports" className="inline-flex items-center gap-1 text-[11px] font-medium text-cyan hover:underline">
            Module analytics <ArrowUpRight className="h-3 w-3" />
          </Link>
        </div>
      )}

      <section className="glass-panel overflow-hidden rounded-xl">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line/70 px-4 py-3">
          <div className="flex items-center gap-2">
            <Radar className="h-4 w-4 text-cyan" aria-hidden />
            <div>
              <h2 className="text-sm font-semibold text-ink">Global threat posture</h2>
              <p className="text-[10px] text-faint">Severity counts across detection surfaces · {cfg.label} · simulated</p>
            </div>
          </div>
          <Badge tone="neutral" className="font-mono">{critical} critical open</Badge>
        </div>
        <div className="grid grid-cols-2 divide-x divide-y divide-line/50 sm:grid-cols-4 xl:grid-cols-8 xl:divide-y-0">
          {posture.map((p) => {
            const Icon = p.icon;
            const tone = toneClasses[p.tone];
            return (
              <Link
                key={p.key}
                to={p.to}
                className={cn(
                  "group relative flex flex-col gap-2 px-3.5 py-3 transition hover:bg-ink/[0.025]",
                  p.tone === "crit" && "bg-crit/[0.03]",
                )}
              >
                <div className="flex items-center justify-between">
                  <span className={cn("grid h-6 w-6 place-items-center rounded border", tone.iconBg, tone.text)}>
                    <Icon className="h-3.5 w-3.5" aria-hidden />
                  </span>
                  <ChevronRight className="h-3 w-3 text-faint opacity-0 transition group-hover:opacity-100" />
                </div>
                <div>
                  <p className="tnum text-xl font-semibold tracking-tight text-ink">
                    {compactNumber(Math.round(p.base * cfg.factor))}
                  </p>
                  <p className="mt-0.5 text-[10.5px] leading-tight text-muted">{p.label}</p>
                  <p className={cn("mt-1 font-mono text-[9px]", tone.text)}>{p.note}</p>
                </div>
              </Link>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line/70 px-4 py-2.5">
          <div className="flex items-center gap-2 text-[10px] text-faint">
            <CircleDot className="h-3 w-3 text-crit" />
            <span>
              {critical} critical incidents require review · finance-network alerts correlate across KinesisGraph and IP
              intelligence.
            </span>
          </div>
          <Link to="/alerts" className="text-[10px] font-medium text-cyan hover:underline">
            Open incident queue
          </Link>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <SectionCard
          className="xl:col-span-8"
          title="Live network activity"
          subtitle="Module-to-module telemetry topology — click a node to open its console"
          icon={<Network className="h-3.5 w-3.5" />}
          action={<Badge tone="cyan" dot>Simulated</Badge>}
          bodyClassName="p-2.5"
        >
          <NetworkActivityMap className="h-[320px]" />
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 px-1">
            <p className="text-[10px] text-faint">
              Edge intensity reflects synthetic event volume. Animated flows are demonstrative, not live traffic.
            </p>
            <Link to="/graph" className="inline-flex items-center gap-1 text-[10px] font-medium text-cyan hover:underline">
              Open KinesisGraph <ChevronRight className="h-3 w-3" />
            </Link>
          </div>
        </SectionCard>

        <SectionCard
          className="xl:col-span-4"
          title="Signal stream"
          subtitle="Correlated detection events — synthetic replay"
          icon={<Terminal className="h-3.5 w-3.5" />}
          action={
            <Button size="sm" variant="ghost" onClick={() => setPaused((v) => !v)} aria-pressed={paused}>
              {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
              {paused ? "Resume" : "Pause"}
            </Button>
          }
          bodyClassName="p-0"
        >
          <div className="flex items-center gap-1.5 border-b border-line/70 px-3 py-2">
            {["all", "CRIT", "HIGH", "INFO"].map((f) => (
              <button
                key={f}
                onClick={() => setLogFilter(f)}
                aria-pressed={logFilter === f}
                className={cn(
                  "cursor-pointer rounded border px-1.5 py-0.5 font-mono text-[9px] transition",
                  logFilter === f
                    ? "border-cyan/40 bg-cyan/10 text-cyan"
                    : "border-line bg-canvas/50 text-faint hover:text-muted",
                )}
              >
                {f === "all" ? "ALL" : f}
              </button>
            ))}
            <span className="ml-auto flex items-center gap-1.5 font-mono text-[9px] text-faint">
              <span className={cn("h-1.5 w-1.5 rounded-full", paused ? "bg-warn" : "live-dot bg-ok")} />
              {paused ? "PAUSED" : "REPLAYING"}
            </span>
          </div>
          <div className="terminal max-h-[298px] overflow-y-auto p-1">
            {filteredLog.map((line) => {
              const expanded = expandedLog === line.id;
              const tone =
                line.severity === "CRIT" ? "text-crit" : line.severity === "HIGH" ? "text-warn" : "text-cyan";
              return (
                <button
                  key={line.id}
                  onClick={() => setExpandedLog(expanded ? null : line.id)}
                  className={cn(
                    "block w-full cursor-pointer rounded px-2 py-1.5 text-left font-mono text-[10px] transition hover:bg-ink/[0.03]",
                    expanded && "bg-ink/[0.035]",
                  )}
                  aria-expanded={expanded}
                >
                  <span className="flex items-start gap-2">
                    <span className="shrink-0 text-faint">{line.time}</span>
                    <span className={cn("w-[52px] shrink-0 text-[9px]", tone)}>{line.severity}</span>
                    <span className="w-[68px] shrink-0 text-brand-soft">{line.module}</span>
                    <span className={cn("min-w-0 flex-1 leading-snug", expanded ? "text-ink" : "text-muted")}>
                      {line.message}
                    </span>
                  </span>
                  {expanded && (
                    <span className="mt-1 block pl-[122px] text-[9.5px] leading-relaxed text-faint">
                      {line.detail} <span className="text-cyan">[{line.id}]</span>
                    </span>
                  )}
                </button>
              );
            })}
            {filteredLog.length === 0 && (
              <p className="px-3 py-10 text-center font-mono text-[10px] text-faint">No events in this severity band.</p>
            )}
          </div>
          <div className="border-t border-line/70 px-3 py-1.5 font-mono text-[9px] text-faint">
            {paused ? "feed frozen — demo only" : `${filteredLog.length} events · no keystroke or credential content`}
          </div>
        </SectionCard>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <SectionCard
          className="xl:col-span-2"
          title="Threat activity timeline"
          subtitle={`Suspicious events · ${cfg.label} · normal vs high-risk`}
          icon={<Activity className="h-3.5 w-3.5" />}
          action={
            <div className="flex items-center gap-3 text-[10px] text-muted">
              <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-brand" /> Normal</span>
              <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-crit" /> High risk</span>
            </div>
          }
        >
          <ThreatTimelineChart data={timeline} height={248} />
        </SectionCard>

        <SectionCard
          title="Threat distribution"
          subtitle="Detections by intelligence source"
          icon={<Radar className="h-3.5 w-3.5" />}
        >
          <DistributionDonut data={threatDistribution} centerValue="9.8K" centerLabel="threats" height={168} />
          <div className="mt-4 flex items-center justify-between rounded-lg border border-line bg-canvas/40 px-3 py-2">
            <span className="text-[11px] text-muted">Payment-linked threats</span>
            <span className="tnum text-xs font-semibold text-crit">1,121</span>
          </div>
          <div className="mt-2 flex items-center justify-between rounded-lg border border-line bg-canvas/40 px-3 py-2">
            <span className="text-[11px] text-muted">Network-linked alerts</span>
            <span className="tnum text-xs font-semibold text-cyan">287</span>
          </div>
        </SectionCard>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <SectionCard
          className="xl:col-span-5"
          title="Risk intensity heatmap"
          subtitle="Hourly synthetic signal intensity per detection surface"
          icon={<Wifi className="h-3.5 w-3.5" />}
        >
          <RiskHeatmap rows={heatmapRows} columns={heatColumns} label="Signal intensity by module and hour" />
        </SectionCard>

        <SectionCard
          className="xl:col-span-3"
          title="Reputation watch"
          subtitle="Caller and IP network signals"
          icon={<Globe2 className="h-3.5 w-3.5" />}
          action={<Link to="/ip" className="text-[10px] text-cyan hover:underline">IP console</Link>}
        >
          <div className="space-y-3">
            {[
              { label: "Caller reputation", value: 0.72, detail: "Repeated social-engineering patterns", to: "/callers", tone: "warn" as const },
              { label: "IP reputation", value: 0.81, detail: "Datacenter ASN · active proxy signals", to: "/ip", tone: "crit" as const },
              { label: "Device posture", value: 0.46, detail: "Remote-access app during payment", to: "/devices", tone: "warn" as const },
            ].map((r) => (
              <Link key={r.label} to={r.to} className="block rounded-lg border border-line bg-canvas/40 px-3 py-2.5 transition hover:border-line-strong">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-ink">{r.label}</span>
                  <span className={cn("tnum text-[11px] font-semibold", r.tone === "crit" ? "text-crit" : "text-warn")}>
                    {formatPercent(r.value, 0)}
                  </span>
                </div>
                <ProgressBar value={r.value} tone={r.tone} className="mt-2" label={`${r.label} risk`} />
                <p className="mt-1.5 text-[9.5px] text-faint">{r.detail}</p>
              </Link>
            ))}
          </div>
          <p className="mt-3 text-[9px] leading-relaxed text-faint">
            Reputation and approximate infrastructure signals do not establish identity or real-time location.
          </p>
        </SectionCard>

        <SectionCard
          className="xl:col-span-4"
          title="Intelligence module health"
          subtitle="Engine status, latency and coverage"
          icon={<ServerCog className="h-3.5 w-3.5" />}
          action={<Link to="/reports" className="inline-flex items-center gap-1 text-[10px] text-cyan hover:underline">Analytics <ChevronRight className="h-3 w-3" /></Link>}
          bodyClassName="p-2"
        >
          <ul className="divide-y divide-line/50">
            {moduleHealth.map((m) => (
              <li key={m.key}>
                <Link to={moduleRoutes[m.key] ?? "/"} className="group flex items-center gap-2.5 rounded-lg px-2 py-2 transition hover:bg-ink/[0.03]">
                  <span
                    className={cn(
                      "h-1.5 w-1.5 shrink-0 rounded-full",
                      m.status === "Operational" ? "bg-ok" : m.status === "Degraded" ? "bg-warn" : "bg-faint",
                    )}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-[11px] font-medium text-ink">{m.name}</p>
                      <span className="tnum shrink-0 font-mono text-[9px] text-faint">{m.latencyMs}ms</span>
                    </div>
                    <div className="mt-1 flex items-center gap-2">
                      <ProgressBar
                        value={m.uptime / 100}
                        tone={m.status === "Operational" ? "ok" : "warn"}
                        className="max-w-[110px]"
                        label={`${m.name} uptime`}
                      />
                      <span className="tnum shrink-0 text-[9px] text-faint">{m.uptime.toFixed(2)}%</span>
                    </div>
                  </div>
                  <ChevronRight className="h-3 w-3 shrink-0 text-faint opacity-0 transition group-hover:opacity-100" />
                </Link>
              </li>
            ))}
          </ul>
        </SectionCard>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <SectionCard
          className="xl:col-span-2"
          title="Recent investigation activity"
          subtitle="Latest fused incidents requiring analyst action"
          icon={<ShieldAlert className="h-3.5 w-3.5" />}
          action={
            <Button variant="ghost" size="sm" onClick={() => navigate("/investigations")}>
              View all <ChevronRight className="h-3 w-3" />
            </Button>
          }
          bodyClassName="p-0"
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left">
              <thead>
                <tr className="border-b border-line">
                  {["Risk", "Incident", "Surface", "Confidence", "Opened", "Status"].map((h) => (
                    <th key={h} className="px-4 py-2.5 text-[10px] font-semibold tracking-[0.1em] text-faint uppercase">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {recent.map((i) => (
                  <tr
                    key={i.id}
                    onClick={() => navigate(`/investigations?incident=${i.id}`)}
                    tabIndex={0}
                    onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && navigate(`/investigations?incident=${i.id}`)}
                    className="cursor-pointer border-b border-line/50 transition last:border-0 hover:bg-ink/[0.025]"
                  >
                    <td className="px-4 py-2.5"><RiskBadge level={i.riskLevel} /></td>
                    <td className="px-4 py-2.5">
                      <p className="max-w-[290px] truncate text-[11px] font-medium text-ink">{i.title}</p>
                      <p className="font-mono text-[9.5px] text-faint">{i.id}</p>
                    </td>
                    <td className="px-4 py-2.5"><Badge tone="neutral">{i.category}</Badge></td>
                    <td className="tnum px-4 py-2.5 text-[11px] text-muted">{formatPercent(i.confidence, 0)}</td>
                    <td className="px-4 py-2.5 text-[11px] text-muted">{relativeTime(i.openedAt)}</td>
                    <td className="px-4 py-2.5"><StatusBadge status={i.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>

        <SectionCard
          title="Risk distribution"
          subtitle="Combined classification"
          icon={<CircleDot className="h-3.5 w-3.5" />}
          action={<Link to="/alerts" className="text-[10px] text-cyan hover:underline">Incidents</Link>}
        >
          <RiskDistributionBar counts={riskDistribution} />
          <div className="mt-4 rounded-lg border border-crit/20 bg-crit/[0.05] px-3 py-2.5">
            <p className="flex items-center gap-1.5 text-[10px] font-semibold tracking-wide text-crit uppercase">
              <ShieldCheck className="h-3 w-3" /> Attention required
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-muted">
              {critical} critical incidents require analyst review. Critical triage SLA target is 15 minutes (demo
              benchmark).
            </p>
          </div>
        </SectionCard>
      </div>

      <p className="px-1 pb-1 font-mono text-[9.5px] leading-relaxed text-faint">
        All counts, topologies, streams and timelines on this page are synthetic demonstration data. CyberKill does not
        claim real-time threat detection from this interface. Reputation signals are probabilistic and never proof of
        identity, location or malicious intent on their own.
      </p>
    </div>
  );
}
