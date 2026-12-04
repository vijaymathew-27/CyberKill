import { useEffect, useMemo, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { Globe, Info, Layers, Radio, RotateCcw, ShieldAlert, X } from "lucide-react";
import { ThreatEventItem, useEventStream } from "../../hooks/useEventStream";

const API_BASE = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api/v1";
const OPENFREEMAP_LIBERTY = "https://tiles.openfreemap.org/styles/liberty";

type MapStyleMode = "cyber" | "standard";

interface GeoJSONFeature {
  type: "Feature";
  geometry: { type: "Point"; coordinates: [number, number] };
  properties: ThreatEventItem;
}

export function GlobalIntelligenceMapPage() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);

  const [features, setFeatures] = useState<GeoJSONFeature[]>([]);
  const [loading, setLoading] = useState(true);
  const [webglError, setWebglError] = useState(false);
  const [styleMode, setStyleMode] = useState<MapStyleMode>("cyber");
  const [selected, setSelected] = useState<ThreatEventItem | null>(null);
  const [category, setCategory] = useState("ALL");
  const [severity, setSeverity] = useState("ALL");
  const [dataState, setDataState] = useState<"LIVE,HISTORICAL" | "TEST">("LIVE,HISTORICAL");
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);

  const { status: sseStatus } = useEventStream((newEv) => {
    if (
      newEv.latitude != null &&
      newEv.longitude != null &&
      dataState.includes(newEv.data_state)
    ) {
      setFeatures((prev) => {
        if (prev.some((f) => f.properties.id === newEv.id)) return prev;
        return [
          {
            type: "Feature",
            geometry: { type: "Point", coordinates: [newEv.longitude!, newEv.latitude!] },
            properties: newEv,
          },
          ...prev,
        ];
      });
      setLastUpdated(new Date().toLocaleTimeString());
    }
  });

  const fetchGeoJSON = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/map/events.geojson?data_state=${dataState}`);
      if (res.ok) {
        const data = await res.json();
        setFeatures(data.features || []);
        setLastUpdated(new Date().toLocaleTimeString());
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGeoJSON();
  }, [dataState]);

  const filteredGeoJSON = useMemo(() => {
    const filtered = features.filter((f) => {
      if (category !== "ALL" && f.properties.event_type !== category) return false;
      if (severity !== "ALL" && f.properties.severity !== severity) return false;
      return true;
    });
    return {
      type: "FeatureCollection" as const,
      features: filtered,
    };
  }, [features, category, severity]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || mapRef.current) return;

    try {
      const map = new maplibregl.Map({
        container,
        style: OPENFREEMAP_LIBERTY,
        center: [10, 20],
        zoom: 1.6,
        attributionControl: false,
      });

      map.addControl(new maplibregl.NavigationControl(), "top-left");
      map.addControl(new maplibregl.FullscreenControl(), "top-left");
      map.addControl(
        new maplibregl.AttributionControl({
          compact: true,
          customAttribution: "OpenFreeMap © OpenStreetMap contributors",
        }),
        "bottom-right"
      );

      map.on("load", () => {
        map.addSource("cyberkill-events", {
          type: "geojson",
          data: filteredGeoJSON,
          cluster: true,
          clusterMaxZoom: 14,
          clusterRadius: 50,
        });

        map.addLayer({
          id: "clusters",
          type: "circle",
          source: "cyberkill-events",
          filter: ["has", "point_count"],
          paint: {
            "circle-color": "#0ea5e9",
            "circle-radius": ["step", ["get", "point_count"], 16, 10, 22, 30, 28],
            "circle-stroke-width": 2,
            "circle-stroke-color": "#0f172a",
          },
        });

        map.addLayer({
          id: "cluster-count",
          type: "symbol",
          source: "cyberkill-events",
          filter: ["has", "point_count"],
          layout: {
            "text-field": "{point_count_abbreviated}",
            "text-size": 12,
          },
          paint: {
            "text-color": "#ffffff",
          },
        });

        map.addLayer({
          id: "unclustered-point",
          type: "circle",
          source: "cyberkill-events",
          filter: ["!", ["has", "point_count"]],
          paint: {
            "circle-color": [
              "match",
              ["get", "severity"],
              "CRITICAL",
              "#ef4444",
              "HIGH",
              "#f97316",
              "MEDIUM",
              "#eab308",
              "#22d3ee",
            ],
            "circle-radius": 7,
            "circle-stroke-width": 2,
            "circle-stroke-color": "#0f172a",
          },
        });

        map.on("click", "clusters", async (e: maplibregl.MapLayerMouseEvent) => {
          const hits = map.queryRenderedFeatures(e.point, { layers: ["clusters"] });
          const clusterId = hits[0]?.properties?.cluster_id;
          const src = map.getSource("cyberkill-events") as maplibregl.GeoJSONSource;
          if (src && clusterId !== undefined) {
            const zoom = await src.getClusterExpansionZoom(clusterId);
            const coords = (hits[0].geometry as GeoJSON.Point).coordinates as [number, number];
            map.easeTo({ center: coords, zoom });
          }
        });

        map.on("click", "unclustered-point", (e: maplibregl.MapLayerMouseEvent) => {
          const hit = e.features?.[0];
          if (hit?.properties) {
            setSelected(hit.properties as unknown as ThreatEventItem);
          }
        });

        map.on("mouseenter", "unclustered-point", () => {
          map.getCanvas().style.cursor = "pointer";
        });
        map.on("mouseleave", "unclustered-point", () => {
          map.getCanvas().style.cursor = "";
        });
      });

      mapRef.current = map;
    } catch {
      setWebglError(true);
    }

    return () => {
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const src = map.getSource("cyberkill-events") as maplibregl.GeoJSONSource | undefined;
    if (src) {
      src.setData(filteredGeoJSON);
    }
  }, [filteredGeoJSON]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-semibold text-ink">
            <Globe className="h-5 w-5 text-cyan" />
            Global Intelligence Map (OpenFreeMap + MapLibre)
          </h1>
          <p className="text-xs text-muted">
            Vector map with GeoJSON clustering · {lastUpdated ? `Last updated: ${lastUpdated}` : "Waiting for verified security events."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
              sseStatus === "CONNECTED"
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                : "border-amber-500/30 bg-amber-500/10 text-amber-400"
            }`}
          >
            <Radio className="h-3.5 w-3.5" />
            Stream: {sseStatus}
          </span>
          <button
            onClick={fetchGeoJSON}
            className="inline-flex items-center gap-1 rounded-lg border border-line bg-panel px-3 py-1.5 text-xs text-ink hover:border-cyan/50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Refresh
          </button>
        </div>
      </div>

      {/* Filters & Style Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-panel/70 p-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-lg border border-line bg-canvas px-2.5 py-1.5 text-xs text-ink"
          >
            <option value="ALL">All Categories</option>
            <option value="ip_intel">Suspicious IPs</option>
            <option value="email_phishing">Email Security</option>
            <option value="sms_threat">SMS Threats</option>
            <option value="caller_reputation">Caller Reputation</option>
            <option value="location_share">Consent Location</option>
          </select>

          <select
            value={severity}
            onChange={(e) => setSeverity(e.target.value)}
            className="rounded-lg border border-line bg-canvas px-2.5 py-1.5 text-xs text-ink"
          >
            <option value="ALL">All Severities</option>
            <option value="CRITICAL">Critical</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>

          <select
            value={dataState}
            onChange={(e) => setDataState(e.target.value as "LIVE,HISTORICAL" | "TEST")}
            className="rounded-lg border border-line bg-canvas px-2.5 py-1.5 text-xs text-ink"
          >
            <option value="LIVE,HISTORICAL">LIVE & HISTORICAL</option>
            <option value="TEST">TEST DATA ONLY</option>
          </select>
        </div>

        {/* Map-Style Switcher */}
        <div className="flex items-center gap-1.5 text-xs">
          <Layers className="h-3.5 w-3.5 text-cyan" />
          <button
            onClick={() => setStyleMode("cyber")}
            className={`rounded-lg px-2.5 py-1 ${styleMode === "cyber" ? "bg-cyan text-slate-950 font-semibold" : "bg-canvas text-muted"}`}
          >
            Cyber Intelligence
          </button>
          <button
            onClick={() => setStyleMode("standard")}
            className={`rounded-lg px-2.5 py-1 ${styleMode === "standard" ? "bg-cyan text-slate-950 font-semibold" : "bg-canvas text-muted"}`}
          >
            Standard Map
          </button>
          <button
            disabled
            title="Satellite disabled: No verified satellite imagery provider configured"
            className="cursor-not-allowed rounded-lg bg-canvas/50 px-2.5 py-1 text-faint opacity-60"
          >
            Satellite (Unconfigured)
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="relative h-[560px] overflow-hidden rounded-xl border border-line bg-[#060b16] lg:col-span-2">
          {webglError ? (
            <div className="flex h-full flex-col items-center justify-center p-6 text-center">
              <ShieldAlert className="h-8 w-8 text-amber-400" />
              <p className="mt-2 text-sm font-medium text-ink">WebGL Unavailable</p>
              <p className="mt-1 text-xs text-muted">Your browser does not support WebGL for MapLibre GL JS.</p>
            </div>
          ) : (
            <div
              ref={containerRef}
              className={`h-full w-full ${styleMode === "cyber" ? "[&_.maplibregl-canvas]:invert [&_.maplibregl-canvas]:hue-rotate-180 [&_.maplibregl-canvas]:brightness-90" : ""}`}
            />
          )}

          {!loading && filteredGeoJSON.features.length === 0 && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
              <div className="rounded-xl border border-line bg-canvas/85 px-4 py-3 text-center backdrop-blur">
                <p className="text-xs font-medium text-ink">Waiting for verified security events.</p>
              </div>
            </div>
          )}

          <div className="pointer-events-none absolute bottom-3 left-3 flex items-center gap-1.5 rounded-lg border border-line bg-canvas/85 px-2.5 py-1 text-[11px] text-muted backdrop-blur">
            <Info className="h-3.5 w-3.5 text-cyan" />
            IP geolocation is approximate; never represents exact physical location.
          </div>
        </div>

        {/* Investigation Panel */}
        <div className="rounded-xl border border-line bg-panel p-4">
          {selected ? (
            <div className="space-y-3 text-xs">
              <div className="flex items-start justify-between">
                <div>
                  <span className="rounded bg-cyan/15 px-2 py-0.5 text-[10px] font-semibold text-cyan">
                    {selected.data_state} · {selected.severity}
                  </span>
                  <h2 className="mt-1 text-sm font-semibold text-ink">{selected.threat_classification}</h2>
                </div>
                <button onClick={() => setSelected(null)} className="text-muted hover:text-ink">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <dl className="space-y-1.5">
                <div className="flex justify-between"><dt className="text-muted">IP Address</dt><dd className="font-mono text-ink">{selected.ip_address || "N/A"}</dd></div>
                <div className="flex justify-between"><dt className="text-muted">Approx. Location</dt><dd className="text-ink">{[selected.city, selected.region, selected.country].filter(Boolean).join(", ") || "Unknown"}</dd></div>
                <div className="flex justify-between"><dt className="text-muted">Category</dt><dd className="text-ink">{selected.event_type}</dd></div>
                <div className="flex justify-between"><dt className="text-muted">Risk Score</dt><dd className="font-semibold text-amber-400">{(Number(selected.risk_score) * 100).toFixed(0)}%</dd></div>
                <div className="flex justify-between"><dt className="text-muted">Source</dt><dd className="text-ink">{selected.source}</dd></div>
                <div className="flex justify-between"><dt className="text-muted">Timestamp</dt><dd className="text-ink">{selected.created_at ? new Date(selected.created_at).toLocaleString() : "N/A"}</dd></div>
              </dl>
            </div>
          ) : (
            <div className="flex h-full flex-col items-center justify-center py-12 text-center">
              <Globe className="h-8 w-8 text-muted" />
              <p className="mt-2 text-sm font-medium text-ink">Select a Map Marker</p>
              <p className="mt-1 text-xs text-muted">
                Click any marker or cluster on the OpenFreeMap globe to inspect verified event details.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
