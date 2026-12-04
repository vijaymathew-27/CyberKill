import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  ArrowUpRight,
  BellRing,
  CheckCheck,
  CircleCheckBig,
  Clock3,
  FilterX,
  ShieldAlert,
  Siren,
} from "lucide-react";
import { PageHeader, SectionCard } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";
import { Badge, RiskBadge, StatusBadge } from "../../components/ui/Badge";
import { DemoNotice } from "../../components/ui/DemoNotice";
import { SearchInput, Select } from "../../components/ui/Field";
import { DataTable, type Column } from "../../components/ui/DataTable";
import { ConfirmDialog } from "../../components/ui/Overlay";
import { useToast } from "../../components/ui/Toast";
import { alerts } from "../../data/demo";
import type { AlertRow, IncidentStatus, RiskLevel, ThreatCategory } from "../../types/domain";
import { relativeTime } from "../../lib/utils";

const riskOptions: (RiskLevel | "ALL")[] = ["ALL", "CRITICAL", "HIGH", "MODERATE", "LOW"];
const statusOptions: (IncidentStatus | "ALL")[] = ["ALL", "New", "Investigating", "Escalated", "Resolved", "False Positive"];
const categoryOptions: (ThreatCategory | "ALL")[] = [
  "ALL",
  "Caller",
  "Email",
  "Website",
  "IP / Infrastructure",
  "Device",
  "Payment",
  "Behavioural",
];

