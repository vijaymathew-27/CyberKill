import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  forceCenter,
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  forceX,
  forceY,
  type SimulationLinkDatum,
  type SimulationNodeDatum,
} from "d3-force";
import { Maximize2, Minus, Plus } from "lucide-react";
import { cn } from "../../lib/utils";

export interface GraphNodeInput {
  id: string;
  label: string;
  riskScore: number;
  riskTier: "NORMAL" | "WATCHLIST" | "HIGH_RISK";
  isMerchant?: boolean;
  isCenter?: boolean;
}

export interface GraphLinkInput {
  source: string;
  target: string;
  amount?: number;
  count?: number;
}

interface FGNode extends SimulationNodeDatum, GraphNodeInput {
  degree: number;
}
type FGLink = SimulationLinkDatum<FGNode> & { amount?: number; count?: number };

const W = 960;
const H = 600;

const tierColor: Record<string, string> = {
  HIGH_RISK: "var(--color-crit)",
  WATCHLIST: "var(--color-warn)",
  NORMAL: "var(--color-brand)",
};

export function ForceGraph({
  nodes: nodeInputs,
  links: linkInputs,
  selectedId,
  onSelect,
  search = "",
  highlightIds,
  dimUnrelated = false,
  height = 560,
}: {
  nodes: GraphNodeInput[];
  links: GraphLinkInput[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  search?: string;
  highlightIds?: Set<string>;
  dimUnrelated?: boolean;
  height?: number;
}) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragRef = useRef<{ x: number; y: number; ox: number; oy: number; moved: boolean } | null>(null);
  const [transform, setTransform] = useState({ x: 0, y: 0, k: 1 });
  const [, forceRender] = useState(0);
  const [hovered, setHovered] = useState<string | null>(null);

  const graphData = useMemo(() => {
    const nodes: FGNode[] = nodeInputs.map((n) => ({ ...n, degree: 0 }));
    const byId = new Map(nodes.map((n) => [n.id, n]));
    const links: FGLink[] = linkInputs
      .filter((l) => byId.has(l.source) && byId.has(l.target))
      .map((l) => ({ source: l.source, target: l.target, amount: l.amount, count: l.count }));
    links.forEach((l) => {
      const s = typeof l.source === "string" ? byId.get(l.source) : (l.source as FGNode);
      const t = typeof l.target === "string" ? byId.get(l.target) : (l.target as FGNode);
      if (s) s.degree += 1;
      if (t) t.degree += 1;
    });
    return { nodes, links };
  }, [nodeInputs, linkInputs]);

  useEffect(() => {
    const sim = forceSimulation<FGNode>(graphData.nodes)
      .force(
        "link",
        forceLink<FGNode, FGLink>(graphData.links)
          .id((d) => d.id)
          .distance(72)
          .strength(0.35),
      )
      .force("charge", forceManyBody().strength(-230))
      .force("center", forceCenter(W / 2, H / 2))
      .force("x", forceX(W / 2).strength(0.035))
      .force("y", forceY(H / 2).strength(0.05))
      .force("collide", forceCollide<FGNode>().radius((d) => radiusFor(d) + 10))
      .alphaDecay(0.035);

    sim.on("tick", () => forceRender((v) => v + 1));
    return () => {
      sim.stop();
    };
  }, [graphData]);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const rect = svg.getBoundingClientRect();
      const px = ((event.clientX - rect.left) / rect.width) * W;
      const py = ((event.clientY - rect.top) / rect.height) * H;
      setTransform((prev) => {
        const k = Math.min(3, Math.max(0.4, prev.k * (event.deltaY < 0 ? 1.15 : 0.87)));
        return {
          k,
          x: px - ((px - prev.x) * k) / prev.k,
          y: py - ((py - prev.y) * k) / prev.k,
        };
      });
    };
    svg.addEventListener("wheel", onWheel, { passive: false });
    return () => svg.removeEventListener("wheel", onWheel);
  }, []);

  const toGraphPoint = useCallback((clientX: number, clientY: number) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: ((clientX - rect.left) / rect.width) * W,
      y: ((clientY - rect.top) / rect.height) * H,
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if ((e.target as Element).closest("[data-node='true']")) return;
    const p = toGraphPoint(e.clientX, e.clientY);
    dragRef.current = { x: p.x, y: p.y, ox: transform.x, oy: transform.y, moved: false };
    (e.target as Element).setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragRef.current) return;
    const p = toGraphPoint(e.clientX, e.clientY);
    dragRef.current.moved = true;
    setTransform((t) => ({
      ...t,
      x: dragRef.current!.ox + (p.x - dragRef.current!.x),
      y: dragRef.current!.oy + (p.y - dragRef.current!.y),
    }));
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  const query = search.trim().toLowerCase();
  const selectedNode = graphData.nodes.find((n) => n.id === selectedId);

  const riskClusters: { x: number; y: number; r: number; count: number }[] = [];
  {
    const risky = graphData.nodes.filter((n) => n.riskTier !== "NORMAL");
    const nodeById = new Map(graphData.nodes.map((n) => [n.id, n]));
    const neighbours = new Map<string, string[]>();
    graphData.links.forEach((l) => {
      const s = typeof l.source === "string" ? l.source : (l.source as FGNode).id;
      const t = typeof l.target === "string" ? l.target : (l.target as FGNode).id;
      neighbours.set(s, [...(neighbours.get(s) ?? []), t]);
      neighbours.set(t, [...(neighbours.get(t) ?? []), s]);
    });
    const consumed = new Set<string>();
    risky
      .slice()
      .sort((a, b) => b.riskScore - a.riskScore)
      .forEach((start) => {
        if (consumed.has(start.id)) return;
        const nearby = (neighbours.get(start.id) ?? [])
          .map((id) => nodeById.get(id))
          .filter((n): n is FGNode => Boolean(n));
        const placed = [start, ...nearby].filter((n) => n.x !== undefined && n.y !== undefined);
        if (!placed.length) return;
        const cx = placed.reduce((a, n) => a + (n.x ?? 0), 0) / placed.length;
        const cy = placed.reduce((a, n) => a + (n.y ?? 0), 0) / placed.length;
        const radius = Math.min(
          112,
          Math.max(38, Math.max(...placed.map((n) => Math.hypot((n.x ?? 0) - cx, (n.y ?? 0) - cy))) + 24),
        );
        const overlaps = riskClusters.some((c) => Math.hypot(c.x - cx, c.y - cy) < (c.r + radius) * 0.5);
        consumed.add(start.id);
        nearby.forEach((n) => {
          if (n.riskTier !== "NORMAL") consumed.add(n.id);
        });
        if (overlaps) return;
        riskClusters.push({
          x: cx,
          y: cy,
          r: radius,
          count: 1 + nearby.filter((n) => n.riskTier !== "NORMAL").length,
        });
      });
    riskClusters.splice(6);
  }

  const focusNodes = useMemo(() => {
    if (!selectedNode) return null;
    const set = new Set<string>([selectedNode.id]);
    graphData.links.forEach((l) => {
      const s = typeof l.source === "string" ? l.source : (l.source as FGNode).id;
      const t = typeof l.target === "string" ? l.target : (l.target as FGNode).id;
      if (s === selectedNode.id) set.add(t);
      if (t === selectedNode.id) set.add(s);
    });
    return set;
  }, [selectedNode, graphData.links]);

  const visible = (n: FGNode) => {
    if (!query) return true;
    return n.id.toLowerCase().includes(query) || n.label.toLowerCase().includes(query);
  };

  return (
    <div className="relative overflow-hidden rounded-xl border border-line graph-surface" style={{ height }}>
      <div className="pointer-events-none absolute inset-0 grid-backdrop opacity-40" aria-hidden />
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className="relative h-full w-full cursor-grab touch-none active:cursor-grabbing"
        role="application"
        aria-label="Interactive financial network graph. Click a node to inspect the account."
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      >
        <defs>
          <marker id="arrow" viewBox="0 0 10 10" refX="18" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--color-line-strong)" />
          </marker>
          <marker id="arrowHot" viewBox="0 0 10 10" refX="18" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--color-crit)" />
          </marker>
          <radialGradient id="nodeGlow">
            <stop offset="0%" stopColor="var(--color-cyan)" stopOpacity="0.35" />
            <stop offset="100%" stopColor="var(--color-cyan)" stopOpacity="0" />
          </radialGradient>
        </defs>

        <g transform={`translate(${transform.x},${transform.y}) scale(${transform.k})`}>
          {riskClusters.map((c, i) => (
            <g key={`cluster-${i}`} className="pointer-events-none">
              <circle cx={c.x} cy={c.y} r={c.r} fill="var(--color-crit)" fillOpacity="0.035" stroke="var(--color-crit)" strokeOpacity="0.32" strokeWidth="0.9" strokeDasharray="5 5" />
              <circle cx={c.x} cy={c.y} r={c.r} fill="none" stroke="var(--color-warn)" strokeOpacity="0.12" strokeWidth="1" />
              <text x={c.x} y={c.y - c.r - 5} textAnchor="middle" fontSize="7.5" fill="var(--color-warn)" fillOpacity="0.7" className="font-mono">
                {c.count > 1 ? `SUSPICIOUS CLUSTER · ${c.count}` : "RISK NEIGHBOURHOOD"}
              </text>
            </g>
          ))}
          {graphData.links.map((link, i) => {
            const s = link.source as FGNode;
            const t = link.target as FGNode;
            if (!s || !t || s.x === undefined || t.x === undefined) return null;
            const sActive = focusNodes?.has(s.id) && focusNodes?.has(t.id);
            const hot = s.riskTier === "HIGH_RISK" || t.riskTier === "HIGH_RISK";
            const dim =
              (dimUnrelated && focusNodes && !sActive) ||
              !visible(s) ||
              !visible(t);
            return (
              <line
                key={i}
                x1={s.x}
                y1={s.y}
                x2={t.x}
                y2={t.y}
                stroke={hot ? "var(--color-crit)" : sActive ? "var(--color-cyan)" : "var(--color-line-strong)"}
                strokeWidth={hot ? 1.2 : sActive ? 1.1 : 0.7}
                strokeOpacity={dim ? 0.08 : hot ? 0.45 : 0.3}
                markerEnd={hot && !dim ? "url(#arrowHot)" : "url(#arrow)"}
                className={hot && !dim ? "flow-line" : undefined}
              />
            );
          })}

          {graphData.nodes.map((node) => {
            if (node.x === undefined || node.y === undefined) return null;
            const isSelected = node.id === selectedId;
            const isHover = node.id === hovered;
            const r = radiusFor(node) + (isSelected ? 3 : 0);
            const color = node.isMerchant ? "var(--color-highlight)" : tierColor[node.riskTier] ?? "var(--color-brand)";
            const dim =
              (dimUnrelated && focusNodes && !focusNodes.has(node.id)) ||
              (!!highlightIds && highlightIds.size > 0 && !highlightIds.has(node.id)) ||
              !visible(node);
            const showLabel =
              isSelected || isHover || node.riskTier !== "NORMAL" || node.riskScore >= 0.5 || transform.k > 1.5;
            return (
              <g
                key={node.id}
                data-node="true"
                transform={`translate(${node.x},${node.y})`}
                opacity={dim ? 0.18 : 1}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelect?.(node.id);
                }}
                onPointerEnter={() => setHovered(node.id)}
                onPointerLeave={() => setHovered(null)}
                className="cursor-pointer"
                role="button"
                tabIndex={0}
                aria-label={`${node.label}, risk ${node.riskScore.toFixed(2)}, ${node.riskTier}`}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") onSelect?.(node.id);
                }}
              >
                {(isSelected || node.riskScore >= 0.75) && (
                  <circle r={r + 10} fill="url(#nodeGlow)" />
                )}
                <circle r={r + 2} fill="var(--graph-bg)" stroke={color} strokeOpacity={0.35} strokeWidth={1} />
                <circle
                  r={r}
                  fill={color}
                  fillOpacity={node.riskTier === "NORMAL" ? 0.85 : 0.95}
                  stroke={isSelected ? "var(--color-ink)" : color}
                  strokeWidth={isSelected ? 2 : 1}
                />
                {node.isCenter && <circle r={r + 5} fill="none" stroke="var(--color-cyan)" strokeWidth={1} strokeOpacity={0.6} strokeDasharray="3 3" />}
                {showLabel && (
                  <text
                    y={r + 11}
                    textAnchor="middle"
                    fontSize={9}
                    fill={isSelected ? "var(--color-ink)" : "var(--color-muted)"}
                    className="pointer-events-none font-mono"
                  >
                    {node.id}
                  </text>
                )}
              </g>
            );
          })}
        </g>
      </svg>

      <div className="absolute top-3 right-3 flex flex-col gap-1 rounded-lg border border-line bg-panel/90 p-1 backdrop-blur">
        <button
          onClick={() => setTransform((t) => ({ ...t, k: Math.min(3, t.k * 1.2) }))}
          className="grid h-7 w-7 cursor-pointer place-items-center rounded text-muted transition hover:bg-ink/5 hover:text-ink"
          aria-label="Zoom in"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
        <button
          onClick={() => setTransform((t) => ({ ...t, k: Math.max(0.4, t.k * 0.83) }))}
          className="grid h-7 w-7 cursor-pointer place-items-center rounded text-muted transition hover:bg-ink/5 hover:text-ink"
          aria-label="Zoom out"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <button
          onClick={() => setTransform({ x: 0, y: 0, k: 1 })}
          className="grid h-7 w-7 cursor-pointer place-items-center rounded text-muted transition hover:bg-ink/5 hover:text-ink"
          aria-label="Reset view"
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="absolute bottom-3 left-3 flex flex-wrap items-center gap-3 rounded-lg border border-line bg-panel/90 px-3 py-2 text-[10px] text-muted backdrop-blur">
        <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-crit" /> High risk</span>
        <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-warn" /> Watchlist</span>
        <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-brand" /> Normal</span>
        <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-highlight" /> Merchant</span>
        <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full border border-dashed border-crit" /> Suspicious cluster</span>
        <span className="text-faint">Drag to pan · Scroll to zoom</span>
      </div>
    </div>
  );
}

