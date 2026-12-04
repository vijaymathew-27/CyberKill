import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { cn } from "../../lib/utils";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";

export function AppShell({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem("ck.sidebar.collapsed") === "1";
    } catch {
      return false;
    }
  });
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const mainRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    mainRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [location.pathname]);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("ck.sidebar.collapsed", next ? "1" : "0");
      } catch {
        /* storage may be unavailable */
      }
      return next;
    });
  };

  return (
    <div className="relative min-h-dvh bg-canvas">
      <div className="pointer-events-none fixed inset-0 z-0 grid-backdrop-fine opacity-[0.16]" aria-hidden />
      <div
        className="pointer-events-none fixed inset-x-0 top-0 z-0 h-[460px]"
        style={{
          background:
            "radial-gradient(60% 100% at 55% 0%, rgb(var(--accent-rgb) / var(--ambient-alpha)), transparent 72%), radial-gradient(42% 80% at 88% 8%, rgb(var(--accent2-rgb) / calc(var(--ambient-alpha) * 0.7)), transparent 70%)",
        }}
        aria-hidden
      />
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[200] focus:rounded-md focus:bg-brand focus:px-3 focus:py-2 focus:text-xs focus:text-on-brand"
      >
        Skip to main content
      </a>
      <Sidebar
        collapsed={collapsed}
        onToggle={toggleCollapsed}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />
      <div
        className={cn(
          "relative z-10 flex min-h-dvh flex-col transition-[padding] duration-200",
          collapsed ? "lg:pl-[68px]" : "lg:pl-[248px]",
        )}
      >
        <Topbar onOpenMobileNav={() => setMobileOpen(true)} />
        <main
          id="main-content"
          ref={mainRef}
          tabIndex={-1}
          className="mx-auto w-full max-w-[1600px] flex-1 px-3 py-5 outline-none sm:px-5 sm:py-6"
        >
          <div key={location.pathname} className="animate-fade-in">
            {children}
          </div>
        </main>
        <footer className="border-t border-line/60 px-5 py-4">
          <div className="mx-auto flex max-w-[1600px] flex-col items-start justify-between gap-2 text-[10px] text-faint sm:flex-row sm:items-center">
            <span>CyberKill · Multi-Layer Digital Fraud Intelligence Platform</span>
            <span>
              Demo build · synthetic data only · not connected to real customer records
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
}
