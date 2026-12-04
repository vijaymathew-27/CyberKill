import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import * as THREE from "three";
import {
  Activity,
  ArrowLeft,
  Compass,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Radio,
  RotateCcw,
  Shield,
} from "lucide-react";
import { useEventStream } from "../../hooks/useEventStream";

const API_BASE = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api/v1";

interface WorkflowStage {
  id: number;
  code: string;
  title: string;
  description: string;
  inputData: string;
  processingAction: string;
  output: string;
  color: string;
  cameraPos: [number, number, number];
  targetPos: [number, number, number];
}

const STAGES: WorkflowStage[] = [
  {
    id: 1,
    code: "STAGE 01",
    title: "Data Ingestion",
    description: "Authorized email, SMS, caller reputation, IP addresses, network logs, and consent-based location events enter the platform.",
    inputData: "Webhooks, OAuth APIs, user submissions",
    processingAction: "Schema validation & source authentication",
    output: "Normalized ingestion event",
    color: "#22d3ee",
    cameraPos: [-5.5, 2.5, 5.5],
    targetPos: [-3.5, 0.8, 0],
  },
  {
    id: 2,
    code: "STAGE 02",
    title: "Data Processing",
    description: "The processing engine validates, normalizes, deduplicates, and enriches incoming metadata with IP geolocation.",
    inputData: "Raw event payload & headers",
    processingAction: "Deduplication, normalization, metadata extraction",
    output: "Enriched intelligence record",
    color: "#38bdf8",
    cameraPos: [-2.8, 2.8, 6.2],
    targetPos: [-1.8, -0.6, 1.2],
  },
  {
    id: 3,
    code: "STAGE 03",
    title: "Intelligence Analysis",
    description: "Specialized Email, SMS, Caller, and IP intelligence modules evaluate indicators against authorized providers.",
    inputData: "Enriched indicators (IPs, domains, URLs, phones)",
    processingAction: "SPF/DKIM/DMARC, reputation & URL checks",
    output: "Multi-provider evidence bundle",
    color: "#818cf8",
    cameraPos: [0, 3.2, 6.8],
    targetPos: [0, 0.8, -0.8],
  },
  {
    id: 4,
    code: "STAGE 04",
    title: "Threat Detection",
    description: "The Threat Detection & Risk Classification Core calculates explainable risk scores (Cyan/Green/Amber/Red).",
    inputData: "Provider evidence & heuristic signals",
    processingAction: "Explainable risk scoring & classification",
    output: "LOW / MEDIUM / HIGH / CRITICAL verdict",
    color: "#a855f7",
    cameraPos: [0, 1.8, 5.2],
    targetPos: [0, 0, 0],
  },
  {
    id: 5,
    code: "STAGE 05",
    title: "Global Intelligence Map",
    description: "Verified geolocated events stream to the 3D Earth globe using real backend coordinates—never fabricated locations.",
    inputData: "Geolocated ThreatEvents (lat/lon)",
    processingAction: "Coordinate mapping & SSE broadcast",
    output: "Interactive global map markers & arcs",
    color: "#34d399",
    cameraPos: [3.2, 2.2, 5.8],
    targetPos: [2.2, 0.6, 0.8],
  },
  {
    id: 6,
    code: "STAGE 06",
    title: "Real-Time Alert System",
    description: "High-risk classifications trigger In-App, SMTP Email, and authorized Twilio SMS notifications with duplicate prevention.",
    inputData: "Risk verdict above configured threshold",
    processingAction: "Threshold check, dedup & channel dispatch",
    output: "Delivered alert & audit log",
    color: "#f59e0b",
    cameraPos: [4.8, 2.0, 5.2],
    targetPos: [3.4, -0.8, -0.6],
  },
  {
    id: 7,
    code: "STAGE 07",
    title: "Automated Report Generation",
    description: "Processed investigation records are compiled into structured, downloadable PDF security reports.",
    inputData: "Stored investigation & incident records",
    processingAction: "ReportLab PDF compilation & evidence summary",
    output: "Downloadable PDF security report",
    color: "#f43f5e",
    cameraPos: [6.0, 2.4, 4.8],
    targetPos: [4.2, 0.5, 0.4],
  },
];

