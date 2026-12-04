import { useEffect, useState } from "react";

export interface ThreatEventItem {
  id: number;
  event_type: string;
  data_state: "LIVE" | "HISTORICAL" | "TEST";
  source: string;
  ip_address?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  country?: string | null;
  region?: string | null;
  city?: string | null;
  isp?: string | null;
  asn?: string | null;
  is_vpn_or_proxy?: boolean;
  is_hosting?: boolean;
  dest_latitude?: number | null;
  dest_longitude?: number | null;
  dest_label?: string | null;
  threat_classification: string;
  risk_score: number;
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  confidence_level: number;
  summary: string;
  created_at: string | null;
}

const API_BASE = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api/v1";

export function useEventStream(onEvent?: (ev: ThreatEventItem) => void) {
  const [status, setStatus] = useState<"CONNECTED" | "CONNECTING" | "DISCONNECTED">("CONNECTING");
  const [liveEvents, setLiveEvents] = useState<ThreatEventItem[]>([]);

  useEffect(() => {
    const es = new EventSource(`${API_BASE}/events/stream`);

    es.addEventListener("connected", () => {
      setStatus("CONNECTED");
    });

    es.addEventListener("threat_event", (e: MessageEvent) => {
      try {
        const parsed: ThreatEventItem = JSON.parse(e.data);
        setLiveEvents((prev) => [parsed, ...prev].slice(0, 100));
        onEvent?.(parsed);
      } catch {
        // ignore malformed SSE payload
      }
    });

    es.onerror = () => {
      setStatus("DISCONNECTED");
    };

    return () => {
      es.close();
    };
  }, []);

  return { status, liveEvents };
}
