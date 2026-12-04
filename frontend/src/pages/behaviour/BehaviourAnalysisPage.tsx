import { useMemo, useState } from "react";
import {
  Activity,
  AlarmClock,
  ArrowLeftRight,
  Braces,
  ClipboardPaste,
  Download,
  Fingerprint,
  Gauge,
  Keyboard,
  LockKeyhole,
  MousePointerClick,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Timer,
} from "lucide-react";
import { PageHeader, SectionCard } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";
import { Badge, RiskBadge, StatusBadge } from "../../components/ui/Badge";
import { ProgressBar } from "../../components/ui/Feedback";
import { DemoNotice } from "../../components/ui/DemoNotice";
import { ScoreGauge } from "../../components/ui/ScoreGauge";
import { Segmented } from "../../components/ui/Tabs";
import { DualLineChart } from "../../components/charts/Charts";
import { useToast } from "../../components/ui/Toast";
import { api } from "../../services/intelligenceApi";
import { behaviourSessions } from "../../data/demo";
import type { BehaviourSession } from "../../types/domain";
import {
  cn,
  downloadText,
  formatCurrency,
  formatTime,
} from "../../lib/utils";

const metricDefs = [
  { key: "sessionDurationMs", label: "Session duration", icon: Timer, format: (v: number) => `${(v / 1000).toFixed(0)}s` },
  { key: "amountEntryMs", label: "Amount entry", icon: Keyboard, format: (v: number) => `${(v / 1000).toFixed(1)}s` },
  { key: "meanTypingIntervalMs", label: "Mean typing interval", icon: Activity, format: (v: number) => `${v.toFixed(0)}ms` },
  { key: "pasteCount", label: "Paste events", icon: ClipboardPaste, format: (v: number) => `${v}` },
  { key: "backspaceCount", label: "Backspaces", icon: RotateCcw, format: (v: number) => `${v}` },
  { key: "pauseCount", label: "Pauses", icon: AlarmClock, format: (v: number) => `${v}` },
  { key: "fieldCorrections", label: "Field edits", icon: Braces, format: (v: number) => `${v}` },
  { key: "navigationBackCount", label: "Back navigation", icon: ArrowLeftRight, format: (v: number) => `${v}` },
] as const;

