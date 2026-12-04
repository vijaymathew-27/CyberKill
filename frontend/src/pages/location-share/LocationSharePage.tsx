import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { Copy, MapPin, ShieldCheck, StopCircle } from "lucide-react";

const API_BASE = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api/v1";

interface ShareSession {
  session_token: string;
  label: string;
  status: string;
  latitude?: number | null;
  longitude?: number | null;
  accuracy_meters?: number | null;
  last_updated_at?: string | null;
  expires_at: string;
}

export function LocationSharePage() {
  const { token } = useParams<{ token?: string }>();
  const [sessions, setSessions] = useState<ShareSession[]>([]);
  const [label, setLabel] = useState("Authorized Incident Verification");
  const [expiresIn, setExpiresIn] = useState(15);
  const [activeSession, setActiveSession] = useState<ShareSession | null>(null);
  const [sharing, setSharing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const watchIdRef = useRef<number | null>(null);

  const loadSessions = async () => {
    const res = await fetch(`${API_BASE}/location-share/sessions`);
    if (res.ok) {
      const data = await res.json();
      setSessions(data.sessions || []);
    }
  };

  useEffect(() => {
    if (token) {
      fetch(`${API_BASE}/location-share/sessions/${token}`)
        .then((r) => (r.ok ? r.json() : Promise.reject("Session not found")))
        .then((d) => setActiveSession(d))
        .catch((e) => setError(String(e)));
    } else {
      loadSessions();
    }
    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, [token]);

  const createInvitation = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch(`${API_BASE}/location-share/sessions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ label, expires_in_minutes: expiresIn }),
    });
    if (res.ok) {
      loadSessions();
    }
  };

  const startSharing = () => {
    if (!token || !navigator.geolocation) {
      setError("Browser Geolocation API is not supported.");
      return;
    }
    setError(null);
    setSharing(true);
    watchIdRef.current = navigator.geolocation.watchPosition(
      async (pos) => {
        await fetch(`${API_BASE}/location-share/sessions/${token}/update`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            consent_granted: true,
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            accuracy_meters: pos.coords.accuracy,
          }),
        });
        setActiveSession((prev) =>
          prev
            ? {
                ...prev,
                status: "ACTIVE",
                latitude: pos.coords.latitude,
                longitude: pos.coords.longitude,
                accuracy_meters: pos.coords.accuracy,
                last_updated_at: new Date().toISOString(),
              }
            : prev
        );
      },
      (err) => {
        setError(`Geolocation permission denied or unavailable: ${err.message}`);
        setSharing(false);
      },
      { enableHighAccuracy: true, maximumAge: 10000 }
    );
  };

  const stopSharing = async () => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setSharing(false);
    if (token) {
      await fetch(`${API_BASE}/location-share/sessions/${token}/stop`, { method: "POST" });
      setActiveSession((prev) => (prev ? { ...prev, status: "STOPPED" } : prev));
    }
  };

  if (token) {
    return (
      <div className="mx-auto max-w-xl space-y-4 rounded-xl border border-line bg-panel p-6">
        <div className="flex items-center gap-2 text-cyan">
          <MapPin className="h-5 w-5" />
          <h1 className="text-lg font-semibold text-ink">Consent-Based Location Sharing</h1>
        </div>
        {error && <p className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">{error}</p>}
        {activeSession && (
          <div className="space-y-3 text-xs">
            <p className="text-muted">
              Session: <strong className="text-ink">{activeSession.label}</strong>
            </p>
            <p className="text-muted">
              Status: <span className="font-mono text-cyan">{activeSession.status}</span> · Expires:{" "}
              {new Date(activeSession.expires_at).toLocaleString()}
            </p>
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-amber-200">
              Location sharing is strictly voluntary. Your browser will ask for explicit permission, and you can stop sharing at any time.
            </div>
            {!sharing && activeSession.status !== "STOPPED" && activeSession.status !== "EXPIRED" ? (
              <button
                onClick={startSharing}
                className="inline-flex items-center gap-1.5 rounded-lg bg-cyan px-4 py-2 text-xs font-semibold text-slate-950"
              >
                <ShieldCheck className="h-4 w-4" />
                Grant Permission & Begin Sharing
              </button>
            ) : (
              sharing && (
                <button
                  onClick={stopSharing}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-rose-500 px-4 py-2 text-xs font-semibold text-white"
                >
                  <StopCircle className="h-4 w-4" />
                  Stop Sharing Immediately
                </button>
              )
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-xl font-semibold text-ink">
          <MapPin className="h-5 w-5 text-cyan" />
          Consent-Based Live Location Sharing
        </h1>
        <p className="text-xs text-muted">
          Create temporary, expiring location-sharing invitations. Requires explicit recipient browser permission.
        </p>
      </div>

      <form onSubmit={createInvitation} className="flex flex-wrap items-end gap-3 rounded-xl border border-line bg-panel p-4">
        <div className="flex-1 min-w-[220px]">
          <label className="block text-xs text-muted">Session Label</label>
          <input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            className="mt-1 w-full rounded-lg border border-line bg-canvas px-3 py-1.5 text-xs text-ink"
          />
        </div>
        <div>
          <label className="block text-xs text-muted">Expiry (minutes)</label>
          <input
            type="number"
            min={5}
            max={60}
            value={expiresIn}
            onChange={(e) => setExpiresIn(Number(e.target.value))}
            className="mt-1 w-24 rounded-lg border border-line bg-canvas px-3 py-1.5 text-xs text-ink"
          />
        </div>
        <button type="submit" className="rounded-lg bg-cyan px-4 py-2 text-xs font-semibold text-slate-950">
          Create Invitation Link
        </button>
      </form>

      <div className="space-y-2">
        {sessions.map((s) => {
          const shareUrl = `${window.location.origin}/share-location/${s.session_token}`;
          return (
            <div key={s.session_token} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-panel p-4 text-xs">
              <div>
                <p className="font-semibold text-ink">{s.label}</p>
                <p className="text-muted">
                  Status: <span className="font-mono text-cyan">{s.status}</span> · Expires:{" "}
                  {new Date(s.expires_at).toLocaleString()}
                </p>
                {s.latitude != null && s.longitude != null && (
                  <p className="mt-1 font-mono text-emerald-400">
                    Coords: {s.latitude.toFixed(5)}, {s.longitude.toFixed(5)} (±{s.accuracy_meters?.toFixed(0) || "?"}m)
                  </p>
                )}
              </div>
              <button
                onClick={() => navigator.clipboard.writeText(shareUrl)}
                className="inline-flex items-center gap-1 rounded-lg border border-line bg-canvas px-3 py-1.5 text-xs text-ink hover:border-cyan/50"
              >
                <Copy className="h-3.5 w-3.5" />
                Copy Link
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
