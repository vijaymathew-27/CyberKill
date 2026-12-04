import { cn } from "../../lib/utils";

export function ScoreGauge({
  score,
  size = 160,
  label = "Risk Score",
  invert = false,
}: {
  score: number;
  size?: number;
  label?: string;
  invert?: boolean;
}) {
  const clamped = Math.max(0, Math.min(1, score));
  const radius = size / 2 - 14;
  const circumference = Math.PI * radius;
  const offset = circumference * (1 - clamped);
  const tone = invert
    ? clamped >= 0.7
      ? "var(--color-ok)"
      : clamped >= 0.4
        ? "var(--color-warn)"
        : "var(--color-crit)"
    : clamped >= 0.8
      ? "var(--color-crit)"
      : clamped >= 0.6
        ? "var(--color-warn)"
        : clamped >= 0.35
          ? "var(--color-warn)"
          : "var(--color-ok)";
  const verdict = invert
    ? clamped >= 0.7
      ? "TRUSTED"
      : clamped >= 0.4
        ? "PARTIAL"
        : "MISMATCH"
    : clamped >= 0.8
      ? "CRITICAL"
      : clamped >= 0.6
        ? "HIGH"
        : clamped >= 0.35
          ? "MODERATE"
          : "LOW";

  return (
    <div className="flex flex-col items-center" style={{ width: size }}>
      <svg width={size} height={size * 0.62} viewBox={`0 0 ${size} ${size * 0.62}`} aria-hidden>
        <path
          d={`M 14 ${size * 0.55} A ${radius} ${radius} 0 0 1 ${size - 14} ${size * 0.55}`}
          fill="none"
          stroke="var(--color-line)"
          strokeWidth={10}
          strokeLinecap="round"
        />
        <path
          d={`M 14 ${size * 0.55} A ${radius} ${radius} 0 0 1 ${size - 14} ${size * 0.55}`}
          fill="none"
          stroke={tone}
          strokeWidth={10}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 700ms cubic-bezier(0.16,1,0.3,1)" }}
        />
      </svg>
      <div className="-mt-6 text-center">
        <p className="tnum text-2xl font-semibold text-ink">{score.toFixed(2)}</p>
        <p className="text-[10px] font-semibold tracking-[0.16em] uppercase" style={{ color: tone }}>
          {verdict}
        </p>
        <p className="mt-0.5 text-[10px] text-faint">{label}</p>
      </div>
    </div>
  );
}

export function MiniStat({
  label,
  value,
  tone,
  className,
}: {
  label: string;
  value: string;
  tone?: string;
  className?: string;
}) {
  return (
    <div className={cn("rounded-lg border border-line bg-canvas/40 px-3 py-2.5", className)}>
      <p className="text-[10px] font-medium tracking-wide text-faint uppercase">{label}</p>
      <p className={cn("tnum mt-1 text-sm font-semibold text-ink", tone)}>{value}</p>
    </div>
  );
}