export function BehaviourAnalysisPage() {
  const toast = useToast();
  const [filter, setFilter] = useState("all");
  const [selectedId, setSelectedId] = useState(behaviourSessions[0].id);
  const [running, setRunning] = useState(false);
  const [liveResult, setLiveResult] = useState<{ risk: number; level: string; decision: string; reasons: string[] } | null>(null);

  const filtered = useMemo(() => {
    if (filter === "flagged") return behaviourSessions.filter((s) => s.flagged);
    if (filter === "critical") return behaviourSessions.filter((s) => s.riskScore >= 0.75);
    return behaviourSessions;
  }, [filter]);

  const session: BehaviourSession = behaviourSessions.find((s) => s.id === selectedId) ?? behaviourSessions[0];

  const rerunAssessment = async () => {
    setRunning(true);
    try {
      const result = await api.behaviourAssess({
        session_id: session.id,
        recipient_id: "ACC-DEMO",
        recipient_name: session.recipient,
        recipient_upi: session.recipientUpi,
        is_new_beneficiary: session.isNewBeneficiary,
        amount: session.amount,
        currency: "INR",
        behaviour: {
          session_duration_ms: session.metrics.sessionDurationMs,
          amount_entry_ms: session.metrics.amountEntryMs,
          mean_typing_interval_ms: session.metrics.meanTypingIntervalMs,
          backspace_count: session.metrics.backspaceCount,
          paste_count: session.metrics.pasteCount,
          pause_count: session.metrics.pauseCount,
          field_corrections: session.metrics.fieldCorrections,
          navigation_back_count: session.metrics.navigationBackCount,
        },
      });
      setLiveResult({ risk: result.risk_score, level: result.risk_level, decision: result.decision, reasons: result.reasons });
      toast.success("Behavioural engine reassessed session", `Risk ${result.risk_score.toFixed(2)} · ${result.risk_level}`);
    } catch {
      setLiveResult({
        risk: session.riskScore,
        level: session.riskLevel,
        decision: session.decision,
        reasons: session.reasons,
      });
      toast.warning("Engine unreachable — demo risk result shown", "Derived features only; no raw keystrokes are ever stored.");
    } finally {
      setRunning(false);
    }
  };

  const typingData = session.typingSeries.map((p) => ({ label: p.label, primary: p.intervalMs, secondary: p.baselineMs }));
  const displayScore = liveResult?.risk ?? session.riskScore;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Intelligence · Behavioural Biometrics"
        title="Behaviour Analysis"
        subtitle="Analyse suspicious customer interaction patterns during a payment session using privacy-preserving derived features."
        meta={
          <>
            <Badge tone="cyan" dot>4 sessions in review</Badge>
            <DemoNotice compact />
          </>
        }
        actions={
          <>
            <Button
              variant="secondary"
              onClick={() => downloadText(`${session.id}.json`, JSON.stringify(session, null, 2))}
            >
              <Download className="h-3.5 w-3.5" /> Export session
            </Button>
            <Button variant="primary" onClick={rerunAssessment} loading={running}>
              <Sparkles className="h-3.5 w-3.5" /> Run assessment
            </Button>
          </>
        }
      />

      <div className="rounded-lg border border-cyan/20 bg-cyan/[0.05] px-4 py-2.5">
        <p className="flex items-start gap-2 text-[11px] leading-relaxed text-cyan/90">
          <LockKeyhole className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          Privacy by design: CyberKill evaluates derived timing, pause, paste and correction signals only. Raw
          passwords, PINs, OTPs and full keystroke content are never collected or displayed.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <SectionCard
          className="xl:col-span-4"
          title="Session queue"
          subtitle="Payments assessed by the behaviour engine"
          icon={<Fingerprint className="h-3.5 w-3.5" />}
          action={
            <Segmented
              size="sm"
              value={filter}
              onChange={setFilter}
              items={[
                { id: "all", label: "All" },
                { id: "flagged", label: "Flagged" },
                { id: "critical", label: "Critical" },
              ]}
            />
          }
          bodyClassName="p-2"
        >
          <ul className="space-y-1">
            {filtered.map((s) => {
              const active = s.id === session.id;
              return (
                <li key={s.id}>
                  <button
                    onClick={() => {
                      setSelectedId(s.id);
                      setLiveResult(null);
                    }}
                    className={cn(
                      "w-full cursor-pointer rounded-lg border px-3 py-2.5 text-left transition",
                      active
                        ? "border-brand/40 bg-brand/[0.08]"
                        : "border-transparent hover:border-line hover:bg-ink/[0.025]",
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] text-ink">{s.id}</span>
                      <RiskBadge score={s.riskScore} />
                    </div>
                    <p className="mt-1 text-[11px] text-muted">
                      {s.customer} · {s.channel}
                    </p>
                    <div className="mt-1.5 flex items-center justify-between text-[10px] text-faint">
                      <span className="tnum">{formatCurrency(s.amount)}</span>
                      <span>{formatTime(s.createdAt)}</span>
                    </div>
                    <ProgressBar
                      value={s.riskScore}
                      tone={s.riskScore >= 0.75 ? "crit" : s.riskScore >= 0.5 ? "warn" : "ok"}
                      className="mt-2"
                      label={`${s.id} risk`}
                    />
                  </button>
                </li>
              );
            })}
          </ul>
          {filtered.length === 0 && (
            <p className="px-4 py-10 text-center text-xs text-muted">No sessions match this filter.</p>
          )}
        </SectionCard>

        <div className="space-y-4 xl:col-span-8">
          <SectionCard
            title={`Session ${session.id}`}
            subtitle={`${session.customer} · ${session.channel} · opened ${formatTime(session.createdAt)}`}
            icon={<Gauge className="h-3.5 w-3.5" />}
            action={<StatusBadge status={session.flagged ? "Investigating" : "Resolved"} />}
          >
            <div className="grid grid-cols-1 gap-5 md:grid-cols-[auto_1fr]">
              <div className="flex flex-col items-center justify-center border-b border-line/60 pb-4 md:border-r md:border-b-0 md:pr-6 md:pb-0">
                <ScoreGauge score={displayScore} label="Behavioural risk" size={172} />
                <div className="mt-3 flex flex-col items-center gap-1 text-center">
                  <RiskBadge score={displayScore} />
                  <p className="text-[10px] text-faint">{liveResult?.decision ?? session.decision}</p>
                </div>
              </div>

              <div>
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <Badge tone={session.isNewBeneficiary ? "warn" : "ok"} dot>
                    {session.isNewBeneficiary ? "New beneficiary" : "Known beneficiary"}
                  </Badge>
                  <Badge tone="neutral">Recipient: {session.recipient}</Badge>
                  <Badge tone="neutral" className="font-mono">{session.recipientUpi}</Badge>
                </div>
                <dl className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {metricDefs.map((m) => {
                    const Icon = m.icon;
                    const value = session.metrics[m.key];
                    return (
                      <div key={m.key} className="rounded-lg border border-line bg-canvas/40 px-2.5 py-2">
                        <dt className="flex items-center gap-1 text-[9.5px] font-medium tracking-wide text-faint uppercase">
                          <Icon className="h-3 w-3" /> {m.label}
                        </dt>
                        <dd className="tnum mt-1 text-sm font-semibold text-ink">{m.format(value)}</dd>
                      </div>
                    );
                  })}
                </dl>
                <div className="mt-3 flex items-center justify-between rounded-lg border border-line bg-canvas/40 px-3 py-2">
                  <span className="text-[11px] text-muted">Transfer amount</span>
                  <span className="tnum text-sm font-semibold text-ink">{formatCurrency(session.amount)}</span>
                </div>
              </div>
            </div>
          </SectionCard>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <SectionCard
              title="Typing cadence"
              subtitle="Session intervals vs customer baseline"
              icon={<Activity className="h-3.5 w-3.5" />}
              action={
                <div className="flex items-center gap-3 text-[10px] text-muted">
                  <span className="flex items-center gap-1.5"><span className="h-0.5 w-3 bg-cyan" /> Session</span>
                  <span className="flex items-center gap-1.5"><span className="h-0.5 w-3 border-t border-dashed border-faint" /> Baseline</span>
                </div>
              }
            >
              <DualLineChart data={typingData} height={196} />
            </SectionCard>

            <SectionCard
              title="Pause distribution"
              subtitle="Pause counts by duration bucket vs baseline"
              icon={<AlarmClock className="h-3.5 w-3.5" />}
            >
              <div className="space-y-3">
                {session.pauseBuckets.map((b) => {
                  const max = Math.max(...session.pauseBuckets.map((x) => Math.max(x.count, x.baseline)), 1);
                  return (
                    <div key={b.label}>
                      <div className="mb-1 flex items-center justify-between text-[10px]">
                        <span className="text-muted">{b.label}</span>
                        <span className="tnum text-faint">
                          <span className="text-ink">{b.count}</span> / {b.baseline} baseline
                        </span>
                      </div>
                      <div className="flex h-2 items-center gap-1">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-ink/[0.04]">
                          <div
                            className={cn("h-full rounded-full", b.count > b.baseline * 2 ? "bg-warn" : "bg-cyan")}
                            style={{ width: `${(b.count / max) * 100}%` }}
                          />
                        </div>
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-ink/[0.04]">
                          <div className="h-full rounded-full bg-faint/50" style={{ width: `${(b.baseline / max) * 100}%` }} />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              <p className="mt-3 text-[10px] leading-relaxed text-faint">
                Longer pauses before confirmation can indicate a caller guiding the customer through a payment.
              </p>
            </SectionCard>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <SectionCard
              title="Why this session was flagged"
              subtitle="Explainable behavioural evidence"
              icon={<ShieldAlert className="h-3.5 w-3.5" />}
            >
              <ul className="space-y-2.5">
                {(liveResult?.reasons ?? session.reasons).map((reason, i) => (
                  <li key={i} className="flex items-start gap-2.5 rounded-lg border border-line bg-canvas/40 px-3 py-2.5">
                    <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-warn/15 text-[9px] font-bold text-warn">
                      {i + 1}
                    </span>
                    <span className="text-[11px] leading-relaxed text-muted">{reason}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-[10px] leading-relaxed text-faint">
                Behavioural evidence is one input to the unified risk score and is never used in isolation to
                classify fraud.
              </p>
            </SectionCard>

            <SectionCard
              title="Interaction timeline"
              subtitle="Derived events — no keystroke content"
              icon={<MousePointerClick className="h-3.5 w-3.5" />}
            >
              <ol className="relative space-y-3 border-l border-line pl-4">
                {session.events.map((e, i) => (
                  <li key={i} className="relative">
                    <span
                      className={cn(
                        "absolute top-1 -left-[21px] h-2 w-2 rounded-full ring-2 ring-panel",
                        e.tone === "crit" ? "bg-crit" : e.tone === "warn" ? "bg-warn" : e.tone === "ok" ? "bg-ok" : "bg-cyan",
                      )}
                    />
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] font-medium text-ink">{e.label}</p>
                      <span className="tnum text-[9.5px] text-faint">{e.time}</span>
                    </div>
                    <p className="mt-0.5 text-[10px] leading-relaxed text-muted">{e.detail}</p>
                  </li>
                ))}
              </ol>
            </SectionCard>
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-[10px] text-faint sm:grid-cols-4">
            {[
              { label: "Sessions analysed", value: "84,210" },
              { label: "Flagged (24h)", value: "412" },
              { label: "Median session", value: "58s" },
              { label: "False-positive rate", value: "2.1%" },
            ].map((s) => (
              <div key={s.label} className="rounded-lg border border-line bg-panel px-3 py-2.5">
                <p className="uppercase tracking-wide">{s.label}</p>
                <p className="tnum mt-1 text-base font-semibold text-ink">{s.value}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