export function AlertsIncidentsPage() {
  const toast = useToast();
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [risk, setRisk] = useState<RiskLevel | "ALL">("ALL");
  const [status, setStatus] = useState<IncidentStatus | "ALL">("ALL");
  const [category, setCategory] = useState<ThreatCategory | "ALL">("ALL");
  const [statusOverrides, setStatusOverrides] = useState<Record<string, IncidentStatus>>({});
  const [selected, setSelected] = useState<string[]>([]);
  const [confirmResolve, setConfirmResolve] = useState(false);

  const statusOf = (a: AlertRow) => statusOverrides[a.id] ?? a.status;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return alerts.filter((a) => {
      if (risk !== "ALL" && a.riskLevel !== risk) return false;
      if (status !== "ALL" && statusOf(a) !== status) return false;
      if (category !== "ALL" && a.category !== category) return false;
      if (!q) return true;
      return [a.id, a.entity, a.detail, a.incidentId, a.analyst].join(" ").toLowerCase().includes(q);
    });
  }, [search, risk, status, category, statusOverrides]);

  const visibleIds = filtered.map((a) => a.id);
  const allSelected = visibleIds.length > 0 && visibleIds.every((id) => selected.includes(id));

  const toggleAll = () => {
    setSelected((prev) =>
      allSelected ? prev.filter((id) => !visibleIds.includes(id)) : Array.from(new Set([...prev, ...visibleIds])),
    );
  };

  const toggle = (id: string) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const acknowledge = () => {
    if (!selected.length) return;
    setStatusOverrides((prev) => {
      const next = { ...prev };
      selected.forEach((id) => {
        const a = alerts.find((x) => x.id === id);
        if (a && (prev[a.id] ?? a.status) === "New") next[a.id] = "Investigating";
      });
      return next;
    });
    toast.success(`${selected.length} alert${selected.length > 1 ? "s" : ""} acknowledged`, "Moved to investigating.");
    setSelected([]);
  };

  const resolve = () => {
    setStatusOverrides((prev) => {
      const next = { ...prev };
      selected.forEach((id) => {
        next[id] = "Resolved";
      });
      return next;
    });
    toast.success(`${selected.length} alert${selected.length > 1 ? "s" : ""} resolved`, "Closure recorded with analyst attribution.");
    setSelected([]);
  };

  const resetFilters = () => {
    setSearch("");
    setRisk("ALL");
    setStatus("ALL");
    setCategory("ALL");
    toast.info("Filters cleared");
  };

  const openCases = alerts.filter((a) => {
    const s = statusOf(a);
    return s === "New" || s === "Investigating" || s === "Escalated";
  }).length;
  const critical = alerts.filter((a) => a.riskLevel === "CRITICAL" && statusOf(a) !== "Resolved").length;
  const escalated = alerts.filter((a) => statusOf(a) === "Escalated").length;

  const columns: Column<AlertRow>[] = [
    {
      key: "select",
      header: "",
      className: "w-8",
      render: (a) => (
        <input
          type="checkbox"
          checked={selected.includes(a.id)}
          onChange={() => toggle(a.id)}
          onClick={(e) => e.stopPropagation()}
          aria-label={`Select alert ${a.id}`}
          className="h-3.5 w-3.5 cursor-pointer accent-cyan"
        />
      ),
    },
    {
      key: "risk",
      header: "Risk",
      sortable: true,
      render: (a) => <RiskBadge level={a.riskLevel} score={a.riskScore} />,
    },
    {
      key: "alert",
      header: "Alert",
      render: (a) => (
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] text-faint">{a.id}</span>
            <Badge tone="neutral">{a.category}</Badge>
          </div>
          <p className="mt-0.5 max-w-xs truncate text-xs font-medium text-ink" title={a.detail}>{a.detail}</p>
        </div>
      ),
    },
    {
      key: "entity",
      header: "Entity",
      render: (a) => <span className="font-mono text-[10.5px] text-muted">{a.entity}</span>,
    },
    {
      key: "detected",
      header: "Detected",
      sortable: true,
      render: (a) => <span className="whitespace-nowrap text-[10.5px] text-muted">{relativeTime(a.detectedAt)}</span>,
    },
    {
      key: "status",
      header: "Status",
      render: (a) => <StatusBadge status={statusOf(a)} />,
    },
    {
      key: "analyst",
      header: "Analyst",
      className: "hidden lg:table-cell",
      render: (a) => <span className="whitespace-nowrap text-[10.5px] text-muted">{a.analyst}</span>,
    },
    {
      key: "actions",
      header: "",
      align: "right",
      render: (a) => (
        <Link
          to={`/investigations?incident=${a.incidentId}`}
          onClick={(e) => e.stopPropagation()}
          className="inline-flex items-center gap-1 whitespace-nowrap text-[10px] text-cyan hover:underline"
        >
          Open case <ArrowUpRight className="h-3 w-3" />
        </Link>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Investigation · Alert triage"
        title="Alerts & Incidents"
        subtitle="Triage, acknowledge and resolve correlated alerts across every CyberKill intelligence module."
        meta={
          <>
            <Badge tone="warn" dot>{openCases} open</Badge>
            <DemoNotice compact />
          </>
        }
        actions={
          <>
            <Button variant="secondary" onClick={acknowledge} disabled={!selected.length}>
              <CheckCheck className="h-3.5 w-3.5" /> Acknowledge
            </Button>
            <Button variant="primary" onClick={() => setConfirmResolve(true)} disabled={!selected.length}>
              <CircleCheckBig className="h-3.5 w-3.5" /> Resolve
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: "Open alerts", value: openCases, icon: BellRing, tone: "text-cyan" },
          { label: "Critical unresolved", value: critical, icon: Siren, tone: "text-crit" },
          { label: "Escalated cases", value: escalated, icon: ShieldAlert, tone: "text-warn" },
          { label: "Median triage", value: "4m 12s", icon: Clock3, tone: "text-ok" },
        ].map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.label} className="glass-stat flex items-center gap-3 rounded-xl px-4 py-3">
              <span className="grid h-8 w-8 place-items-center rounded-lg border border-line bg-raised">
                <Icon className={`h-4 w-4 ${s.tone}`} />
              </span>
              <div>
                <p className="text-[10px] tracking-wide text-faint uppercase">{s.label}</p>
                <p className="tnum text-base font-semibold text-ink">{s.value}</p>
              </div>
            </div>
          );
        })}
      </div>

      <SectionCard
        title="Alert queue"
        subtitle={`${filtered.length} visible · ${selected.length} selected`}
        icon={<AlertTriangle className="h-3.5 w-3.5" />}
        action={
          <Button variant="ghost" size="sm" onClick={resetFilters}>
            <FilterX className="h-3.5 w-3.5" /> Reset filters
          </Button>
        }
        bodyClassName="space-y-3"
      >
        <div className="grid grid-cols-1 gap-2 md:grid-cols-[1fr_150px_160px_170px]">
          <SearchInput value={search} onChange={setSearch} placeholder="Search alert ID, entity or detail…" ariaLabel="Search alerts" />
          <Select aria-label="Filter by risk" value={risk} onChange={(e) => setRisk(e.target.value as RiskLevel | "ALL")}>
            {riskOptions.map((r) => (
              <option key={r} value={r}>{r === "ALL" ? "All risk" : r}</option>
            ))}
          </Select>
          <Select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value as IncidentStatus | "ALL")}>
            {statusOptions.map((s) => (
              <option key={s} value={s}>{s === "ALL" ? "All statuses" : s}</option>
            ))}
          </Select>
          <Select aria-label="Filter by category" value={category} onChange={(e) => setCategory(e.target.value as ThreatCategory | "ALL")}>
            {categoryOptions.map((c) => (
              <option key={c} value={c}>{c === "ALL" ? "All categories" : c}</option>
            ))}
          </Select>
        </div>

        <div className="flex items-center gap-2 border-y border-line py-2">
          <input
            type="checkbox"
            checked={allSelected}
            onChange={toggleAll}
            aria-label="Select all visible alerts"
            className="h-3.5 w-3.5 cursor-pointer accent-cyan"
          />
          <span className="text-[10px] text-faint">
            {allSelected ? "Deselect all visible" : "Select all visible"}
          </span>
        </div>

        <DataTable
          columns={columns}
          rows={filtered}
          dense
          onRowClick={(a) => navigate(`/investigations?incident=${a.incidentId}`)}
          emptyTitle="No alerts match these filters"
          emptyDescription="Clear the filters or search for a different entity."
        />
      </SectionCard>

      <ConfirmDialog
        open={confirmResolve}
        onClose={() => setConfirmResolve(false)}
        onConfirm={resolve}
        title={`Resolve ${selected.length} alert${selected.length > 1 ? "s" : ""}?`}
        description="Resolved alerts leave the active triage queue and remain available in the investigation record. This demo change is stored locally."
        confirmLabel="Resolve alerts"
      />
    </div>
  );
}
