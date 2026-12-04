import type { LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";
import { cn } from "../../lib/utils";
import { ProgressBar } from "./Feedback";
import { GlassStatCard } from "./Glass";
import { Tooltip } from "./Tooltip";

export function KpiCard({
  label,
  value,
  icon: Icon,
  delta,
  hint,
  tone = "brand",
  to,
  progress,
}: {
  label: string;
  value: string | number;
  icon: LucideIcon;
  delta?: number;
  hint?: string;
  tone?: "brand" | "cyan" | "ok" | "warn" | "crit";
  to?: string;
  progress?: number;
}) {
  const toneMap = {
    brand: "text-brand-soft bg-brand/10 border-brand/20",
    cyan: "text-cyan bg-cyan/10 border-cyan/20",
    ok: "text-ok bg-ok/10 border-ok/20",
    warn: "text-warn bg-warn/10 border-warn/20",
    crit: "text-crit bg-crit/10 border-crit/20",
  };
  const barTone = tone === "brand" ? "brand" : tone;

  const inner = (
    <GlassStatCard className="group relative h-full transition duration-200 hover:border-line-strong">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] font-medium tracking-wide text-muted uppercase">{label}</span>
          {hint && (
            <Tooltip label={hint}>
              <span className="grid h-3.5 w-3.5 cursor-help place-items-center rounded-full border border-line text-[8px] font-semibold text-faint">
                i
              </span>
            </Tooltip>
          )}
        </div>
        <span className={cn("grid h-7 w-7 shrink-0 place-items-center rounded-md border", toneMap[tone])}>
          <Icon className="h-3.5 w-3.5" aria-hidden />
        </span>
      </div>
      <p className="tnum mt-3 text-2xl font-semibold tracking-tight text-ink">{value}</p>
      <div className="mt-2 flex items-center justify-between gap-2">
        {delta !== undefined ? (
          <span
            className={cn(
              "tnum inline-flex items-center gap-1 text-[11px] font-medium",
              delta >= 0 ? "text-ok" : "text-crit",
            )}
          >
            {delta >= 0 ? "▲" : "▼"} {Math.abs(delta).toFixed(1)}%
            <span className="font-normal text-faint">vs prev. period</span>
          </span>
        ) : (
          <span className="text-[11px] text-faint">DEMO DATA</span>
        )}
      </div>
      {progress !== undefined && (
        <ProgressBar value={progress} tone={barTone} className="mt-3" label={`${label} progress`} />
      )}
    </GlassStatCard>
  );

  if (to) {
    return (
      <Link to={to} className="block h-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan">
        {inner}
      </Link>
    );
  }
  return inner;
}
