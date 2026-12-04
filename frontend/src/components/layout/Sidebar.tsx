import { NavLink, useLocation } from "react-router-dom";
import {
  ChevronsLeft,
  ChevronsRight,
  ShieldCheck,
  X,
} from "lucide-react";
import { cn } from "../../lib/utils";
import { navSections } from "./navigation";
import { Tooltip } from "../ui/Tooltip";
import { GlassSidebar } from "../ui/Glass";

function Brand({ collapsed }: { collapsed: boolean }) {
  return (
    <div className={cn("flex items-center gap-3 px-4", collapsed && "justify-center px-0")}>
      <span className="relative grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-brand/40 bg-gradient-to-br from-brand/25 to-cyan/10">
        <ShieldCheck className="h-5 w-5 text-cyan" aria-hidden />
        <span className="absolute inset-0 rounded-lg ring-1 ring-inset ring-ink/5" />
      </span>
      {!collapsed && (
        <div className="min-w-0">
          <p className="text-[15px] font-bold tracking-[0.14em] text-ink">CYBERKILL</p>
          <p className="truncate text-[9px] font-semibold tracking-[0.16em] text-faint uppercase">
            Fraud Intelligence Platform
          </p>
        </div>
      )}
    </div>
  );
}

function NavList({
  collapsed,
  onNavigate,
}: {
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  const { pathname } = useLocation();
  return (
    <nav className="flex-1 space-y-5 overflow-y-auto px-2.5 py-4" aria-label="Primary navigation">
      {navSections.map((section) => (
        <div key={section.label}>
          {!collapsed && (
            <p className="mb-1.5 px-2 text-[9.5px] font-semibold tracking-[0.16em] text-faint uppercase">
              {section.label}
            </p>
          )}
          <ul className="space-y-0.5">
            {section.items.map((item) => {
              const active =
                item.to === "/" ? pathname === "/" : pathname === item.to || pathname.startsWith(`${item.to}/`);
              const Icon = item.icon;
              const link = (
                <NavLink
                  to={item.to}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group relative flex items-center gap-2.5 rounded-md py-2 text-[12.5px] font-medium transition-colors duration-150",
                    collapsed ? "justify-center px-0" : "px-2.5",
                    active
                      ? "bg-brand/10 text-ink"
                      : "text-muted hover:bg-ink/5 hover:text-ink",
                  )}
                >
                  {active && (
                    <span className="absolute top-1/2 left-0 h-4 w-0.5 -translate-y-1/2 rounded-full bg-cyan" />
                  )}
                  <Icon
                    className={cn("h-4 w-4 shrink-0", active ? "text-cyan" : "text-faint group-hover:text-muted")}
                    aria-hidden
                  />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                  {!collapsed && item.badge && (
                    <span className="tnum ml-auto rounded-full border border-crit/25 bg-crit/10 px-1.5 text-[10px] font-semibold text-crit">
                      {item.badge}
                    </span>
                  )}
                  {collapsed && item.badge && (
                    <span className="absolute top-1 right-1.5 h-1.5 w-1.5 rounded-full bg-crit" />
                  )}
                </NavLink>
              );
              return (
                <li key={item.to}>
                  {collapsed ? <Tooltip label={item.label} side="right">{link}</Tooltip> : link}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export function Sidebar({
  collapsed,
  onToggle,
  mobileOpen,
  onCloseMobile,
}: {
  collapsed: boolean;
  onToggle: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}) {
  const desktop = (
    <GlassSidebar
      className={cn(
        "fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-line transition-[width] duration-200 lg:flex",
        collapsed ? "w-[68px]" : "w-[248px]",
      )}
      aria-label="CyberKill navigation"
    >
      <div className="flex h-16 items-center border-b border-line">
        <Brand collapsed={collapsed} />
      </div>
      <NavList collapsed={collapsed} />
      <div className="border-t border-line p-2.5">
        {!collapsed ? (
          <div className="rounded-lg border border-line bg-canvas/60 p-3">
            <div className="flex items-center gap-2">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-ok opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-ok" />
              </span>
              <p className="text-[11px] font-medium text-ink">Systems operational</p>
            </div>
            <p className="mt-1 text-[10px] leading-relaxed text-faint">
              Demo environment · synthetic intelligence data
            </p>
          </div>
        ) : (
          <Tooltip label="Systems operational · demo data" side="right">
            <span className="grid h-9 w-full place-items-center rounded-lg border border-line bg-canvas/60">
              <span className="h-2 w-2 rounded-full bg-ok" />
            </span>
          </Tooltip>
        )}
        <button
          onClick={onToggle}
          className="mt-2 hidden w-full cursor-pointer items-center justify-center gap-2 rounded-md py-1.5 text-[11px] text-faint transition hover:bg-ink/5 hover:text-ink lg:flex"
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? <ChevronsRight className="h-3.5 w-3.5" /> : <ChevronsLeft className="h-3.5 w-3.5" />}
          {!collapsed && "Collapse"}
        </button>
      </div>
    </GlassSidebar>
  );

  return (
    <>
      {desktop}
      {mobileOpen && (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-[2px]" onClick={onCloseMobile} aria-hidden />
          <GlassSidebar className="relative flex h-full w-[276px] flex-col border-r border-line animate-rise" aria-label="Mobile navigation">
            <div className="flex h-16 items-center justify-between border-b border-line pr-2">
              <Brand collapsed={false} />
              <button
                onClick={onCloseMobile}
                className="cursor-pointer rounded-md p-2 text-muted hover:bg-ink/5 hover:text-ink"
                aria-label="Close navigation"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <NavList collapsed={false} onNavigate={onCloseMobile} />
            <div className="border-t border-line p-3">
              <div className="rounded-lg border border-line bg-canvas/60 p-3">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-ok" />
                  <p className="text-[11px] font-medium text-ink">Systems operational</p>
                </div>
                <p className="mt-1 text-[10px] text-faint">Demo environment · synthetic data</p>
              </div>
            </div>
          </GlassSidebar>
        </div>
      )}
    </>
  );
}
