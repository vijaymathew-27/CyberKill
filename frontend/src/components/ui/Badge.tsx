import type { ReactNode } from "react";
import { cn } from "../../lib/utils";

export type Tone = "neutral" | "brand" | "cyan" | "ok" | "warn" | "crit" | "muted";

const tones: Record<Tone, string> = {
  neutral: "border-line bg-raised text-muted",
  brand: "border-brand/30 bg-brand/10 text-brand-soft",
  cyan: "border-cyan/30 bg-cyan/10 text-cyan",
  ok: "border-ok/30 bg-ok/10 text-ok",
  warn: "border-warn/30 bg-warn/10 text-warn",
  crit: "border-crit/30 bg-crit/10 text-crit",
  muted: "border-line bg-ink/5 text-faint",
};

const dotTones: Record<Tone, string> = {
  neutral: "bg-faint",
  brand: "bg-brand",
  cyan: "bg-cyan",
  ok: "bg-ok",
  warn: "bg-warn",
  crit: "bg-crit",
  muted: "bg-faint",
};

export function Badge({
  tone = "neutral",
  children,
  dot = false,
  className,
}: {
  tone?: Tone;
  children: ReactNode;
  dot?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap",
        tones[tone],
        className,
      )}
    >
      {dot && <span className={cn("h-1.5 w-1.5 rounded-full", dotTones[tone])} aria-hidden />}
      {children}
    </span>
  );
}

export function riskToneFromLevel(level: string): Tone {
  const l = level.toUpperCase();
  if (l.includes("CRITICAL")) return "crit";
  if (l.includes("HIGH")) return "crit";
  if (l.includes("MODERATE") || l.includes("MEDIUM")) return "warn";
  if (l.includes("LOW") || l.includes("NORMAL") || l.includes("SAFE")) return "ok";
  return "neutral";
}

export function RiskBadge({
  level,
  score,
  className,
}: {
  level?: string;
  score?: number;
  className?: string;
}) {
  const tone = level
    ? riskToneFromLevel(level)
    : score !== undefined
      ? riskToneFromLevel(
          score >= 0.8 ? "CRITICAL" : score >= 0.6 ? "HIGH" : score >= 0.35 ? "MODERATE" : "LOW",
        )
      : "neutral";
  const label = level
    ? level.replace(/_/g, " ")
    : score !== undefined
      ? score >= 0.8
        ? "CRITICAL"
        : score >= 0.6
          ? "HIGH"
          : score >= 0.35
            ? "MODERATE"
            : "LOW"
      : "UNKNOWN";
  return (
    <Badge tone={tone} dot className={className}>
      {score !== undefined && (
        <span className="tnum font-semibold">{score.toFixed(2)}</span>
      )}
      {label}
    </Badge>
  );
}

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const s = status.toLowerCase().replace(/_/g, " ");
  let tone: Tone = "neutral";
  if (s.includes("new") || s.includes("open")) tone = "brand";
  else if (s.includes("investigat") || s.includes("review")) tone = "cyan";
  else if (s.includes("escalat")) tone = "crit";
  else if (s.includes("resolved")) tone = "ok";
  else if (s.includes("false")) tone = "muted";
  return (
    <Badge tone={tone} dot className={cn("capitalize", className)}>
      {status.replace(/_/g, " ")}
    </Badge>
  );
}

export function DeltaBadge({ value, invert = false }: { value: number; invert?: boolean }) {
  const positive = value >= 0;
  const good = invert ? !positive : positive;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 text-[11px] font-medium tnum",
        good ? "text-ok" : "text-crit",
      )}
    >
      {positive ? "▲" : "▼"} {Math.abs(value).toFixed(1)}%
    </span>
  );
}