function radiusFor(node: FGNode): number {
  if (node.isCenter) return 13;
  if (node.riskTier === "HIGH_RISK") return 10;
  if (node.riskTier === "WATCHLIST") return 8;
  return Math.min(7, 4 + node.degree * 0.4);
}

export interface RelationNode {
  id: string;
  label: string;
  kind: string;
  tone: "brand" | "cyan" | "ok" | "warn" | "crit" | "violet";
}

const relationTone: Record<RelationNode["tone"], string> = {
  brand: "var(--color-brand)",
  cyan: "var(--color-cyan)",
  ok: "var(--color-ok)",
  warn: "var(--color-warn)",
  crit: "var(--color-crit)",
  violet: "var(--color-highlight)",
};

export function RelationGraph({
  nodes,
  centerId,
  className,
}: {
  nodes: RelationNode[];
  centerId: string;
  className?: string;
}) {
  const [active, setActive] = useState(centerId);
  const center = nodes.find((n) => n.id === centerId) ?? nodes[0];
  const satellites = nodes.filter((n) => n.id !== center.id);
  const cx = 300;
  const cy = 190;
  const radius = 132;
  const activeNode = nodes.find((n) => n.id === active) ?? center;

  return (
    <div className={cn("relative", className)}>
      <svg viewBox="0 0 600 380" className="w-full" role="img" aria-label="Incident relationship graph">
        {satellites.map((n, i) => {
          const angle = (i / satellites.length) * Math.PI * 2 - Math.PI / 2;
          const x = cx + Math.cos(angle) * radius;
          const y = cy + Math.sin(angle) * radius * 0.82;
          const isActive = n.id === active;
          return (
            <g key={n.id}>
              <line
                x1={cx}
                y1={cy}
                x2={x}
                y2={y}
                stroke={relationTone[n.tone]}
                strokeOpacity={isActive ? 0.7 : 0.22}
                strokeWidth={isActive ? 1.6 : 1}
                strokeDasharray={n.tone === "violet" ? "4 3" : undefined}
              />
              <g
                transform={`translate(${x},${y})`}
                className="cursor-pointer"
                onClick={() => setActive(n.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === "Enter" && setActive(n.id)}
                aria-label={n.label}
              >
                <circle r={isActive ? 10 : 7} fill="var(--graph-bg)" stroke={relationTone[n.tone]} strokeWidth={2} />
                <circle r={isActive ? 4 : 2.5} fill={relationTone[n.tone]} />
                <text
                  y={-13}
                  textAnchor="middle"
                  fontSize={8.5}
                  fill={isActive ? "var(--color-ink)" : "var(--color-muted)"}
                  className="pointer-events-none"
                >
                  {n.label}
                </text>
              </g>
            </g>
          );
        })}
        <g>
          <circle cx={cx} cy={cy} r={28} fill={relationTone[center.tone]} fillOpacity={0.12} />
          <circle cx={cx} cy={cy} r={20} fill={relationTone[center.tone]} fillOpacity={0.9} stroke="var(--color-ink)" strokeOpacity={0.4} />
          <text x={cx} y={cy + 4} textAnchor="middle" fontSize={10} fontWeight={700} fill="var(--color-canvas)">
            {center.kind.slice(0, 2).toUpperCase()}
          </text>
          <text x={cx} y={cy + 44} textAnchor="middle" fontSize={9} fill="var(--color-ink)" className="font-medium">
            {center.label}
          </text>
        </g>
      </svg>
      <div className="mt-1 flex items-center justify-between rounded-lg border border-line bg-canvas/40 px-3 py-2">
        <div>
          <p className="text-[10px] text-faint uppercase tracking-wide">{activeNode.kind}</p>
          <p className="text-xs font-medium text-ink">{activeNode.label}</p>
        </div>
        <span className="h-2 w-2 rounded-full" style={{ background: relationTone[activeNode.tone] }} />
      </div>
    </div>
  );
}
