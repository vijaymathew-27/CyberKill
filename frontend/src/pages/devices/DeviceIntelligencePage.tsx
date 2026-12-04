import { useMemo, useState } from "react";
import {
  Activity,
  Accessibility,
  AlertOctagon,
  AppWindow,
  ArrowRightLeft,
  CircleCheck,
  CircleSlash2,
  History,
  Info,
  Layers,
  MonitorSmartphone,
  RefreshCw,
  ScanSearch,
  ShieldAlert,
  Smartphone,
  Sparkles,
  Tablet,
  Terminal,
} from "lucide-react";
import { PageHeader, SectionCard } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";
import { Badge } from "../../components/ui/Badge";
import { DemoNotice } from "../../components/ui/DemoNotice";
import { ScoreGauge } from "../../components/ui/ScoreGauge";
import { Segmented } from "../../components/ui/Tabs";
import { useToast } from "../../components/ui/Toast";
import { api, type DeviceResult } from "../../services/intelligenceApi";
import { demoDeviceResult } from "../../services/demoResults";
import { devices } from "../../data/demo";
import type { DeviceRecord } from "../../types/domain";
import { cn, formatCurrency, relativeTime } from "../../lib/utils";

type Filter = "all" | "flagged" | "payment";

const signalRows = [
  { key: "activeRemoteSession", label: "Active remote session", icon: ArrowRightLeft },
  { key: "screenSharingActive", label: "Screen sharing", icon: MonitorSmartphone },
  { key: "accessibilityEnabled", label: "Accessibility service", icon: Accessibility },
  { key: "overlayActive", label: "Screen overlay", icon: Layers },
  { key: "duringPayment", label: "Coincides with payment", icon: Activity },
] as const;

