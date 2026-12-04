import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Building2,
  Crosshair,
  Filter,
  GitBranch,
  Layers,
  Link2,
  Network,
  Search,
  ShieldAlert,
  Smartphone,
  Sparkles,
  Timer,
  Users,
  Wallet,
  Waypoints,
} from "lucide-react";
import { PageHeader, SectionCard } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";
import { Badge, RiskBadge } from "../../components/ui/Badge";
import { ProgressBar } from "../../components/ui/Feedback";
import { Segmented } from "../../components/ui/Tabs";
import { Select, SearchInput } from "../../components/ui/Field";
import { DemoNotice } from "../../components/ui/DemoNotice";
import { ForceGraph, type GraphNodeInput } from "../../components/graph/ForceGraph";
import { useToast } from "../../components/ui/Toast";
import { demoGraph, demoGraphAccounts, incidents } from "../../data/demo";
import {
  api,
  type GraphAccountResult,
  type GraphOverviewResult,
} from "../../services/intelligenceApi";
import { cn, formatCompactCurrency, formatCurrency, formatNumber, formatPercent } from "../../lib/utils";

interface NormalizedNode {
  account_id: string;
  label: string;
  risk_score: number;
  risk_tier: "NORMAL" | "WATCHLIST" | "HIGH_RISK";
  is_merchant: boolean;
}
interface NormalizedEdge {
  source: string;
  target: string;
  amount: number;
  count: number;
}

const rangeRatio: Record<string, number> = { "7d": 0.42, "30d": 0.74, "90d": 1 };

function edgeHash(source: string, target: string): number {
  let h = 0;
  const s = `${source}:${target}`;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 997;
  return h;
}

const demoCluster: { nodes: NormalizedNode[]; edges: NormalizedEdge[] } = {
  nodes: demoGraph.nodes.map((n) => ({
    account_id: n.id,
    label: n.label,
    risk_score: n.riskScore,
    risk_tier: n.riskTier,
    is_merchant: Boolean(n.isMerchant),
  })),
  edges: demoGraph.links,
};

