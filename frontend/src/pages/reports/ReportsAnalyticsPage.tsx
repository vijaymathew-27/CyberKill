import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  BadgeCheck,
  CalendarRange,
  Download,
  FileBarChart,
  Gauge,
  ShieldCheck,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { PageHeader, SectionCard } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";
import { Badge } from "../../components/ui/Badge";
import { DemoNotice } from "../../components/ui/DemoNotice";
import { KpiCard } from "../../components/ui/KpiCard";
import { ProgressBar } from "../../components/ui/Feedback";
import { Select } from "../../components/ui/Field";
import { RiskHeatmap } from "../../components/visuals/RiskHeatmap";
import { useToast } from "../../components/ui/Toast";
import {
  ColumnChart,
  DistributionDonut,
  DualLineChart,
  ModulePerfBar,
  TrendLineChart,
} from "../../components/charts/Charts";
import {
  detectionPerformance,
  incidentCategories,
  moduleHealth,
  modulePerformance,
  reportsTrend,
  resolutionBreakdown,
} from "../../data/demo";
import { cn, compactNumber, downloadText, formatNumber } from "../../lib/utils";

const ranges = {
  "7d": { label: "Last 7 days", months: 3 },
  "30d": { label: "Last 30 days", months: 6 },
  "90d": { label: "Last quarter", months: 9 },
  "12m": { label: "Last 12 months", months: 12 },
} as const;

type RangeKey = keyof typeof ranges;

const moduleRows = modulePerformance.map((m, i) => {
  const health = moduleHealth[i];
  return {
    module: m.label,
    precision: m.value,
    color: m.color,
    processed: health.processed24h,
    flagged: health.flagged24h,
    flagRate: (health.flagged24h / health.processed24h) * 100,
    uptime: health.uptime,
  };
});