export function DeviceIntelligencePage() {
  const toast = useToast();
  const [selectedId, setSelectedId] = useState(devices[0].id);
  const [filter, setFilter] = useState<Filter>("all");
  const [assessing, setAssessing] = useState(false);
  const [assessResult, setAssessResult] = useState<DeviceResult | null>(null);
  const [source, setSource] = useState<"live" | "demo">("demo");
  const [eventScope, setEventScope] = useState<"all" | "remote" | "security">("all");

  const visible = useMemo(
    () =>
      devices.filter((d) => {
        if (filter === "flagged") return d.riskLevel === "HIGH" || d.riskLevel === "CRITICAL";
        if (filter === "payment") return d.duringPayment;
        return true;
      }),
    [filter],
  );

  const device = devices.find((d) => d.id === selectedId) ?? devices[0];

  const endpointEvents = useMemo(() => {
    const seed = device.id.replace(/\D/g, "").slice(-4) || "0001";
    const rows: {
      id: string;
      time: string;
      scope: "remote" | "security";
      severity: "INFO" | "WARN" | "HIGH";
      message: string;
      detail: string;
    }[] = [
      { id: `EVT-${seed}-01`, time: "09:12:04", scope: "security", severity: "INFO", message: "Endpoint heartbeat received", detail: "Simulated agent heartbeat · posture nominal." },
    ];
    device.remoteApps.forEach((app, i) => {
      rows.push({
        id: `EVT-${seed}-0${i + 2}`,
        time: `09:1${3 + i}:${(22 + i * 9).toString().padStart(2, "0")}`,
        scope: "remote",
        severity: "WARN",
        message: `Remote-access application observed: ${app}`,
        detail: "Installation recorded for context · not evidence of misuse on its own.",
      });
    });
    if (device.activeRemoteSession)
      rows.push({ id: `EVT-${seed}-10`, time: "09:24:41", scope: "remote", severity: "HIGH", message: "Active remote session established", detail: device.duringPayment ? "Session overlaps an active payment window." : "No payment overlap recorded in this session." });
    if (device.screenSharingActive)
      rows.push({ id: `EVT-${seed}-11`, time: "09:25:08", scope: "remote", severity: "HIGH", message: "Screen sharing enabled", detail: "Remote viewer may observe on-screen banking content." });
    if (device.accessibilityEnabled)
      rows.push({ id: `EVT-${seed}-12`, time: "09:25:31", scope: "security", severity: "HIGH", message: "Accessibility service enabled", detail: "Service configuration changed · may permit UI observation." });
    if (device.overlayActive)
      rows.push({ id: `EVT-${seed}-13`, time: "09:26:02", scope: "security", severity: "HIGH", message: "Screen overlay rendered above banking app", detail: "Overlay capability observed · requires analyst interpretation." });
    if (device.paymentSessions[0])
      rows.push({ id: `EVT-${seed}-14`, time: device.paymentSessions[0].time, scope: "security", severity: "WARN", message: `Payment session opened · ${formatCurrency(device.paymentSessions[0].amount)}`, detail: `Session ${device.paymentSessions[0].sessionId} · outcome ${device.paymentSessions[0].outcome}.` });
    rows.push({
      id: `EVT-${seed}-15`,
      time: "09:31:17",
      scope: "security",
      severity: device.riskScore >= 0.65 ? "HIGH" : "INFO",
      message: `Device re-scored · ${device.riskScore.toFixed(2)}`,
      detail: "Combined telemetry posture re-evaluated for the unified risk engine.",
    });
    return rows;
  }, [device]);

  const visibleEvents = endpointEvents.filter((e) => eventScope === "all" || e.scope === eventScope);

  const runAssessment = async (d: DeviceRecord) => {
    setAssessing(true);
    setAssessResult(null);
    const payload = {
      remote_apps_installed: d.remoteApps,
      active_remote_session: d.activeRemoteSession,
      screen_sharing_active: d.screenSharingActive,
      accessibility_service_enabled: d.accessibilityEnabled,
      screen_overlay_active: d.overlayActive,
      during_payment_session: d.duringPayment,
    };
    try {
      const res = await api.deviceAnalyze(payload);
      setAssessResult(res);
      setSource("live");
      toast.success("Device assessment complete", `${res.risk_level} · score ${res.risk_score.toFixed(2)}`);
    } catch {
      const res = demoDeviceResult(payload);
      setAssessResult(res);
      setSource("demo");
      toast.warning("Device service offline — demo assessment shown", "Simulated telemetry only.");
    } finally {
      setAssessing(false);
    }
  };

  const critical = devices.filter((d) => d.riskLevel === "CRITICAL").length;
  const withRemote = devices.filter((d) => d.remoteApps.length > 0).length;
  const duringPayment = devices.filter((d) => d.duringPayment).length;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Intelligence · Device & Remote Access"
        title="Device Intelligence"
        subtitle="Correlate simulated device telemetry with payment sessions to detect remote-access coercion patterns."
        meta={
          <>
            <Badge tone="warn" dot>Simulated telemetry</Badge>
            <DemoNotice compact />
          </>
        }
        actions={
          <Button variant="secondary" onClick={() => runAssessment(device)} loading={assessing}>
            <RefreshCw className={cn("h-3.5 w-3.5", assessing && "animate-spin")} /> Assess selected device
          </Button>
        }
      />

      <div className="flex items-start gap-2.5 rounded-lg border border-warn/25 bg-warn/[0.05] px-4 py-3">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-warn" />
        <p className="text-[11px] leading-relaxed text-muted">
          <span className="font-medium text-ink">Interpretation guidance:</span> remote-access software is widely used
          for legitimate support and personal use. Its presence alone never proves malicious behaviour — risk requires
          corroborating signals such as an active session, overlay tampering, or coincident high-value payments.
          All telemetry on this page is synthetic.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: "Devices monitored", value: devices.length, icon: Smartphone },
          { label: "Critical risk", value: critical, icon: AlertOctagon },
          { label: "Remote-access apps", value: withRemote, icon: AppWindow },
          { label: "Payment-time overlap", value: duringPayment, icon: Activity },
        ].map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.label} className="glass-stat flex items-center gap-3 rounded-xl px-4 py-3">
              <span className="grid h-8 w-8 place-items-center rounded-lg border border-line bg-raised text-cyan">
                <Icon className="h-4 w-4" />
              </span>
              <div>
                <p className="text-[10px] tracking-wide text-faint uppercase">{s.label}</p>
                <p className="tnum text-base font-semibold text-ink">{s.value}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="space-y-3 xl:col-span-4">
          <SectionCard
            title="Device fleet"
            subtitle="Simulated enrolment records"
            icon={<MonitorSmartphone className="h-3.5 w-3.5" />}
            action={
              <Segmented
                value={filter}
                onChange={(v) => setFilter(v as Filter)}
                items={[
                  { id: "all", label: "All" },
                  { id: "flagged", label: "Flagged" },
                  { id: "payment", label: "Payment" },
                ]}
              />
            }
          >
            <ul className="space-y-2">
              {visible.map((d) => {
                const active = d.id === device.id;
                const Icon = d.platform.toLowerCase().includes("ios") || d.platform.toLowerCase().includes("android") ? Smartphone : Tablet;
                return (
                  <li key={d.id}>
                    <button
                      onClick={() => {
                        setSelectedId(d.id);
                        setAssessResult(null);
                      }}
                      className={cn(
                        "flex w-full cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition",
                        active
                          ? "border-cyan/40 bg-cyan/[0.06]"
                          : "border-line bg-canvas/40 hover:border-line-strong hover:bg-raised/60",
                      )}
                    >
                      <span className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-lg border", active ? "border-cyan/30 bg-cyan/10 text-cyan" : "border-line bg-raised text-muted")}>
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                          <span className="truncate text-xs font-medium text-ink">{d.name}</span>
                          {d.duringPayment && <Badge tone="warn">Payment</Badge>}
                        </span>
                        <span className="mt-0.5 block truncate text-[10px] text-faint">{d.owner} · {d.platform}</span>
                      </span>
                      <span className={cn("tnum text-xs font-semibold", d.riskScore >= 0.75 ? "text-crit" : d.riskScore >= 0.5 ? "text-warn" : d.riskScore >= 0.25 ? "text-brand-soft" : "text-ok")}>
                        {d.riskScore.toFixed(2)}
                      </span>
                    </button>
                  </li>
                );
              })}
              {visible.length === 0 && (
                <li className="rounded-lg border border-dashed border-line px-3 py-6 text-center text-[11px] text-faint">
                  No devices match this filter.
                </li>
              )}
            </ul>
          </SectionCard>

          <SectionCard title="Telemetry provenance" subtitle="What this view can and cannot show" icon={<Info className="h-3.5 w-3.5" />}>
            <ul className="space-y-2 text-[11px] leading-relaxed text-muted">
              <li>• Records are synthetic, generated for demonstration and training.</li>
              <li>• No real device identifiers, contacts or keystrokes are exposed.</li>
              <li>• Presence of remote-access apps is contextual, not conclusive.</li>
              <li>• Analyst review is required before any account restriction.</li>
            </ul>
          </SectionCard>
        </div>

        <div className="space-y-4 xl:col-span-8">
          <SectionCard
            title={device.name}
            subtitle={`${device.owner} · ${device.id}`}
            icon={<Smartphone className="h-3.5 w-3.5" />}
            action={<Badge tone={device.riskLevel === "CRITICAL" ? "crit" : device.riskLevel === "HIGH" ? "warn" : device.riskLevel === "MODERATE" ? "brand" : "ok"}>{device.riskLevel}</Badge>}
          >
            <div className="grid grid-cols-1 gap-5 md:grid-cols-[auto_1fr]">
              <div className="flex flex-col items-center border-b border-line/60 pb-4 md:border-r md:border-b-0 md:pr-6 md:pb-0">
                <ScoreGauge score={device.riskScore} label="Device risk" size={168} />
                <div className="mt-3 space-y-1 text-center text-[10px] text-faint">
                  <p>{device.platform}</p>
                  <p>Last seen {relativeTime(device.lastSeen)}</p>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <p className="mb-1.5 text-[10px] font-semibold tracking-wide text-faint uppercase">Telemetry indicators</p>
                  <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                    {signalRows.map((row) => {
                      const on = device[row.key];
                      const Icon = row.icon;
                      return (
                        <div
                          key={row.key}
                          className={cn(
                            "flex items-center justify-between gap-2 rounded-lg border px-3 py-2",
                            on ? "border-warn/25 bg-warn/[0.04]" : "border-line bg-canvas/40",
                          )}
                        >
                          <span className="flex items-center gap-2 text-[11px] text-muted">
                            <Icon className={cn("h-3.5 w-3.5", on ? "text-warn" : "text-faint")} /> {row.label}
                          </span>
                          <Badge tone={on ? "warn" : "muted"}>{on ? "Yes" : "No"}</Badge>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="mb-1.5 text-[10px] font-semibold tracking-wide text-faint uppercase">Remote-access applications</p>
                  {device.remoteApps.length ? (
                    <div className="flex flex-wrap gap-1.5">
                      {device.remoteApps.map((app) => (
                        <Badge key={app} tone="brand">{app}</Badge>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[11px] text-faint">No remote-access applications detected.</p>
                  )}
                  <p className="mt-1.5 text-[10px] leading-relaxed text-faint">
                    Installation is recorded for context only and does not imply misuse.
                  </p>
                </div>

                <div>
                  <p className="mb-1.5 text-[10px] font-semibold tracking-wide text-faint uppercase">Explainable alerts</p>
                  {device.alerts.length ? (
                    <ul className="space-y-1.5">
                      {device.alerts.map((a) => (
                        <li key={a} className="flex items-start gap-2 rounded-lg border border-line bg-canvas/40 px-3 py-2 text-[11px] leading-relaxed text-muted">
                          <ShieldAlert className="mt-0.5 h-3 w-3 shrink-0 text-warn" /> {a}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="flex items-center gap-2 text-[11px] text-ok">
                      <CircleCheck className="h-3.5 w-3.5" /> No alerts on this device.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </SectionCard>

          {assessResult && (
            <SectionCard
              title="Simulated assessment result"
              subtitle={source === "live" ? "Returned by device intelligence API" : "Demo fallback — API unreachable"}
              icon={<ScanSearch className="h-3.5 w-3.5" />}
              action={
                <>
                  <Badge tone={source === "live" ? "ok" : "warn"}>{source === "live" ? "LIVE" : "DEMO"}</Badge>
                  <Badge tone={assessResult.risk_score >= 0.75 ? "crit" : assessResult.risk_score >= 0.5 ? "warn" : "brand"}>{assessResult.risk_level}</Badge>
                </>
              }
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-[auto_1fr]">
                <ScoreGauge score={assessResult.risk_score} label="Assessment" size={150} />
                <div>
                  <p className="mb-2 text-[10px] font-semibold tracking-wide text-faint uppercase">Contributing factors</p>
                  <ul className="space-y-1.5">
                    {assessResult.reasons.map((r, i) => (
                      <li key={i} className="flex items-start gap-2 rounded-lg border border-line bg-canvas/40 px-3 py-2 text-[11px] leading-relaxed text-muted">
                        <Sparkles className="mt-0.5 h-3 w-3 shrink-0 text-cyan" /> {r}
                      </li>
                    ))}
                  </ul>
                  {assessResult.is_simulated_telemetry && (
                    <p className="mt-2 text-[10px] text-faint">Flagged as simulated telemetry by the assessment engine.</p>
                  )}
                </div>
              </div>
            </SectionCard>
          )}

          <SectionCard
            title="Payment-session correlation"
            subtitle="Device activity aligned to recent transactions"
            icon={<History className="h-3.5 w-3.5" />}
          >
            {device.paymentSessions.length ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[460px] text-left text-[11px]">
                  <thead>
                    <tr className="border-b border-line text-[9.5px] tracking-wide text-faint uppercase">
                      <th className="pb-2 pr-3 font-medium">Session</th>
                      <th className="pb-2 pr-3 font-medium">Amount</th>
                      <th className="pb-2 pr-3 font-medium">Time</th>
                      <th className="pb-2 font-medium">Outcome</th>
                    </tr>
                  </thead>
                  <tbody>
                    {device.paymentSessions.map((p) => (
                      <tr key={p.sessionId} className="border-b border-line/40 last:border-0">
                        <td className="py-2 pr-3 font-mono text-cyan">{p.sessionId}</td>
                        <td className="tnum py-2 pr-3 text-ink">{formatCurrency(p.amount)}</td>
                        <td className="py-2 pr-3 text-muted">{p.time}</td>
                        <td className="py-2 text-muted">{p.outcome}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="flex items-center gap-2 py-2 text-[11px] text-faint">
                <CircleSlash2 className="h-3.5 w-3.5" /> No payment sessions correlated with this device.
              </p>
            )}
          </SectionCard>
        </div>
      </div>

      <SectionCard
        title="Endpoint event stream"
        subtitle={`Derived telemetry for ${device.id} — synthetic replay, no content capture`}
        icon={<Terminal className="h-3.5 w-3.5" />}
        action={
          <div className="flex items-center gap-1.5">
            {(["all", "remote", "security"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setEventScope(f)}
                aria-pressed={eventScope === f}
                className={cn(
                  "cursor-pointer rounded border px-1.5 py-0.5 font-mono text-[9px] uppercase transition",
                  eventScope === f ? "border-cyan/40 bg-cyan/10 text-cyan" : "border-line bg-canvas/50 text-faint hover:text-muted",
                )}
              >
                {f}
              </button>
            ))}
          </div>
        }
        bodyClassName="p-0"
      >
        <div className="terminal max-h-[260px] overflow-y-auto p-2">
          {visibleEvents.map((e) => {
            const tone = e.severity === "HIGH" ? "text-crit" : e.severity === "WARN" ? "text-warn" : "text-cyan";
            return (
              <div key={e.id} className="rounded px-2 py-1.5 font-mono text-[10px] transition hover:bg-ink/[0.03]">
                <div className="flex items-start gap-2">
                  <span className="shrink-0 text-faint">{e.time}</span>
                  <span className={cn("w-[38px] shrink-0 text-[9px]", tone)}>{e.severity}</span>
                  <span className="w-[54px] shrink-0 text-[9px] text-brand-soft uppercase">{e.scope}</span>
                  <span className="min-w-0 flex-1 leading-snug text-ink">{e.message}</span>
                  <span className="shrink-0 text-[9px] text-cyan">{e.id}</span>
                </div>
                <p className="mt-0.5 pl-[102px] text-[9.5px] leading-relaxed text-faint">{e.detail}</p>
              </div>
            );
          })}
          {visibleEvents.length === 0 && (
            <p className="px-3 py-8 text-center font-mono text-[10px] text-faint">No events in this scope.</p>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/70 px-3 py-1.5 font-mono text-[9px] text-faint">
          <span>{visibleEvents.length} derived events · event IDs are synthetic</span>
          <span>Remote-access presence alone is not proof of malicious behaviour</span>
        </div>
      </SectionCard>
    </div>
  );
}
