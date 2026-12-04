import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import * as THREE from "three";
import {
  Activity,
  FileText,
  Globe,
  Link2,
  Mail,
  Shield,
  ShieldAlert,
} from "lucide-react";

const FEATURES = [
  { icon: Globe, title: "Global IP Intelligence", desc: "Approximate geolocation, ASN, ISP, and network infrastructure enrichment." },
  { icon: ShieldAlert, title: "Threat Detection", desc: "Explainable risk scoring across IP, domain, URL, email, SMS, and caller signals." },
  { icon: Link2, title: "URL & Domain Analysis", desc: "Multi-engine reputation checks and phishing indicator extraction." },
  { icon: Mail, title: "Email Security Intelligence", desc: "Header inspection, SPF/DKIM/DMARC verification, and domain reputation." },
  { icon: Activity, title: "Security Event Monitoring", desc: "Real-time SSE event ingestion, deduplication, and alert thresholds." },
  { icon: FileText, title: "Automated Security Reports", desc: "Database-backed PDF investigation reports ready for executive review." },
];

export function LandingPage() {
  const bgRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = bgRef.current;
    if (!container) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, container.clientWidth / (container.clientHeight || 600), 0.1, 100);
    camera.position.set(0, 0, 5.2);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(container.clientWidth, container.clientHeight || 600);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const globe = new THREE.Mesh(
      new THREE.SphereGeometry(1.9, 32, 24),
      new THREE.MeshBasicMaterial({ color: 0x0ea5e9, wireframe: true, transparent: true, opacity: 0.18 })
    );
    scene.add(globe);

    let animId = 0;
    const animate = () => {
      animId = requestAnimationFrame(animate);
      if (!reducedMotion) {
        globe.rotation.y += 0.0018;
      }
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      renderer.dispose();
    };
  }, []);

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#040814] text-ink">
      <div ref={bgRef} className="pointer-events-none fixed inset-0 z-0 opacity-70" />

      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2.5">
          <Shield className="h-6 w-6 text-cyan" />
          <span className="text-base font-bold tracking-widest text-ink">CYBERKILL</span>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/login" className="rounded-lg border border-line bg-panel/80 px-4 py-2 text-xs font-medium text-ink hover:border-cyan/50">
            Sign In
          </Link>
          <Link to="/register" className="rounded-lg bg-cyan px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan/90">
            Create Account
          </Link>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-6xl px-6 pt-12 pb-20">
        <section className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2">
          <div className="space-y-6">
            <span className="inline-block rounded-full border border-cyan/30 bg-cyan/10 px-3 py-1 text-[11px] font-semibold tracking-wider text-cyan">
              GLOBAL CYBER INTELLIGENCE PLATFORM
            </span>
            <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-5xl">
              INTELLIGENCE. SECURITY. CONTROL.
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-muted sm:text-base">
              An advanced cybersecurity intelligence platform designed to monitor digital threats,
              analyze suspicious activity and deliver actionable security insights.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/login"
                className="rounded-xl bg-cyan px-6 py-3 text-xs font-semibold tracking-wide text-slate-950 hover:bg-cyan/90"
              >
                ACCESS CYBERKILL
              </Link>
              <Link
                to="/how-it-works"
                className="rounded-xl border border-line bg-panel/70 px-6 py-3 text-xs font-semibold tracking-wide text-ink backdrop-blur hover:border-cyan/50"
              >
                EXPLORE PLATFORM
              </Link>
            </div>
          </div>

          <div className="rounded-2xl border border-line bg-[#070f22]/75 p-6 backdrop-blur-md">
            <p className="text-xs font-semibold uppercase tracking-wider text-cyan">Platform Capabilities</p>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {FEATURES.map((f) => {
                const Icon = f.icon;
                return (
                  <div key={f.title} className="rounded-xl border border-line bg-canvas/70 p-3.5">
                    <Icon className="h-4 w-4 text-cyan" />
                    <h2 className="mt-2 text-xs font-semibold text-ink">{f.title}</h2>
                    <p className="mt-1 text-[11px] text-muted">{f.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-line bg-[#040814]/90 px-6 py-6 text-xs text-muted">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
          <span className="font-semibold text-ink">CYBERKILL · Detect. Connect. Prevent.</span>
          <div className="flex flex-wrap gap-5">
            <Link to="/how-it-works" className="hover:text-ink">About</Link>
            <Link to="/integrations" className="hover:text-ink">Platform Features</Link>
            <span>Privacy Policy</span>
            <span>Terms of Service</span>
            <span>Contact</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
