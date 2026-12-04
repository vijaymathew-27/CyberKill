import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  ClipboardList,
  Clock3,
  Download,
  FileSearch,
  FileText,
  Fingerprint,
  Globe,
  Mail,
  MapPin,
  MessageSquarePlus,
  MonitorSmartphone,
  Phone,
  Search,
  ShieldAlert,
  Smartphone,
  Sparkles,
  UserRound,
  Wallet,
} from "lucide-react";
import { PageHeader, SectionCard } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";
import { Badge, RiskBadge, StatusBadge } from "../../components/ui/Badge";
import { DemoNotice } from "../../components/ui/DemoNotice";
import { SearchInput, Select, Textarea } from "../../components/ui/Field";
import { ScoreGauge } from "../../components/ui/ScoreGauge";
import { EmptyState } from "../../components/ui/Feedback";
import { useToast } from "../../components/ui/Toast";
import { incidents } from "../../data/demo";
import { api } from "../../services/intelligenceApi";
import type { Incident, IncidentStatus, RiskLevel } from "../../types/domain";
import { cn, formatCurrency, relativeTime, downloadText } from "../../lib/utils";

const statuses: IncidentStatus[] = ["New", "Investigating", "Escalated", "Resolved", "False Positive"];
const riskFilters: (RiskLevel | "ALL")[] = ["ALL", "CRITICAL", "HIGH", "MODERATE", "LOW"];

const statusToApi: Record<IncidentStatus, string> = {
  New: "OPEN",
  Investigating: "IN_REVIEW",
  Escalated: "IN_REVIEW",
  Resolved: "RESOLVED",
  "False Positive": "RESOLVED",
};

const toneDot: Record<string, string> = {
  brand: "bg-brand",
  cyan: "bg-cyan",
  ok: "bg-ok",
  warn: "bg-warn",
  crit: "bg-crit",
  violet: "bg-brand-soft",
};