export function ReportsAnalyticsPage() {
  const toast = useToast();
  const [range, setRange] = useState<RangeKey>("30d");

  const trend = useMemo(() => detectionPerformance.slice(-ranges[range].months), [range]);
  const latestDetection = trend[trend.length - 1]?.value ?? 0;

  const heatColumns = useMemo(() => {
    if (range === "7d") return ["Fri", "Sat", "Sun", "Mon", "Tue", "Wed", "Thu"];
    if (range === "30d") return Array.from({ length: 10 }, (_, i) => `D${i * 3 + 1}`);
    if (range === "90d") return Array.from({ length: 12 }, (_, i) => `W${i + 1}`);
    return ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  }, [range]);

  const heatRows = useMemo(
    () =>
      modulePerformance.map((_module, mi) =>
        heatColumns.map((_, i) => {
          const wave = 0.5 + 0.34 * Math.sin((i / heatColumns.length) * Math.PI * 2 + mi * 0.9);
          const drift = 0.12 * Math.cos((i + 1) * 0.7 + mi);
          return Math.max(0.12, Math.min(0.94, wave + drift));
        }),
      ).map((values, i) => ({ label: modulePerformance[i].label, values })),
    [heatColumns],
  );

  const weekly = reportsTrend.map((d) => ({ label: d.label, primary: d.value, secondary: d.prevented }));
  const totalReports = reportsTrend.reduce((s, d) => s + d.value, 0);
  const totalPrevented = reportsTrend.reduce((s, d) => s + d.prevented, 0);

  const exportReport = () => {
    const payload = {
      generatedAt: new Date().toISOString(),
      range: ranges[range].label,
      notice: "DEMO DATA — synthetic analytics for demonstration only.",
      kpis: {
        detectionRate: latestDetection,
        falsePositiveRate: 3.0,
        reportsProcessed7d: totalReports,
        fraudPrevented7d: totalPrevented,
      },
      weeklyReports: reportsTrend,
      detectionTrend: trend,
      categories: incidentCategories,
      resolution: resolutionBreakdown,
      riskHeatmap: heatRows,
      modulePerformance: moduleRows,
    };
    downloadText(`cyberkill-analytics-${range}.json`, JSON.stringify(payload, null, 2));
    toast.success("Analytics report exported", `${ranges[range].label} snapshot downloaded.`);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="System · Reporting"
        title="Reports & Analytics"
        subtitle="Detection performance, analyst workload and module efficacy across the CyberKill platform."
        meta={
          <>
            <Badge tone="cyan" dot>{ranges[range].label}</Badge>
            <DemoNotice compact />
          </>
        }
        actions={
          <>
            <Select
              aria-label="Reporting range"
              value={range}
              onChange={(e) => {
                setRange(e.target.value as RangeKey);
                toast.info("Reporting range updated", ranges[e.target.value as RangeKey].label);
              }}
              className="w-40"
            >
              {(Object.keys(ranges) as RangeKey[]).map((k) => (
                <option key={k} value={k}>{ranges[k].label}</option>
              ))}
            </Select>
            <Button variant="primary" onClick={exportReport}>
              <Download className="h-3.5 w-3.5" /> Export report
            </Button>
          </>
        }
      />

      <div className="flex items-start gap-2.5 rounded-lg border border-line bg-panel px-4 py-3">
        <FileBarChart className="mt-0.5 h-4 w-4 shrink-0 text-cyan" />
        <p className="text-[11px] leading-relaxed text-muted">
          All figures are <span className="font-medium text-ink">synthetic demonstration metrics</span>. Detection and
          false-positive rates describe a simulated evaluation, not live production performance.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Detection rate"
          value={`${latestDetection.toFixed(1)}%`}
          icon={ShieldCheck}
          tone="ok"
          delta={0.3}
          hint="Share of simulated fraudulent events correctly flagged across all modules."
          progress={latestDetection / 100}
        />
        <KpiCard
          label="False-positive rate"
          value="3.0%"
          icon={BadgeCheck}
          tone="cyan"
          delta={-0.4}
          hint="Simulated share of legitimate activity incorrectly flagged after analyst review."
          progress={3 / 100}
        />
        <KpiCard
          label="Reports processed (7d)"
          value={formatNumber(totalReports)}
          icon={FileBarChart}
          tone="brand"
          delta={8.6}
          hint="Analyst-facing reports assembled from alerts and investigation records this week."
        />
        <KpiCard
          label="Fraud prevented (7d)"
          value={compactNumber(totalPrevented)}
          icon={Wallet}
          tone="warn"
          delta={11.2}
          hint="Simulated count of high-risk actions stopped before completion."
        />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <SectionCard
          title="Weekly reports vs prevented"
          subtitle="Reports generated and high-risk actions stopped (demo)"
          icon={<Activity className="h-3.5 w-3.5" />}
          action={<Badge tone="neutral">7 days</Badge>}
        >
          <DualLineChart
            data={weekly}
            primaryName="Reports generated"
            secondaryName="Fraud prevented"
            primaryColor="var(--color-cyan)"
            secondaryColor="var(--color-ok)"
            yUnit=""
            formatter={(v) => formatNumber(Number(v))}
            height={240}
          />
        </SectionCard>

        <SectionCard
          title="Detection rate trend"
          subtitle={`Monthly precision · ${ranges[range].months} months`}
          icon={<TrendingUp className="h-3.5 w-3.5" />}
          action={<Badge tone="ok">{latestDetection.toFixed(1)}% current</Badge>}
        >
          <TrendLineChart
            data={trend}
            name="Detection rate"
            color="var(--color-ok)"
            height={240}
            formatter={(v) => `${Number(v).toFixed(1)}%`}
          />
        </SectionCard>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <SectionCard
          title="Incident categories"
          subtitle="Threat classifications across the period (demo)"
          icon={<Gauge className="h-3.5 w-3.5" />}
          action={<Badge tone="neutral">{formatNumber(incidentCategories.reduce((s, c) => s + c.value, 0))} events</Badge>}
        >
          <ColumnChart data={incidentCategories} height={250} />
        </SectionCard>

        <SectionCard
          title="Resolution mix"
          subtitle="Investigation outcome distribution (demo)"
          icon={<CalendarRange className="h-3.5 w-3.5" />}
        >
          <DistributionDonut
            data={resolutionBreakdown.map((r) => ({ name: r.label, value: r.value, color: r.color }))}
            centerLabel="of cases closed"
            centerValue="68%"
            height={190}
          />
        </SectionCard>
      </div>

      <SectionCard
        title="Risk intensity heatmap"
        subtitle={`Module signal pressure across ${ranges[range].label.toLowerCase()} (synthetic)`}
        icon={<Gauge className="h-3.5 w-3.5" />}
        action={<Badge tone="neutral">{heatColumns.length} buckets</Badge>}
      >
        <RiskHeatmap rows={heatRows} columns={heatColumns} label="Risk intensity by module and reporting bucket" />
      </SectionCard>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="xl:col-span-5">
          <SectionCard title="Module precision" subtitle="Evaluation precision by intelligence module" icon={<BadgeCheck className="h-3.5 w-3.5" />}>
            <ModulePerfBar data={modulePerformance} height={280} />
          </SectionCard>
        </div>

        <div className="xl:col-span-7">
          <SectionCard
            title="Module scorecard"
            subtitle="Throughput, flag rate and availability"
            icon={<Activity className="h-3.5 w-3.5" />}
            action={<Link to="/" className="text-[10px] text-cyan hover:underline">Command Centre</Link>}
          >
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-[11px]">
                <thead>
                  <tr className="border-b border-line text-[9.5px] tracking-wide text-faint uppercase">
                    <th className="pb-2 pr-3 font-medium">Module</th>
                    <th className="pb-2 pr-3 text-right font-medium">Processed</th>
                    <th className="pb-2 pr-3 text-right font-medium">Flagged</th>
                    <th className="pb-2 pr-3 text-right font-medium">Flag rate</th>
                    <th className="pb-2 pr-3 text-right font-medium">Precision</th>
                    <th className="pb-2 text-right font-medium">Uptime</th>
                  </tr>
                </thead>
                <tbody>
                  {moduleRows.map((m) => (
                    <tr key={m.module} className="border-b border-line/40 last:border-0">
                      <td className="py-2.5 pr-3">
                        <span className="flex items-center gap-2 text-ink">
                          <span className="h-2 w-2 rounded-sm" style={{ background: m.color }} aria-hidden />
                          {m.module}
                        </span>
                      </td>
                      <td className="tnum py-2.5 pr-3 text-right text-muted">{formatNumber(m.processed)}</td>
                      <td className="tnum py-2.5 pr-3 text-right text-muted">{formatNumber(m.flagged)}</td>
                      <td className={cn("tnum py-2.5 pr-3 text-right", m.flagRate > 2.4 ? "text-warn" : "text-muted")}>
                        {m.flagRate.toFixed(2)}%
                      </td>
                      <td className="py-2.5 pr-3 text-right">
                        <span className="inline-flex w-24 items-center justify-end gap-2">
                          <ProgressBar value={m.precision / 100} tone={m.precision >= 95 ? "ok" : "warn"} className="w-12" />
                          <span className="tnum text-ink">{m.precision.toFixed(1)}%</span>
                        </span>
                      </td>
                      <td className="tnum py-2.5 text-right text-muted">{m.uptime.toFixed(2)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
