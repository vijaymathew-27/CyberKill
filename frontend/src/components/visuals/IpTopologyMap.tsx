import { useState } from "react";

interface TopologyNode {
  id: string;
  label: string;
  value: string;
  tone: "cyan" | "brand" | "ok" | "warn" | "crit";
}

const toneMap = {
  cyan: "var(--color-cyan)",
  brand: "var(--color-brand)",
  ok: "var(--color-ok)",
  warn: "var(--color-warn)",
  crit: "var(--color-crit)",
} as const;

export function IpTopologyMap({
  ip,
  asn,
  org,
  country,
  reverseDns,
  flags,
}: {
  ip: string;
  asn: string;
  org: string;
  country: string;
  reverseDns: string;
  flags: string[];
}) {
  const satellites: TopologyNode[] = [
    { id: "asn", label: "ASN", value: asn || "Unknown", tone: "brand" },
    { id: "org", label: "Network owner", value: org || "Unknown", tone: "brand" },
    { id: "geo", label: "Approx. location", value: country || "Unknown", tone: "cyan" },
    { id: "dns", label: "Reverse DNS", value: reverseDns, tone: "cyan" },
    { id: "flags", label: "Anonymising flags", value: flags.length ? flags.join(" · ") : "None observed", tone: flags.length ? "crit" : "ok" },
    { id: "risk", label: "Reputation source", value: "Synthetic demo provider", tone: "warn" },
  ];
  const [selected, setSelected] = useState("asn");
  const active = satellites.find((n) => n.id === selected) ?? satellites[0];
  const cx = 300;
  const cy = 168;
  const radius = 124;

  return (
    <div className="relative overflow-hidden rounded-lg border border-line/80 graph-surface">
      <div className="pointer-events-none absolute inset-0 grid-backdrop-fine opacity-40" aria-hidden />
      <svg viewBox="0 0 600 336" className="relative w-full" role="img" aria-label={`Simulated network topology for ${ip}`}>
        <g stroke="var(--color-line)" strokeOpacity="0.45" fill="none">
          <circle cx={cx} cy={cy} r="58" strokeDasharray="2 5" />
          <circle cx={cx} cy={cy} r="104" strokeDasharray="2 7" />
          <circle cx={cx} cy={cy} r="152" strokeDasharray="2 9" />
        </g>
        {satellites.map((n, i) => {
          const angle = (i / satellites.length) * Math.PI * 2 - Math.PI / 2;
          const x = cx + Math.cos(angle) * radius;
          const y = cy + Math.sin(angle) * radius * 0.82;
          const isActive = n.id === selected;
          const color = toneMap[n.tone];
          return (
            <g key={n.id}>
              <line x1={cx} y1={cy} x2={x} y2={y} stroke={color} strokeOpacity={isActive ? 0.7 : 0.18} strokeWidth={isActive ? 1.4 : 0.8} />
              <g
                transform={`translate(${x},${y})`}
                role="button"
                tabIndex={0}
                aria-label={`${n.label}: ${n.value}`}
                className="cursor-pointer outline-none"
                onClick={() => setSelected(n.id)}
                onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && setSelected(n.id)}
              >
                <circle r={isActive ? 8 : 5.5} fill="var(--graph-bg)" stroke={color} strokeWidth={isActive ? 2 : 1.4} />
                <circle r={isActive ? 3 : 2} fill={color} />
                <text y={-12} textAnchor="middle" fontSize="8" fill={isActive ? "var(--color-ink)" : "var(--color-muted)"}>
                  {n.label}
                </text>
              </g>
            </g>
          );
        })}
        <g transform={`translate(${cx},${cy})`}>
          <circle r="34" fill="var(--color-cyan)" fillOpacity="0.06" />
          <circle r="24" fill="var(--graph-bg)" stroke="var(--color-cyan)" strokeOpacity="0.6" strokeWidth="1.2" />
          <circle r="4" fill="var(--color-cyan)" className="live-dot" />
          <text y="4" textAnchor="middle" fontSize="8" fill="var(--color-ink)" className="font-mono">
            {ip.length > 18 ? `${ip.slice(0, 16)}…` : ip}
          </text>
          <text y="46" textAnchor="middle" fontSize="8" fill="var(--color-faint)" className="font-mono">
            OBSERVED ENDPOINT
          </text>
        </g>
      </svg>
      <div className="relative flex items-center justify-between gap-3 border-t border-line/70 px-3 py-2">
        <div className="min-w-0">
          <p className="text-[9px] tracking-wide text-faint uppercase">{active.label}</p>
          <p className="truncate font-mono text-[10.5px] text-ink" title={active.value}>{active.value}</p>
        </div>
        <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: toneMap[active.tone] }} />
      </div>
      <p className="border-t border-line/60 px-3 py-1.5 text-[9px] text-faint">
        Synthetic topology for demonstration. Links do not imply ownership or malicious association.
      </p>
    </div>
  );
}
