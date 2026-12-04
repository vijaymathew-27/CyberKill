import { useNavigate } from "react-router-dom";
import { cn } from "../../lib/utils";

interface MapNode {
  id: string;
  label: string;
  x: number;
  y: number;
  tone: "cyan" | "brand" | "ok" | "warn" | "crit";
  to?: string;
  meta: string;
}

const nodeTone = {
  cyan: "var(--color-cyan)",
  brand: "var(--color-brand)",
  ok: "var(--color-ok)",
  warn: "var(--color-warn)",
  crit: "var(--color-crit)",
} as const;

const nodes: MapNode[] = [
  { id: "gateway", label: "Payment Gateway", x: 150, y: 92, tone: "brand", to: "/behaviour", meta: "428K sessions/d" },
  { id: "kinesis", label: "KinesisGraph", x: 520, y: 54, tone: "cyan", to: "/graph", meta: "220 accounts" },
  { id: "email", label: "Email Telemetry", x: 760, y: 118, tone: "warn", to: "/email", meta: "24K analysed" },
  { id: "caller", label: "Caller Intel", x: 760, y: 250, tone: "ok", to: "/callers", meta: "12.8K sessions" },
  { id: "ip", label: "IP Reputation", x: 560, y: 300, tone: "crit", to: "/ip", meta: "642 signals" },
  { id: "device", label: "Endpoint", x: 310, y: 292, tone: "warn", to: "/devices", meta: "94 events" },
  { id: "hub", label: "Fusion Core", x: 430, y: 178, tone: "cyan", to: "/investigations", meta: "9.8K threats" },
];

const edges: { from: string; to: string; hot?: boolean }[] = [
  { from: "gateway", to: "hub" },
  { from: "kinesis", to: "hub" },
  { from: "email", to: "hub", hot: true },
  { from: "caller", to: "hub" },
  { from: "ip", to: "hub", hot: true },
  { from: "device", to: "hub", hot: true },
  { from: "gateway", to: "device" },
  { from: "kinesis", to: "ip" },
  { from: "email", to: "caller" },
];

export function NetworkActivityMap({ className }: { className?: string }) {
  const navigate = useNavigate();
  const byId = new Map(nodes.map((n) => [n.id, n]));

  return (
    <div className={cn("relative overflow-hidden rounded-lg border border-line/80 graph-surface", className)}>
      <div className="pointer-events-none absolute inset-0 grid-backdrop-fine opacity-50" aria-hidden />
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: "radial-gradient(60% 60% at 52% 46%, rgb(var(--accent-rgb) / calc(0.05 + var(--glow-strength) * 0.06)), transparent 70%)" }}
        aria-hidden
      />
      <svg viewBox="0 0 900 360" className="relative h-full w-full" role="img" aria-label="Simulated network telemetry map linking payment, email, caller, IP, endpoint and fusion modules">
        <g stroke="var(--color-line)" strokeOpacity="0.5" strokeWidth="0.5" fill="none">
          <circle cx="430" cy="178" r="62" />
          <circle cx="430" cy="178" r="118" strokeDasharray="2 6" />
          <circle cx="430" cy="178" r="174" strokeDasharray="2 10" />
          <line x1="0" y1="178" x2="900" y2="178" strokeDasharray="1 7" />
          <line x1="430" y1="0" x2="430" y2="360" strokeDasharray="1 7" />
        </g>

        {edges.map((e, i) => {
          const s = byId.get(e.from);
          const t = byId.get(e.to);
          if (!s || !t) return null;
          const color = e.hot ? "var(--color-crit)" : "var(--color-cyan)";
          return (
            <g key={i}>
              <line x1={s.x} y1={s.y} x2={t.x} y2={t.y} stroke={color} strokeWidth="0.9" strokeOpacity={e.hot ? 0.22 : 0.16} />
              <line
                x1={s.x}
                y1={s.y}
                x2={t.x}
                y2={t.y}
                stroke={color}
                strokeWidth={e.hot ? 1.4 : 1}
                strokeOpacity={e.hot ? 0.75 : 0.5}
                className="flow-line"
                style={{ animationDelay: `${i * 0.22}s` }}
              />
            </g>
          );
        })}

        {nodes.map((n) => {
          const color = nodeTone[n.tone];
          const isHub = n.id === "hub";
          return (
            <g
              key={n.id}
              transform={`translate(${n.x},${n.y})`}
              role="button"
              tabIndex={0}
              aria-label={`${n.label}, ${n.meta}${n.to ? ", open module" : ""}`}
              className="cursor-pointer outline-none [&:focus-visible>circle]:stroke-white"
              onClick={() => n.to && navigate(n.to)}
              onKeyDown={(e) => {
                if ((e.key === "Enter" || e.key === " ") && n.to) {
                  e.preventDefault();
                  navigate(n.to);
                }
              }}
            >
              <circle r={isHub ? 30 : 20} fill={color} fillOpacity="0.05" />
              {(n.tone === "crit" || n.tone === "warn") && (
                <circle r={isHub ? 22 : 13} fill="none" stroke={color} strokeOpacity="0.4" strokeWidth="1" className="sonar-ring" />
              )}
              <circle r={isHub ? 15 : 9} fill="var(--graph-bg)" stroke={color} strokeWidth={isHub ? 1.8 : 1.3} />
              <circle r={isHub ? 6 : 3.2} fill={color} className={n.tone === "crit" ? "live-dot" : undefined} />
              <text y={isHub ? 27 : 22} textAnchor="middle" fontSize="10" fontWeight="600" fill="var(--color-ink)">
                {n.label}
              </text>
              <text y={isHub ? 39 : 33} textAnchor="middle" fontSize="8.5" fill="var(--color-faint)" className="font-mono">
                {n.meta}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="absolute top-2.5 left-3 flex items-center gap-3 rounded-md border border-line/70 bg-panel/80 px-2.5 py-1 text-[9px] tracking-wide text-faint uppercase backdrop-blur">
        <span className="flex items-center gap-1.5">
          <span className="live-dot h-1.5 w-1.5 rounded-full bg-ok" /> Simulated telemetry
        </span>
        <span className="hidden sm:inline">Click a node to open its console</span>
      </div>
    </div>
  );
}
