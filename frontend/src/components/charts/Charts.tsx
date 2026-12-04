import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { cn } from "../../lib/utils";

export const palette = {
  brand: "var(--color-brand)",
  cyan: "var(--color-cyan)",
  highlight: "var(--color-highlight)",
  ok: "var(--color-ok)",
  warn: "var(--color-warn)",
  crit: "var(--color-crit)",
  violet: "var(--color-highlight)",
  slate: "var(--color-faint)",
};

const axisStyle = { fill: "var(--color-faint)", fontSize: 10 } as const;

interface TooltipPayloadItem {
  name?: string;
  value?: number | string;
  color?: string;
  dataKey?: string | number;
}

function ChartTooltip({
  active,
  payload,
  label,
  formatter,
}: {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string | number;
  formatter?: (value: number | string, name?: string) => string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-line bg-elevated/95 px-3 py-2 shadow-pop backdrop-blur">
      {label !== undefined && <p className="mb-1 text-[10px] font-medium text-muted">{label}</p>}
      <div className="space-y-0.5">
        {payload.map((item, i) => (
          <div key={i} className="flex items-center justify-between gap-4 text-[11px]">
            <span className="flex items-center gap-1.5 text-muted">
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: item.color }} />
              {item.name}
            </span>
            <span className="tnum font-semibold text-ink">
              {formatter && item.value !== undefined
                ? formatter(item.value, item.name)
                : item.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export interface TimelinePoint {
  label: string;
  normal: number;
  highRisk: number;
}

export function ThreatTimelineChart({ data, height = 240 }: { data: TimelinePoint[]; height?: number }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
        <defs>
          <linearGradient id="gradNormal" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={palette.brand} stopOpacity={0.35} />
            <stop offset="100%" stopColor={palette.brand} stopOpacity={0} />
          </linearGradient>
          <linearGradient id="gradHigh" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={palette.crit} stopOpacity={0.35} />
            <stop offset="100%" stopColor={palette.crit} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke="var(--color-line)" strokeDasharray="2 4" vertical={false} />
        <XAxis dataKey="label" tick={axisStyle} tickLine={false} axisLine={false} interval={3} dy={6} />
        <YAxis tick={axisStyle} tickLine={false} axisLine={false} width={44} />
        <Tooltip content={<ChartTooltip />} cursor={{ stroke: "var(--color-line-strong)", strokeDasharray: "3 3" }} />
        <Area
          type="monotone"
          dataKey="normal"
          name="Normal activity"
          stroke={palette.brand}
          strokeWidth={2}
          fill="url(#gradNormal)"
        />
        <Area
          type="monotone"
          dataKey="highRisk"
          name="High-risk events"
          stroke={palette.crit}
          strokeWidth={2}
          fill="url(#gradHigh)"
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export interface DistributionSlice {
  name: string;
  value: number;
  color?: string;
}

export function DistributionDonut({
  data,
  centerLabel,
  centerValue,
  height = 180,
}: {
  data: DistributionSlice[];
  centerLabel: string;
  centerValue: string;
  height?: number;
}) {
  const total = data.reduce((sum, d) => sum + d.value, 0);
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
      <div className="relative shrink-0" style={{ width: height, height }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius="64%"
              outerRadius="94%"
              paddingAngle={2}
              stroke="none"
            >
              {data.map((entry, i) => (
                <Cell key={i} fill={entry.color ?? palette.brand} />
              ))}
            </Pie>
            <Tooltip content={<ChartTooltip formatter={(v) => `${v} (${((Number(v) / total) * 100).toFixed(0)}%)`} />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <p className="tnum text-xl font-semibold text-ink">{centerValue}</p>
          <p className="text-[10px] text-faint">{centerLabel}</p>
        </div>
      </div>
      <ul className="grid w-full grid-cols-1 gap-x-5 gap-y-2 sm:grid-cols-2">
        {data.map((d) => (
          <li key={d.name} className="flex items-center justify-between gap-2 text-[11px]">
            <span className="flex min-w-0 items-center gap-1.5 text-muted">
              <span className="h-2 w-2 shrink-0 rounded-sm" style={{ background: d.color }} />
              <span className="truncate">{d.name}</span>
            </span>
            <span className="tnum font-semibold text-ink">{d.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function RiskDistributionBar({
  counts,
}: {
  counts: { critical: number; high: number; medium: number; low: number };
}) {
  const total = counts.critical + counts.high + counts.medium + counts.low;
  const segments = [
    { key: "critical", label: "Critical", value: counts.critical, color: palette.crit },
    { key: "high", label: "High", value: counts.high, color: palette.warn },
    { key: "medium", label: "Medium", value: counts.medium, color: palette.cyan },
    { key: "low", label: "Low", value: counts.low, color: palette.ok },
  ];
  return (
    <div className="space-y-4">
      <div className="flex h-3 w-full gap-1 overflow-hidden rounded-full bg-ink/5">
        {segments.map((s) => (
          <div
            key={s.key}
            className="h-full rounded-full transition-all duration-500"
            style={{ width: `${total ? (s.value / total) * 100 : 0}%`, background: s.color }}
            title={`${s.label}: ${s.value}`}
          />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3">
        {segments.map((s) => (
          <div key={s.key} className="flex items-center justify-between rounded-lg border border-line bg-canvas/40 px-3 py-2">
            <span className="flex items-center gap-1.5 text-[11px] text-muted">
              <span className="h-2 w-2 rounded-full" style={{ background: s.color }} />
              {s.label}
            </span>
            <span className="tnum text-sm font-semibold text-ink">{s.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function TrendLineChart({
  data,
  dataKey = "value",
  name = "Value",
  color = palette.brand,
  height = 220,
  formatter,
}: {
  data: Record<string, string | number>[];
  dataKey?: string;
  name?: string;
  color?: string;
  height?: number;
  formatter?: (v: number | string, n?: string) => string;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 8, right: 10, left: -16, bottom: 0 }}>
        <CartesianGrid stroke="var(--color-line)" strokeDasharray="2 4" vertical={false} />
        <XAxis dataKey="label" tick={axisStyle} tickLine={false} axisLine={false} dy={6} />
        <YAxis tick={axisStyle} tickLine={false} axisLine={false} width={40} />
        <Tooltip content={<ChartTooltip formatter={formatter} />} cursor={{ stroke: "var(--color-line-strong)", strokeDasharray: "3 3" }} />
        <Line type="monotone" dataKey={dataKey} name={name} stroke={color} strokeWidth={2} dot={false} activeDot={{ r: 3 }} />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function DualLineChart({
  data,
  height = 220,
  primaryName = "Session",
  secondaryName = "Baseline",
  primaryColor = palette.cyan,
  secondaryColor = palette.slate,
  yUnit = "ms",
  formatter,
}: {
  data: { label: string; primary: number; secondary: number }[];
  height?: number;
  primaryName?: string;
  secondaryName?: string;
  primaryColor?: string;
  secondaryColor?: string;
  yUnit?: string;
  formatter?: (v: number | string, n?: string) => string;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 8, right: 10, left: -16, bottom: 0 }}>
        <CartesianGrid stroke="var(--color-line)" strokeDasharray="2 4" vertical={false} />
        <XAxis dataKey="label" tick={axisStyle} tickLine={false} axisLine={false} dy={6} />
        <YAxis tick={axisStyle} tickLine={false} axisLine={false} width={44} unit={yUnit} />
        <Tooltip
          content={<ChartTooltip formatter={formatter ?? ((v) => `${v}${yUnit ? ` ${yUnit}` : ""}`)} />}
          cursor={{ stroke: "var(--color-line-strong)", strokeDasharray: "3 3" }}
        />
        <Line type="monotone" dataKey="primary" name={primaryName} stroke={primaryColor} strokeWidth={2} dot={false} />
        <Line
          type="monotone"
          dataKey="secondary"
          name={secondaryName}
          stroke={secondaryColor}
          strokeWidth={1.5}
          strokeDasharray="4 4"
          dot={false}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function ModulePerfBar({
  data,
  height = 240,
}: {
  data: { label: string; value: number; color?: string }[];
  height?: number;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} layout="vertical" margin={{ top: 0, right: 24, left: 8, bottom: 0 }}>
        <CartesianGrid stroke="var(--color-line)" strokeDasharray="2 4" horizontal={false} />
        <XAxis type="number" domain={[0, 100]} tick={axisStyle} tickLine={false} axisLine={false} unit="%" />
        <YAxis type="category" dataKey="label" tick={{ ...axisStyle, fontSize: 11 }} tickLine={false} axisLine={false} width={130} />
        <Tooltip content={<ChartTooltip formatter={(v) => `${v}%`} />} cursor={{ fill: "var(--chart-cursor)" }} />
        <Bar dataKey="value" name="Precision" radius={[0, 4, 4, 0]} barSize={12}>
          {data.map((d, i) => (
            <Cell key={i} fill={d.color ?? palette.brand} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function ColumnChart({
  data,
  height = 220,
}: {
  data: { label: string; value: number; color?: string }[];
  height?: number;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
        <CartesianGrid stroke="var(--color-line)" strokeDasharray="2 4" vertical={false} />
        <XAxis dataKey="label" tick={axisStyle} tickLine={false} axisLine={false} dy={6} interval={0} angle={0} />
        <YAxis tick={axisStyle} tickLine={false} axisLine={false} width={40} />
        <Tooltip content={<ChartTooltip />} cursor={{ fill: "var(--chart-cursor)" }} />
        <Bar dataKey="value" name="Count" radius={[4, 4, 0, 0]} barSize={22}>
          {data.map((d, i) => (
            <Cell key={i} fill={d.color ?? palette.brand} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function Sparkline({
  data,
  color = palette.cyan,
  className,
}: {
  data: number[];
  color?: string;
  className?: string;
}) {
  const points = data
    .map((v, i) => {
      const max = Math.max(...data);
      const min = Math.min(...data);
      const x = (i / Math.max(data.length - 1, 1)) * 100;
      const y = 24 - ((v - min) / Math.max(max - min, 1)) * 20;
      return `${x},${y}`;
    })
    .join(" ");
  return (
    <svg viewBox="0 0 100 26" preserveAspectRatio="none" className={cn("h-6 w-full", className)} aria-hidden>
      <polyline points={points} fill="none" stroke={color} strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
