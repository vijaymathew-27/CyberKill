import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { Cpu, Layers, Play, Pause } from "lucide-react";

const API_BASE = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api/v1";

interface StageInfo {
  id: number;
  stage: string;
  title: string;
  description: string;
  color: string;
  position: [number, number, number];
}

const STAGES: StageInfo[] = [
  { id: 1, stage: "STAGE 1", title: "Data Ingestion", description: "Authorized email, SMS, caller reputation, and network events enter via APIs and webhooks.", color: "#22d3ee", position: [-3.2, 1.2, 0] },
  { id: 2, stage: "STAGE 2", title: "Data Processing", description: "Validates, normalizes, deduplicates, and enriches incoming metadata with IP geolocation.", color: "#38bdf8", position: [-2.0, -1.2, 1.4] },
  { id: 3, stage: "STAGE 3", title: "Threat Analysis", description: "Evaluates indicators against VirusTotal, AbuseIPDB, Safe Browsing, and SPF/DKIM/DMARC.", color: "#818cf8", position: [-0.8, 1.4, -1.2] },
  { id: 4, stage: "STAGE 4", title: "Risk Classification", description: "Calculates explainable risk scores (LOW, MEDIUM, HIGH, CRITICAL) and confidence levels.", color: "#a855f7", position: [0, 0, 0] },
  { id: 5, stage: "STAGE 5", title: "Global Visualization", description: "Verified geolocated events stream via SSE onto the 3D Global Intelligence Map.", color: "#34d399", position: [1.5, 1.3, 1.1] },
  { id: 6, stage: "STAGE 6", title: "Alert Generation", description: "Triggers real-time In-App, Email, and Twilio SMS alerts with duplicate prevention.", color: "#f59e0b", position: [2.4, -1.1, -0.8] },
  { id: 7, stage: "STAGE 7", title: "Report Generation", description: "Converts investigation records into structured, downloadable PDF security reports.", color: "#f43f5e", position: [3.4, 0.8, 0.2] },
];

export function SystemVisualization3DPage() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [activeStage, setActiveStage] = useState<StageInfo>(STAGES[3]);
  const [autoRotate, setAutoRotate] = useState(true);
  const [liveStats, setLiveStats] = useState<Record<string, number>>({});

  useEffect(() => {
    fetch(`${API_BASE}/dashboard/overview`)
      .then((r) => (r.ok ? r.json() : {}))
      .then((d) => setLiveStats(d))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 480;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 1.5, 7.5);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const root = new THREE.Group();
    scene.add(root);

    scene.add(new THREE.AmbientLight(0x94a3b8, 0.8));
    const pointLight = new THREE.PointLight(0x22d3ee, 2, 20);
    pointLight.position.set(0, 2, 3);
    scene.add(pointLight);

    const nodeMeshes: { mesh: THREE.Mesh; stage: StageInfo }[] = [];
    STAGES.forEach((st) => {
      const geo = st.id === 4 ? new THREE.OctahedronGeometry(0.45, 1) : new THREE.SphereGeometry(0.28, 24, 24);
      const mat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(st.color),
        emissive: new THREE.Color(st.color),
        emissiveIntensity: 0.35,
        roughness: 0.3,
        metalness: 0.6,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(...st.position);
      root.add(mesh);
      nodeMeshes.push({ mesh, stage: st });
    });

    // Connection lines
    for (let i = 0; i < STAGES.length - 1; i++) {
      const p1 = new THREE.Vector3(...STAGES[i].position);
      const p2 = new THREE.Vector3(...STAGES[i + 1].position);
      const lineGeo = new THREE.BufferGeometry().setFromPoints([p1, p2]);
      const lineMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.5 });
      root.add(new THREE.Line(lineGeo, lineMat));
    }

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const onClick = (e: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(nodeMeshes.map((n) => n.mesh));
      if (hits.length > 0) {
        const found = nodeMeshes.find((n) => n.mesh === hits[0].object);
        if (found) setActiveStage(found.stage);
      }
    };
    renderer.domElement.addEventListener("click", onClick);

    let animId = 0;
    const animate = () => {
      animId = requestAnimationFrame(animate);
      if (autoRotate && !reducedMotion) {
        root.rotation.y += 0.0025;
      }
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      renderer.domElement.removeEventListener("click", onClick);
      renderer.dispose();
    };
  }, [autoRotate]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-semibold text-ink">
            <Cpu className="h-5 w-5 text-cyan" />
            3D CyberKill Architecture & Data Flow
          </h1>
          <p className="text-xs text-muted">
            Interactive 7-stage intelligence pipeline connected to live backend telemetry
          </p>
        </div>
        <button
          onClick={() => setAutoRotate((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-panel px-3 py-1.5 text-xs text-ink hover:border-cyan/50"
        >
          {autoRotate ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          {autoRotate ? "Pause Orbit" : "Resume Orbit"}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="relative min-h-[480px] overflow-hidden rounded-xl border border-line bg-[#060b16] lg:col-span-2">
          <div ref={mountRef} className="h-[480px] w-full cursor-pointer" />
        </div>

        <div className="space-y-4 rounded-xl border border-line bg-panel p-4">
          <div>
            <span className="rounded bg-cyan/15 px-2 py-0.5 text-[10px] font-semibold text-cyan">
              {activeStage.stage}
            </span>
            <h2 className="mt-1 text-base font-semibold text-ink">{activeStage.title}</h2>
            <p className="mt-1 text-xs text-muted">{activeStage.description}</p>
          </div>

          <div className="space-y-1.5">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-ink">
              <Layers className="h-3.5 w-3.5 text-cyan" />
              Pipeline Stages
            </p>
            {STAGES.map((st) => (
              <button
                key={st.id}
                onClick={() => setActiveStage(st)}
                className={`flex w-full items-center justify-between rounded-lg border px-2.5 py-1.5 text-left text-xs transition ${
                  activeStage.id === st.id
                    ? "border-cyan/60 bg-cyan/10 text-ink"
                    : "border-line bg-canvas text-muted hover:text-ink"
                }`}
              >
                <span>{st.stage}: {st.title}</span>
              </button>
            ))}
          </div>

          <div className="rounded-lg border border-line bg-canvas p-3 text-xs">
            <p className="font-semibold text-ink">Live Backend Telemetry</p>
            <div className="mt-2 grid grid-cols-2 gap-2 text-muted">
              <div>Incidents: <span className="font-mono text-ink">{liveStats.total_incidents ?? 0}</span></div>
              <div>Phishing Emails: <span className="font-mono text-ink">{liveStats.phishing_emails_detected ?? 0}</span></div>
              <div>Suspicious IPs: <span className="font-mono text-ink">{liveStats.suspicious_ip_indicators ?? 0}</span></div>
              <div>Caller Alerts: <span className="font-mono text-ink">{liveStats.caller_reputation_alerts ?? 0}</span></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
