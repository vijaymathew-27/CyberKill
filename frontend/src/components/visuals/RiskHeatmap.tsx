import { cn } from "../../lib/utils";

export interface HeatmapRow {
  label: string;
  values: number[];
}

const buckets = [
  { min: 0.78, color: "var(--color-crit)", label: "Critical" },
  { min: 0.58, color: "var(--color-warn)", label: "Elevated" },
  { min: 0.34, color: "var(--color-cyan)", label: "Guarded" },
  { min: 0, color: "var(--color-brand)", label: "Low" },
];

function colorFor(value: number) {
  return buckets.find((b) => value >= b.min)?.color ?? "var(--color-brand)";
}

export function RiskHeatmap({
  rows,
  columns,
  label = "Risk intensity heatmap",
  className,
}: {
  rows: HeatmapRow[];
  columns: string[];
  label?: string;
  className?: string;
}) {
  return (
    <div className={cn("w-full", className)}>
      <div className="overflow-x-auto">
        <div className="min-w-[420px]">
          <div className="mb-1 grid gap-1" style={{ gridTemplateColumns: `92px repeat(${columns.length}, minmax(0, 1fr))` }}>
            <span />
            {columns.map((c) => (
              <span key={c} className="text-center font-mono text-[8.5px] text-faint">
                {c}
              </span>
            ))}
          </div>
          <div role="img" aria-label={label} className="space-y-1">
            {rows.map((row) => (
              <div
                key={row.label}
                className="grid items-center gap-1"
                style={{ gridTemplateColumns: `92px repeat(${columns.length}, minmax(0, 1fr))` }}
              >
                <span className="truncate pr-1 text-[10px] text-muted">{row.label}</span>
                {row.values.map((v, i) => (
                  <span
                    key={i}
                    title={`${row.label} · ${columns[i]} · intensity ${(v * 100).toFixed(0)}%`}
                    aria-label={`${row.label}, ${columns[i]}, intensity ${(v * 100).toFixed(0)} percent`}
                    className="heat-cell h-5 rounded-[3px]"
                    style={{ backgroundColor: colorFor(v), opacity: 0.22 + v * 0.78 }}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3 text-[9px] text-faint">
          {buckets
            .slice()
            .reverse()
            .map((b) => (
              <span key={b.label} className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-[2px]" style={{ backgroundColor: b.color }} /> {b.label}
              </span>
            ))}
        </div>
        <span className="text-[9px] text-faint">Synthetic intensity · not live detection</span>
      </div>
    </div>
  );
}