export function HowCyberKillWorksPage() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const rootWrapperRef = useRef<HTMLDivElement | null>(null);

  const [currentStageIdx, setCurrentStageIdx] = useState(3);
  const [tourActive, setTourActive] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState<0.5 | 1 | 2>(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [tab, setTab] = useState<"overview" | "live" | "architecture">("overview");
  const [liveOverview, setLiveOverview] = useState<Record<string, number>>({});
  const [connectedProviders, setConnectedProviders] = useState(0);
  const [totalProviders, setTotalProviders] = useState(9);

  const { status: sseStatus, liveEvents } = useEventStream();
  const currentStage = STAGES[currentStageIdx];

  useEffect(() => {
    fetch(`${API_BASE}/dashboard/overview`)
      .then((r) => (r.ok ? r.json() : {}))
      .then((d) => setLiveOverview(d))
      .catch(() => {});
    fetch(`${API_BASE}/integrations/status`)
      .then((r) => (r.ok ? r.json() : { connected_count: 0, total_count: 9 }))
      .then((d) => {
        setConnectedProviders(d.connected_count || 0);
        setTotalProviders(d.total_count || 9);
      })
      .catch(() => {});
  }, []);

  // Guided Tour auto-advance
  useEffect(() => {
    if (!tourActive || !playing) return;
    const intervalMs = speed === 2 ? 2500 : speed === 0.5 ? 6000 : 4000;
    const timer = setInterval(() => {
      setCurrentStageIdx((prev) => {
        if (prev >= STAGES.length - 1) {
          setTourActive(false);
          return prev;
        }
        return prev + 1;
      });
    }, intervalMs);
    return () => clearInterval(timer);
  }, [tourActive, playing, speed]);

  // Three.js 3D Command Center Scene
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight - 120;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x040814, 0.045);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 2.2, 9.5);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    // Subtle grid floor
    const grid = new THREE.GridHelper(24, 24, 0x1e3a5f, 0x0b162c);
    grid.position.y = -2.2;
    worldGroup.add(grid);

    // Lighting
    scene.add(new THREE.AmbientLight(0x94a3b8, 0.7));
    const coreLight = new THREE.PointLight(0x22d3ee, 2.5, 25);
    coreLight.position.set(0, 1.5, 2);
    scene.add(coreLight);

    // Central CyberKill Intelligence Core
    const coreGeo = new THREE.IcosahedronGeometry(0.75, 1);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.45,
      wireframe: true,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    worldGroup.add(coreMesh);

    // Stage / Module Nodes
    const nodeMeshes: { mesh: THREE.Mesh; idx: number }[] = [];
    STAGES.forEach((st, idx) => {
      const geo = idx === 4 ? new THREE.SphereGeometry(0.42, 24, 24) : new THREE.OctahedronGeometry(0.32, 0);
      const mat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(st.color),
        emissive: new THREE.Color(st.color),
        emissiveIntensity: idx === currentStageIdx ? 0.75 : 0.25,
        roughness: 0.3,
        metalness: 0.6,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(...st.targetPos);
      worldGroup.add(mesh);
      nodeMeshes.push({ mesh, idx });

      // Pathway line to core
      const lineGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(...st.targetPos),
        new THREE.Vector3(0, 0, 0),
      ]);
      const lineMat = new THREE.LineBasicMaterial({
        color: new THREE.Color(st.color),
        transparent: true,
        opacity: 0.35,
      });
      worldGroup.add(new THREE.Line(lineGeo, lineMat));
    });

    // Animated data-flow particles
    const particleCount = 60;
    const particleGeo = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 10;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 4;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 6;
    }
    particleGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const particleMat = new THREE.PointsMaterial({
      color: 0x38bdf8,
      size: 0.06,
      transparent: true,
      opacity: 0.7,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    worldGroup.add(particles);

    // Drag to rotate + click raycast
    let isDragging = false;
    let prevX = 0;
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    const onDown = (e: PointerEvent) => {
      isDragging = true;
      prevX = e.clientX;
    };
    const onMove = (e: PointerEvent) => {
      if (!isDragging) return;
      worldGroup.rotation.y += (e.clientX - prevX) * 0.005;
      prevX = e.clientX;
    };
    const onUp = (e: PointerEvent) => {
      if (Math.abs(e.clientX - prevX) < 4) {
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(nodeMeshes.map((n) => n.mesh));
        if (hits.length > 0) {
          const found = nodeMeshes.find((n) => n.mesh === hits[0].object);
          if (found) {
            setTourActive(false);
            setCurrentStageIdx(found.idx);
          }
        }
      }
      isDragging = false;
    };

    const dom = renderer.domElement;
    dom.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);

    let animId = 0;
    const animate = () => {
      animId = requestAnimationFrame(animate);
      if (playing && !reducedMotion) {
        coreMesh.rotation.y += 0.006 * speed;
        coreMesh.rotation.x += 0.002 * speed;
        if (!isDragging && !tourActive) {
          worldGroup.rotation.y += 0.0012 * speed;
        }
      }
      // Smooth camera transition toward active stage
      const targetCam = new THREE.Vector3(...STAGES[currentStageIdx].cameraPos);
      camera.position.lerp(targetCam, 0.04);
      camera.lookAt(0, 0, 0);

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      dom.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      renderer.dispose();
    };
  }, [currentStageIdx, playing, speed, tourActive]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement && rootWrapperRef.current) {
      rootWrapperRef.current.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else if (document.fullscreenElement) {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  return (
    <div ref={rootWrapperRef} className="fixed inset-0 z-50 flex flex-col bg-[#040814] text-ink">
      {/* Top Navigation */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-[#060c1a]/90 px-5 py-3 backdrop-blur">
        <div className="flex items-center gap-3">
          <Shield className="h-5 w-5 text-cyan" />
          <span className="text-sm font-bold tracking-wider text-ink">CYBERKILL</span>
          <span className="hidden rounded bg-cyan/15 px-2 py-0.5 text-[10px] font-semibold text-cyan sm:inline">
            HOW CYBERKILL WORKS
          </span>
        </div>

        <nav className="flex items-center gap-2 text-xs">
          <button
            onClick={() => setTab("overview")}
            className={`rounded-lg px-3 py-1.5 ${tab === "overview" ? "bg-cyan text-slate-950 font-semibold" : "text-muted hover:text-ink"}`}
          >
            System Overview
          </button>
          <button
            onClick={() => setTab("live")}
            className={`rounded-lg px-3 py-1.5 ${tab === "live" ? "bg-cyan text-slate-950 font-semibold" : "text-muted hover:text-ink"}`}
          >
            Live Intelligence ({liveEvents.length})
          </button>
          <button
            onClick={() => setTab("architecture")}
            className={`rounded-lg px-3 py-1.5 ${tab === "architecture" ? "bg-cyan text-slate-950 font-semibold" : "text-muted hover:text-ink"}`}
          >
            Architecture
          </button>
        </nav>

        <Link
          to="/"
          className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-panel px-3 py-1.5 text-xs text-ink hover:border-cyan/50"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Exit
        </Link>
      </header>

      {/* Main 3D Viewport + Side Information Panel */}
      <div className="relative flex-1 overflow-hidden">
        <div ref={containerRef} className="h-full w-full cursor-grab active:cursor-grabbing" />

        {/* Stage Progress Indicator */}
        <div className="absolute top-4 left-4 flex flex-wrap gap-1.5">
          {STAGES.map((st, idx) => (
            <button
              key={st.id}
              onClick={() => {
                setTourActive(false);
                setCurrentStageIdx(idx);
              }}
              className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold transition ${
                idx === currentStageIdx
                  ? "border-cyan bg-cyan/20 text-cyan"
                  : "border-line bg-[#060c1a]/80 text-muted hover:text-ink"
              }`}
            >
              {st.code}
            </button>
          ))}
        </div>

        {/* Side Information Panel */}
        <aside className="absolute top-4 right-4 bottom-4 w-80 max-w-[90vw] overflow-y-auto rounded-xl border border-line bg-[#060c1a]/85 p-4 backdrop-blur-md">
          {tab === "overview" && (
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="rounded bg-cyan/15 px-2 py-0.5 text-[10px] font-semibold text-cyan">
                  {currentStage.code}
                </span>
                <span className="inline-flex items-center gap-1 text-[10px] text-emerald-400">
                  <Radio className="h-3 w-3" /> {sseStatus}
                </span>
              </div>
              <h2 className="text-base font-semibold text-ink">{currentStage.title}</h2>
              <p className="text-muted">{currentStage.description}</p>

              <div className="space-y-2 rounded-lg border border-line bg-canvas/70 p-3">
                <div><span className="text-faint">Input Data:</span> <p className="text-ink">{currentStage.inputData}</p></div>
                <div><span className="text-faint">Processing Action:</span> <p className="text-ink">{currentStage.processingAction}</p></div>
                <div><span className="text-faint">Output:</span> <p className="text-cyan">{currentStage.output}</p></div>
              </div>

              <div className="rounded-lg border border-line bg-canvas/70 p-3">
                <p className="font-semibold text-ink">System Status (Live DB)</p>
                <div className="mt-1.5 grid grid-cols-2 gap-1.5 text-muted">
                  <div>Providers: <span className="font-mono text-ink">{connectedProviders}/{totalProviders}</span></div>
                  <div>Incidents: <span className="font-mono text-ink">{liveOverview.total_incidents ?? 0}</span></div>
                  <div>Phishing: <span className="font-mono text-ink">{liveOverview.phishing_emails_detected ?? 0}</span></div>
                  <div>IPs: <span className="font-mono text-ink">{liveOverview.suspicious_ip_indicators ?? 0}</span></div>
                </div>
              </div>
            </div>
          )}

          {tab === "live" && (
            <div className="space-y-2 text-xs">
              <h2 className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                <Activity className="h-4 w-4 text-cyan" /> Live Event Stream
              </h2>
              {liveEvents.length === 0 ? (
                <p className="py-8 text-center text-muted">Idle — waiting for live events on SSE stream.</p>
              ) : (
                liveEvents.slice(0, 12).map((ev, i) => (
                  <div key={i} className="rounded-lg border border-line bg-canvas p-2">
                    <div className="flex justify-between font-semibold text-ink">
                      <span>{ev.event_type}</span>
                      <span className="text-amber-400">{ev.severity}</span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-muted">{ev.summary}</p>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === "architecture" && (
            <div className="space-y-2 text-xs">
              <h2 className="text-sm font-semibold text-ink">10 Core Modules</h2>
              {[
                "1. Global Data Sources",
                "2. Email Intelligence",
                "3. SMS Intelligence",
                "4. Caller Intelligence",
                "5. IP Intelligence",
                "6. Threat Detection Engine",
                "7. Risk Classification Engine",
                "8. Global Intelligence Map",
                "9. Real-Time Notification Engine",
                "10. Automated PDF Report Generator",
              ].map((m) => (
                <div key={m} className="rounded border border-line bg-canvas/70 px-2.5 py-1.5 text-muted">
                  {m}
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>

      {/* Bottom Control Bar */}
      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-[#060c1a]/90 px-5 py-2.5 text-xs backdrop-blur">
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              setCurrentStageIdx(0);
              setPlaying(true);
              setTourActive(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-cyan px-3.5 py-1.5 font-semibold text-slate-950 hover:bg-cyan/90"
          >
            <Compass className="h-3.5 w-3.5" />
            START SYSTEM TOUR
          </button>
          <button
            onClick={() => setPlaying((p) => !p)}
            className="inline-flex items-center gap-1 rounded-lg border border-line bg-panel px-3 py-1.5 text-ink hover:border-cyan/50"
          >
            {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {playing ? "Pause" : "Play"}
          </button>
          <button
            onClick={() => {
              setTourActive(false);
              setCurrentStageIdx(3);
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-line bg-panel px-3 py-1.5 text-ink hover:border-cyan/50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-muted">Speed:</span>
          {([0.5, 1, 2] as const).map((s) => (
            <button
              key={s}
              onClick={() => setSpeed(s)}
              className={`rounded px-2 py-1 ${speed === s ? "bg-cyan text-slate-950 font-semibold" : "bg-panel text-muted"}`}
            >
              {s === 0.5 ? "Slow" : s === 1 ? "Normal" : "Fast"}
            </button>
          ))}
          <button
            onClick={toggleFullscreen}
            className="ml-2 inline-flex items-center gap-1 rounded-lg border border-line bg-panel px-3 py-1.5 text-ink hover:border-cyan/50"
          >
            {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            Fullscreen
          </button>
        </div>
      </footer>
    </div>
  );
}