export function KinesisGraphPage() {
  const toast = useToast();
  const navigate = useNavigate();
  const [cluster, setCluster] = useState(demoCluster);
  const [overview, setOverview] = useState<GraphOverviewResult | null>(null);
  const [live, setLive] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>("ACC-1902");
  const [query, setQuery] = useState("");
  const [tier, setTier] = useState("all");
  const [range, setRange] = useState("30d");
  const [dimUnrelated, setDimUnrelated] = useState(true);
  const [detail, setDetail] = useState<GraphAccountResult | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    (async () => {
      try {
        const [clusterRes, overviewRes] = await Promise.all([
          api.graphCluster("ACC-0196"),
          api.graphOverview(),
        ]);
        if (!active) return;
        setCluster({
          nodes: clusterRes.nodes.map((n) => ({
            account_id: n.account_id,
            label: n.label,
            risk_score: n.risk_score,
            risk_tier: n.risk_tier,
            is_merchant: n.is_merchant,
          })),
          edges: clusterRes.edges,
        });
        setOverview(overviewRes);
        setLive(true);
        setSelectedId(clusterRes.center_account_id);
      } catch {
        if (!active) return;
        setLive(false);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedId) {
      setDetail(null);
      return;
    }
    if (!live) {
      const account = demoGraphAccounts[selectedId];
      if (!account) {
        setDetail(null);
        return;
      }
      const incoming = cluster.edges
        .filter((e) => e.target === selectedId)
        .map((e) => ({ from: e.source, amount: e.amount, count: e.count }));
      const outgoing = cluster.edges
        .filter((e) => e.source === selectedId)
        .map((e) => ({ to: e.target, amount: e.amount, count: e.count }));
      setDetail({ ...account, incoming_transfers: incoming, outgoing_transfers: outgoing });
      return;
    }
    let active = true;
    setDetailLoading(true);
    api
      .graphAccount(selectedId)
      .then((res) => active && setDetail(res))
      .catch(() => active && setDetail(null))
      .finally(() => active && setDetailLoading(false));
    return () => {
      active = false;
    };
  }, [selectedId, live, cluster.edges]);

  const filteredNodes = useMemo(() => {
    return cluster.nodes.filter((n) => {
      if (tier === "high" && n.risk_tier !== "HIGH_RISK") return false;
      if (tier === "watch" && n.risk_tier !== "WATCHLIST") return false;
      if (tier === "normal" && n.risk_tier !== "NORMAL") return false;
      return true;
    });
  }, [cluster.nodes, tier]);

  const allowed = useMemo(() => new Set(filteredNodes.map((n) => n.account_id)), [filteredNodes]);
  const visibleEdges = useMemo(() => {
    const ratio = rangeRatio[range] ?? 1;
    return cluster.edges.filter(
      (e) =>
        allowed.has(e.source) &&
        allowed.has(e.target) &&
        (ratio >= 1 || edgeHash(e.source, e.target) / 997 <= ratio),
    );
  }, [cluster.edges, allowed, range]);

  const graphNodes: GraphNodeInput[] = useMemo(
    () =>
      filteredNodes.map((n) => ({
        id: n.account_id,
        label: n.label,
        riskScore: n.risk_score,
        riskTier: n.risk_tier,
        isMerchant: n.is_merchant,
        isCenter: n.account_id === selectedId,
      })),
    [filteredNodes, selectedId],
  );

  const topFlagged = useMemo(() => {
    if (overview) return overview.top_flagged_accounts.slice(0, 5);
    return Object.values(demoGraphAccounts)
      .filter((a) => a.risk_tier === "HIGH_RISK")
      .sort((a, b) => b.risk_score - a.risk_score)
      .slice(0, 5);
  }, [overview]);

  const stats = useMemo(() => {
    if (overview) {
      return {
        accounts: overview.total_accounts,
        edges: overview.total_edges,
        components: overview.connected_components,
        high: overview.high_risk_count,
        watch: overview.watchlist_count,
        normal: overview.normal_count,
      };
    }
    return {
      accounts: 220,
      edges: 683,
      components: 3,
      high: 14,
      watch: 6,
      normal: 200,
    };
  }, [overview]);

  const riskClusterCount = useMemo(
    () => new Set(filteredNodes.filter((n) => n.risk_tier !== "NORMAL").map((n) => (n.label.match(/cluster\s+[AB]/i)?.[0] ?? "cluster"))).size,
    [filteredNodes],
  );

  const focusInvestigation = useCallback(() => {
    const match = incidents.find((i) => i.accounts.includes(selectedId ?? "")) ??
      incidents.find((i) => i.category === "Payment")!;
    navigate(`/investigations?incident=${match.id}`);
  }, [navigate, selectedId]);

  const onRangeChange = (v: string) => {
    setRange(v);
    const windowLabel = v === "7d" ? "last 7 days" : v === "30d" ? "last 30 days" : "last 90 days";
    const edges = Math.round(cluster.edges.length * (rangeRatio[v] ?? 1));
    toast.info("Transaction window applied", `${windowLabel} · ${edges.toLocaleString()} demo edges in view.`);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Intelligence · KinesisGraph"
        title="Financial Network Intelligence"
        subtitle="Detect coordinated money-mule networks, fan-in/fan-out patterns, layering depth and pass-through behaviour across accounts."
        meta={
          <>
            <Badge tone={live ? "ok" : "warn"} dot>{live ? "Live graph engine" : "Demo graph — engine offline"}</Badge>
            <Badge tone="neutral">{formatNumber(stats.accounts)} accounts · {formatNumber(stats.edges)} edges</Badge>
            <DemoNotice compact />
          </>
        }
        actions={
          <>
            <Button
              variant="secondary"
              onClick={() => navigate("/investigations?incident=INC-2026-0409")}
            >
              <Waypoints className="h-3.5 w-3.5" /> Connected incident
            </Button>
            <Button variant="primary" onClick={() => toast.success("Cluster scan queued", "KinesisGraph is re-scoring connected accounts in demo mode.")}>
              <Sparkles className="h-3.5 w-3.5" /> Rescan network
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-6">
        {[
          { label: "Accounts", value: formatNumber(stats.accounts), icon: Users, tone: "text-brand-soft" },
          { label: "Transaction edges", value: formatNumber(stats.edges), icon: GitBranch, tone: "text-cyan" },
          { label: "Clusters", value: String(stats.components), icon: Layers, tone: "text-cyan" },
          { label: "High risk", value: formatNumber(stats.high), icon: ShieldAlert, tone: "text-crit" },
          { label: "Watchlist", value: formatNumber(stats.watch), icon: Crosshair, tone: "text-warn" },
          { label: "Normal", value: formatNumber(stats.normal), icon: Wallet, tone: "text-ok" },
        ].map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.label} className="flex items-center gap-2.5 rounded-lg border border-line bg-panel px-3 py-2.5">
              <Icon className={cn("h-4 w-4 shrink-0", s.tone)} />
              <div className="min-w-0">
                <p className="truncate text-[9.5px] tracking-wide text-faint uppercase">{s.label}</p>
                <p className="tnum text-sm font-semibold text-ink">{s.value}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <SectionCard
          className="xl:col-span-8"
          title="Account relationship graph"
          subtitle="Directed money flow · click a node to inspect"
          icon={<Network className="h-3.5 w-3.5" />}
          action={
            <div className="flex items-center gap-1.5">
              <Badge tone="neutral" className="hidden sm:inline-flex">
                {filteredNodes.length} nodes · {visibleEdges.length} edges
              </Badge>
              <Button size="sm" variant={dimUnrelated ? "primary" : "secondary"} onClick={() => setDimUnrelated((v) => !v)}>
                <Crosshair className="h-3.5 w-3.5" /> Focus
              </Button>
            </div>
          }
          bodyClassName="p-0"
        >
          <div className="flex flex-wrap items-center gap-2 border-b border-line/70 px-3 py-2.5">
            <SearchInput
              value={query}
              onChange={setQuery}
              placeholder="Search account ID or label…"
              className="w-full sm:w-56"
            />
            <Segmented
              size="sm"
              value={tier}
              onChange={setTier}
              items={[
                { id: "all", label: "All" },
                { id: "high", label: "High risk" },
                { id: "watch", label: "Watchlist" },
                { id: "normal", label: "Normal" },
              ]}
            />
            <div className="ml-auto flex items-center gap-1.5 rounded-lg border border-line bg-canvas px-1.5">
              <Timer className="h-3 w-3 text-faint" />
              <Select value={range} onChange={(e) => onRangeChange(e.target.value)} className="h-7 border-0 bg-transparent pr-6 text-[11px] focus:ring-0" aria-label="Transaction time range">
                <option value="7d">Last 7 days</option>
                <option value="30d">Last 30 days</option>
                <option value="90d">Last 90 days</option>
              </Select>
            </div>
          </div>
          <div className="p-2.5">
            {loading ? (
              <div className="grid h-[560px] place-items-center graph-surface rounded-lg border border-line">
                <div className="text-center">
                  <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-line border-t-cyan" />
                  <p className="mt-3 text-xs text-muted">Loading network topology…</p>
                </div>
              </div>
            ) : graphNodes.length === 0 ? (
              <div className="grid h-[560px] place-items-center graph-surface rounded-lg border border-line text-center">
                <div>
                  <Filter className="mx-auto h-6 w-6 text-faint" />
                  <p className="mt-2 text-xs text-muted">No accounts match the current filters.</p>
                  <Button size="sm" variant="secondary" className="mt-3" onClick={() => setTier("all")}>Clear filter</Button>
                </div>
              </div>
            ) : (
              <ForceGraph
                nodes={graphNodes}
                links={visibleEdges}
                selectedId={selectedId}
                onSelect={setSelectedId}
                search={query}
                dimUnrelated={dimUnrelated}
                height={560}
              />
            )}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/70 px-3 py-2">
            <p className="text-[10px] text-faint">
              Synthetic network generated for demonstration. Pass-through ratio, fan-in and shared-device signals are computed per account.
            </p>
            <p className="text-[10px] text-faint">{riskClusterCount} risky cluster designations in view</p>
          </div>
        </SectionCard>

        <div className="space-y-4 xl:col-span-4">
          <SectionCard
            title={detail ? `Account ${detail.account_id}` : "Account inspector"}
            subtitle={detail ? detail.label : "Select a node to inspect account intelligence"}
            icon={<Wallet className="h-3.5 w-3.5" />}
            action={detail ? <RiskBadge score={detail.risk_score} /> : null}
            bodyClassName={detailLoading ? "opacity-60" : undefined}
          >
            {detail ? (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { label: "Risk score", value: detail.risk_score.toFixed(2), tone: detail.risk_score >= 0.65 ? "text-crit" : detail.risk_score >= 0.35 ? "text-warn" : "text-ok" },
                    { label: "Tier", value: detail.risk_tier.replace("_", " "), tone: "text-ink" },
                    { label: "Account age", value: `${detail.account_age_days}d`, tone: "text-ink" },
                    { label: "Transactions", value: formatNumber(detail.transaction_count), tone: "text-ink" },
                  ].map((s) => (
                    <div key={s.label} className="rounded-lg border border-line bg-canvas/40 px-2.5 py-2">
                      <p className="text-[9.5px] tracking-wide text-faint uppercase">{s.label}</p>
                      <p className={cn("tnum mt-0.5 text-sm font-semibold capitalize", s.tone)}>{s.value}</p>
                    </div>
                  ))}
                </div>

                <div className="rounded-lg border border-line bg-canvas/40 p-3">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="flex items-center gap-1 text-faint"><ArrowDownLeft className="h-3 w-3 text-ok" /> Incoming</span>
                    <span className="tnum font-semibold text-ink">{formatCurrency(detail.incoming_volume)}</span>
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[10px]">
                    <span className="flex items-center gap-1 text-faint"><ArrowUpRight className="h-3 w-3 text-crit" /> Outgoing</span>
                    <span className="tnum font-semibold text-ink">{formatCurrency(detail.outgoing_volume)}</span>
                  </div>
                  <div className="mt-3">
                    <div className="flex items-center justify-between text-[10px] text-faint">
                      <span>Pass-through ratio</span>
                      <span className="tnum text-ink">{formatPercent(detail.pass_through_ratio, 0)}</span>
                    </div>
                    <ProgressBar value={detail.pass_through_ratio} tone={detail.pass_through_ratio >= 0.85 ? "crit" : "cyan"} className="mt-1.5" />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-lg border border-line bg-canvas/40 px-2 py-2">
                    <p className="tnum text-sm font-semibold text-ink">{detail.unique_senders}</p>
                    <p className="text-[9px] text-faint">senders</p>
                  </div>
                  <div className="rounded-lg border border-line bg-canvas/40 px-2 py-2">
                    <p className="tnum text-sm font-semibold text-ink">{detail.unique_recipients}</p>
                    <p className="text-[9px] text-faint">recipients</p>
                  </div>
                  <div className="rounded-lg border border-line bg-canvas/40 px-2 py-2">
                    <p className="tnum text-sm font-semibold text-ink">{detail.velocity_per_day.toFixed(2)}</p>
                    <p className="text-[9px] text-faint">tx/day</p>
                  </div>
                </div>

                <div className="rounded-lg border border-line bg-canvas/40 px-3 py-2.5">
                  <p className="flex items-center gap-1.5 text-[10px] font-medium text-faint uppercase">
                    <Smartphone className="h-3 w-3" /> Shared device
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-ink">{detail.device_id}</p>
                  <p className="mt-0.5 text-[10px] text-muted">
                    {detail.shared_device_accounts.length > 0
                      ? `Shared with ${detail.shared_device_accounts.length} other account(s): ${detail.shared_device_accounts.join(", ")}`
                      : "No shared-device linkage detected"}
                  </p>
                </div>

                {detail.reasons.length > 0 && (
                  <div>
                    <p className="mb-1.5 text-[10px] font-semibold tracking-wide text-faint uppercase">Suspicious activity indicators</p>
                    <ul className="space-y-1.5">
                      {detail.reasons.map((r, i) => (
                        <li key={i} className="flex items-start gap-2 rounded-md border border-line/70 bg-canvas/30 px-2.5 py-1.5 text-[10.5px] leading-relaxed text-muted">
                          <ShieldAlert className="mt-0.5 h-3 w-3 shrink-0 text-warn" /> {r}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {(detail.incoming_transfers?.length || detail.outgoing_transfers?.length) && (
                  <div className="rounded-lg border border-line">
                    <p className="border-b border-line px-3 py-1.5 text-[10px] font-semibold tracking-wide text-faint uppercase">Connected transfers</p>
                    <ul className="max-h-40 divide-y divide-line/50 overflow-y-auto">
                      {(detail.incoming_transfers ?? []).slice(0, 4).map((t, i) => (
                        <li key={`in-${i}`} className="flex items-center justify-between px-3 py-1.5 text-[10px]">
                          <span className="flex items-center gap-1.5 text-muted"><ArrowDownLeft className="h-3 w-3 text-ok" /> {t.from}</span>
                          <span className="tnum text-ink">{formatCompactCurrency(t.amount)}</span>
                        </li>
                      ))}
                      {(detail.outgoing_transfers ?? []).slice(0, 4).map((t, i) => (
                        <li key={`out-${i}`} className="flex items-center justify-between px-3 py-1.5 text-[10px]">
                          <span className="flex items-center gap-1.5 text-muted"><ArrowUpRight className="h-3 w-3 text-crit" /> {t.to}</span>
                          <span className="tnum text-ink">{formatCompactCurrency(t.amount)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="flex gap-2">
                  <Button size="sm" variant="secondary" className="flex-1" onClick={() => setSelectedId(detail.shared_device_accounts[0] ?? detail.account_id)}>
                    <Link2 className="h-3.5 w-3.5" /> Trace links
                  </Button>
                  <Button size="sm" variant="primary" className="flex-1" onClick={focusInvestigation}>
                    Open investigation
                  </Button>
                </div>
              </div>
            ) : (
              <div className="py-10 text-center">
                <Search className="mx-auto h-5 w-5 text-faint" />
                <p className="mt-2 text-[11px] text-muted">Select an account node in the graph to inspect its network intelligence.</p>
              </div>
            )}
          </SectionCard>

          <SectionCard
            title="Top flagged accounts"
            subtitle="Highest propagated risk scores"
            icon={<ShieldAlert className="h-3.5 w-3.5" />}
            bodyClassName="p-2"
          >
            <ul className="space-y-0.5">
              {topFlagged.map((a) => (
                <li key={a.account_id}>
                  <button
                    onClick={() => setSelectedId(a.account_id)}
                    className={cn(
                      "flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-left transition hover:bg-ink/[0.03]",
                      selectedId === a.account_id && "bg-brand/[0.07]",
                    )}
                  >
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md border border-line bg-raised">
                      <Building2 className="h-3.5 w-3.5 text-faint" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-mono text-[10.5px] text-ink">{a.account_id}</span>
                      <span className="block truncate text-[9.5px] text-faint">{a.label}</span>
                    </span>
                    <span className="tnum text-xs font-semibold text-crit">{a.risk_score.toFixed(2)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