export function InvestigationCentrePage() {
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const preset = params.get("incident");
  const [selectedId, setSelectedId] = useState(
    preset && incidents.some((i) => i.id === preset) ? preset : incidents[0].id,
  );
  const [search, setSearch] = useState("");
  const [risk, setRisk] = useState<RiskLevel | "ALL">("ALL");
  const [statusFilter, setStatusFilter] = useState<IncidentStatus | "ALL">("ALL");
  const [statusOverrides, setStatusOverrides] = useState<Record<string, IncidentStatus>>({});
  const [notes, setNotes] = useState<Record<string, string[]>>({});
  const [noteDraft, setNoteDraft] = useState("");
  const [savingNote, setSavingNote] = useState(false);

  const statusOf = (i: Incident) => statusOverrides[i.id] ?? i.status;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return incidents.filter((i) => {
      if (risk !== "ALL" && i.riskLevel !== risk) return false;
      if (statusFilter !== "ALL" && statusOf(i) !== statusFilter) return false;
      if (!q) return true;
      const hay = [
        i.id,
        i.title,
        i.category,
        i.phone ?? "",
        i.email ?? "",
        i.domain ?? "",
        i.deviceId ?? "",
        ...i.ipAddresses,
        ...i.accounts,
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [search, risk, statusFilter, statusOverrides]);

  const incident = incidents.find((i) => i.id === selectedId) ?? incidents[0];
  const currentStatus = statusOf(incident);
  const currentNotes = notes[incident.id] ?? [];

  const select = (id: string) => {
    setSelectedId(id);
    setNoteDraft("");
    setParams({ incident: id }, { replace: true });
  };

  const changeStatus = async (next: IncidentStatus) => {
    setStatusOverrides((prev) => ({ ...prev, [incident.id]: next }));
    toast.success("Case status updated", `${incident.id} → ${next}`);
    if (!incident.id.startsWith("INC-")) {
      try {
        await api.updateIncident(incident.id, { status: statusToApi[next] });
      } catch {
        toast.warning("Status saved locally", "Backend case could not be updated.");
      }
    }
  };

  const addNote = async () => {
    const text = noteDraft.trim();
    if (!text) return;
    setSavingNote(true);
    setNotes((prev) => ({ ...prev, [incident.id]: [...(prev[incident.id] ?? []), text] }));
    setNoteDraft("");
    if (!incident.id.startsWith("INC-")) {
      try {
        await api.updateIncident(incident.id, { note: text });
      } catch {
        toast.warning("Note kept locally", "Backend case could not be updated.");
      }
    } else {
      toast.success("Analyst note added", "Stored in this demo investigation file.");
    }
    setSavingNote(false);
  };

  const exportIncident = () => {
    const payload = {
      ...incident,
      status: currentStatus,
      analystNotes: currentNotes,
      exportedAt: new Date().toISOString(),
      note: "DEMO DATA — synthetic incident for demonstration only.",
    };
    downloadText(`${incident.id}.json`, JSON.stringify(payload, null, 2));
    toast.success("Investigation exported", `${incident.id}.json`);
  };

  const entityLinks = [
    incident.phone && { label: "Caller", value: incident.phone, icon: Phone, to: "/callers" },
    incident.email && { label: "Sender", value: incident.email, icon: Mail, to: "/email" },
    incident.domain && { label: "Domain", value: incident.domain, icon: Globe, to: "/websites" },
    ...incident.ipAddresses.map((ip) => ({ label: "IP", value: ip, icon: MapPin, to: "/ip" })),
    incident.deviceId && { label: "Device", value: incident.deviceId, icon: MonitorSmartphone, to: "/devices" },
    ...incident.accounts.map((acc) => ({ label: "Account", value: acc, icon: Wallet, to: "/graph" })),
  ].filter(Boolean) as { label: string; value: string; icon: typeof Phone; to: string }[];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Investigation · Case management"
        title="Threat Investigation Centre"
        subtitle="Central case file linking caller, email, website, infrastructure, device and payment evidence."
        meta={
          <>
            <Badge tone="cyan" dot>{incidents.length} demo cases</Badge>
            <DemoNotice compact />
          </>
        }
        actions={
          <>
            <Button variant="secondary" onClick={exportIncident}>
              <Download className="h-3.5 w-3.5" /> Export JSON
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="xl:col-span-4">
          <SectionCard
            title="Investigation queue"
            subtitle={`${filtered.length} of ${incidents.length} cases`}
            icon={<ClipboardList className="h-3.5 w-3.5" />}
            bodyClassName="space-y-3"
          >
            <SearchInput value={search} onChange={setSearch} placeholder="Search ID, entity, account…" ariaLabel="Search investigations" />
            <div className="grid grid-cols-2 gap-2">
              <Select aria-label="Filter by risk level" value={risk} onChange={(e) => setRisk(e.target.value as RiskLevel | "ALL")}>
                {riskFilters.map((r) => (
                  <option key={r} value={r}>{r === "ALL" ? "All risk levels" : r}</option>
                ))}
              </Select>
              <Select aria-label="Filter by status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as IncidentStatus | "ALL")}>
                <option value="ALL">All statuses</option>
                {statuses.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </Select>
            </div>

            <ul className="-mr-1 max-h-[620px] space-y-2 overflow-y-auto pr-1">
              {filtered.map((i) => {
                const active = i.id === incident.id;
                const st = statusOf(i);
                return (
                  <li key={i.id}>
                    <button
                      onClick={() => select(i.id)}
                      className={cn(
                        "w-full cursor-pointer rounded-lg border px-3 py-2.5 text-left transition",
                        active
                          ? "border-cyan/40 bg-cyan/[0.06]"
                          : "border-line bg-canvas/40 hover:border-line-strong hover:bg-raised/60",
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] text-faint">{i.id}</span>
                        <RiskBadge score={i.riskScore} />
                      </div>
                      <p className="mt-1 truncate text-xs font-medium text-ink">{i.title}</p>
                      <div className="mt-1.5 flex items-center justify-between gap-2">
                        <StatusBadge status={st} />
                        <span className="text-[10px] text-faint">{relativeTime(i.updatedAt)}</span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
            {filtered.length === 0 && (
              <EmptyState
                icon={<Search className="h-5 w-5" />}
                title="No matching cases"
                description="Adjust the search term or filters to find an investigation."
              />
            )}
          </SectionCard>
        </div>

        <div className="space-y-4 xl:col-span-8">
          <div className="glass-panel rounded-xl p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[11px] text-cyan">{incident.id}</span>
                  <Badge tone="neutral">{incident.category}</Badge>
                  <StatusBadge status={currentStatus} />
                  <RiskBadge level={incident.riskLevel} />
                </div>
                <h2 className="mt-2 text-lg font-semibold text-ink">{incident.title}</h2>
                <p className="mt-1 max-w-2xl text-xs leading-relaxed text-muted">{incident.summary}</p>
              </div>
              <div className="w-full shrink-0 sm:w-44">
                <Select aria-label="Case status" value={currentStatus} onChange={(e) => changeStatus(e.target.value as IncidentStatus)}>
                  {statuses.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </Select>
              </div>
            </div>

            <dl className="mt-4 grid grid-cols-2 gap-2 border-t border-line pt-4 sm:grid-cols-4">
              {[
                { label: "Assigned analyst", value: incident.analyst, icon: UserRound },
                { label: "Opened", value: relativeTime(incident.openedAt), icon: Clock3 },
                { label: "Linked events", value: `${incident.timeline.length}`, icon: FileText },
                { label: "Correlated entities", value: `${entityLinks.length}`, icon: Fingerprint },
              ].map((s) => {
                const Icon = s.icon;
                return (
                  <div key={s.label}>
                    <dt className="flex items-center gap-1 text-[9.5px] tracking-wide text-faint uppercase">
                      <Icon className="h-3 w-3" /> {s.label}
                    </dt>
                    <dd className="mt-0.5 truncate text-xs text-ink">{s.value}</dd>
                  </div>
                );
              })}
            </dl>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <SectionCard title="Risk & confidence" subtitle="Unified assessment of correlated evidence" icon={<ShieldAlert className="h-3.5 w-3.5" />}>
              <div className="flex items-center gap-4">
                <ScoreGauge score={incident.riskScore} label="Unified risk" size={150} />
                <div className="flex-1 space-y-3">
                  <div>
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-faint">Detection confidence</span>
                      <span className="tnum text-ink">{Math.round(incident.confidence * 100)}%</span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-canvas">
                      <div className="h-full rounded-full bg-cyan" style={{ width: `${incident.confidence * 100}%` }} />
                    </div>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold tracking-wide text-faint uppercase">Recommended action</p>
                    <p className="mt-1 text-[11px] leading-relaxed text-muted">{incident.recommendedAction}</p>
                  </div>
                </div>
              </div>
            </SectionCard>

            <SectionCard title="Linked entities" subtitle="Open each module for deeper signal" icon={<Fingerprint className="h-3.5 w-3.5" />}>
              <ul className="space-y-1.5">
                {entityLinks.map((e) => {
                  const Icon = e.icon;
                  return (
                    <li key={`${e.label}-${e.value}`} className="flex items-center justify-between gap-2 rounded-lg border border-line bg-canvas/40 px-3 py-2">
                      <span className="flex min-w-0 items-center gap-2">
                        <Icon className="h-3.5 w-3.5 shrink-0 text-cyan" />
                        <span className="truncate font-mono text-[10.5px] text-ink" title={e.value}>{e.value}</span>
                      </span>
                      <Link to={e.to} className="shrink-0 text-[10px] text-cyan hover:underline">
                        {e.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </SectionCard>
          </div>

          <SectionCard title="Evidence timeline" subtitle="Chronological correlation across modules" icon={<Clock3 className="h-3.5 w-3.5" />}>
            <ol className="relative ml-1.5 space-y-4 border-l border-line pl-5">
              {incident.timeline.map((t, i) => (
                <li key={i} className="relative">
                  <span className={cn("absolute top-1 -left-[26px] h-2.5 w-2.5 rounded-full ring-4 ring-panel", toneDot[t.tone] ?? "bg-faint")} aria-hidden />
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="tnum font-mono text-[10px] text-faint">{t.time}</span>
                    <span className="text-xs font-medium text-ink">{t.title}</span>
                  </div>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-muted">{t.detail}</p>
                </li>
              ))}
            </ol>
          </SectionCard>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <SectionCard title="Behavioural context" subtitle="Derived signals only — no raw keystrokes" icon={<Sparkles className="h-3.5 w-3.5" />}>
              <ul className="space-y-1.5">
                {incident.behaviourEvidence.map((b) => (
                  <li key={b} className="flex items-start gap-2 rounded-lg border border-line bg-canvas/40 px-3 py-2 text-[11px] leading-relaxed text-muted">
                    <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-cyan" /> {b}
                  </li>
                ))}
              </ul>
            </SectionCard>

            <SectionCard title="Associated transfers" subtitle="Linked payment activity (demo)" icon={<Wallet className="h-3.5 w-3.5" />}>
              {incident.transactions.length ? (
                <ul className="space-y-1.5">
                  {incident.transactions.map((t) => (
                    <li key={t.id} className="flex items-center justify-between gap-2 rounded-lg border border-line bg-canvas/40 px-3 py-2">
                      <span className="flex items-center gap-2">
                        {t.direction === "in" ? (
                          <ArrowDownLeft className="h-3.5 w-3.5 text-ok" />
                        ) : (
                          <ArrowUpRight className="h-3.5 w-3.5 text-warn" />
                        )}
                        <span>
                          <span className="block text-[11px] text-ink">{t.counterparty}</span>
                          <span className="block font-mono text-[9.5px] text-faint">{t.id} · {t.time}</span>
                        </span>
                      </span>
                      <span className="tnum text-[11px] font-medium text-ink">{formatCurrency(t.amount)}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[11px] text-faint">No transfers linked to this incident.</p>
              )}
            </SectionCard>
          </div>

          <SectionCard title="Analyst notes" subtitle="Case annotation and handover record" icon={<MessageSquarePlus className="h-3.5 w-3.5" />}>
            <div className="space-y-3">
              <Textarea
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                placeholder="Record findings, verification steps or escalation rationale…"
                aria-label="New analyst note"
              />
              <div className="flex items-center justify-between gap-3">
                <p className="text-[10px] text-faint">Notes are stored locally for demo cases.</p>
                <Button variant="primary" size="sm" onClick={addNote} disabled={!noteDraft.trim()} loading={savingNote}>
                  <MessageSquarePlus className="h-3.5 w-3.5" /> Add note
                </Button>
              </div>
              {currentNotes.length > 0 ? (
                <ul className="space-y-1.5">
                  {currentNotes.map((n, i) => (
                    <li key={i} className="rounded-lg border border-line bg-canvas/40 px-3 py-2 text-[11px] leading-relaxed text-muted">
                      <span className="mb-0.5 block text-[9.5px] tracking-wide text-faint uppercase">Note {i + 1} · demo analyst</span>
                      {n}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="flex items-center gap-2 text-[11px] text-faint">
                  <FileSearch className="h-3.5 w-3.5" /> No analyst notes recorded yet.
                </p>
              )}
            </div>
          </SectionCard>

          <div className="flex items-center gap-2 glass-input rounded-lg border border-line px-4 py-3 text-[10px] text-faint">
            <Smartphone className="h-3.5 w-3.5 shrink-0" />
            Case data is synthetic. Correlation shows associations — not proof of criminal conduct. Verify before
            escalation or customer action.
          </div>
        </div>
      </div>
    </div>
  );
}
