import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Activity,
  Bell,
  Building2,
  ChevronDown,
  ChevronRight,
  Clock3,
  Command,
  FileSearch,
  LogOut,
  Menu,
  Search,
  Settings,
  ShieldCheck,
  User,
} from "lucide-react";
import { cn, formatTime } from "../../lib/utils";
import { routeMeta, flatNav } from "./navigation";
import { Button } from "../ui/Button";
import { Modal } from "../ui/Overlay";
import { GlassNavigation } from "../ui/Glass";
import { useToast } from "../ui/Toast";
import { api } from "../../services/intelligenceApi";
import { incidents, notifications, organisations } from "../../data/demo";

function useOutsideClick(onOutside: () => void) {
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onOutside();
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [onOutside]);
  return ref;
}

function useClock() {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}

function GlobalSearch({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  const q = query.trim().toLowerCase();
  const pageResults = useMemo(
    () => flatNav.filter((n) => !q || n.label.toLowerCase().includes(q)),
    [q],
  );
  const incidentResults = useMemo(
    () =>
      incidents
        .filter(
          (i) =>
            !q ||
            i.id.toLowerCase().includes(q) ||
            i.title.toLowerCase().includes(q) ||
            (i.phone ?? "").includes(q) ||
            (i.email ?? "").toLowerCase().includes(q) ||
            (i.domain ?? "").toLowerCase().includes(q),
        )
        .slice(0, 4),
    [q],
  );
  const orgResults = useMemo(
    () => organisations.filter((o) => q && (o.name.toLowerCase().includes(q) || o.id.includes(q))).slice(0, 3),
    [q],
  );

  const go = (path: string) => {
    navigate(path);
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title="Global Search" description="Jump to a module, incident or organisation">
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-faint" />
        <input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search incidents, phone numbers, domains, organisations…"
          className="h-10 w-full rounded-lg border border-line bg-canvas pl-9 pr-3 text-sm text-ink placeholder:text-faint focus:border-brand/60 focus:ring-2 focus:ring-brand/20 focus:outline-none"
          aria-label="Search CyberKill"
        />
      </div>

      <div className="mt-4 max-h-[50vh] space-y-5 overflow-y-auto pr-1">
        {incidentResults.length > 0 && (
          <div>
            <p className="mb-1.5 text-[10px] font-semibold tracking-[0.14em] text-faint uppercase">Incidents</p>
            <ul className="space-y-1">
              {incidentResults.map((inc) => (
                <li key={inc.id}>
                  <button
                    onClick={() => go(`/investigations?incident=${inc.id}`)}
                    className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2 text-left transition hover:bg-ink/5"
                  >
                    <FileSearch className="h-4 w-4 shrink-0 text-cyan" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-medium text-ink">{inc.title}</span>
                      <span className="block text-[10px] text-faint">{inc.id} · {inc.category} · {inc.riskLevel}</span>
                    </span>
                    <ChevronRight className="h-3.5 w-3.5 text-faint" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {orgResults.length > 0 && (
          <div>
            <p className="mb-1.5 text-[10px] font-semibold tracking-[0.14em] text-faint uppercase">Organisations</p>
            <ul className="space-y-1">
              {orgResults.map((org) => (
                <li key={org.id}>
                  <button
                    onClick={() => go(`/organisations?org=${org.id}`)}
                    className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2 text-left transition hover:bg-ink/5"
                  >
                    <Building2 className="h-4 w-4 shrink-0 text-brand-soft" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-medium text-ink">{org.name}</span>
                      <span className="block text-[10px] text-faint">{org.sector}</span>
                    </span>
                    <ChevronRight className="h-3.5 w-3.5 text-faint" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div>
          <p className="mb-1.5 text-[10px] font-semibold tracking-[0.14em] text-faint uppercase">Modules</p>
          <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2">
            {pageResults.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.to}>
                  <button
                    onClick={() => go(item.to)}
                    className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition hover:bg-ink/5"
                  >
                    <Icon className="h-3.5 w-3.5 text-muted" />
                    <span className="text-xs text-ink">{item.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {!(incidentResults.length || orgResults.length || pageResults.length) && (
          <p className="py-6 text-center text-xs text-muted">No results for “{query}”.</p>
        )}
      </div>

      <div className="mt-3 flex items-center gap-3 border-t border-line pt-3 text-[10px] text-faint">
        <span className="flex items-center gap-1"><kbd className="rounded border border-line bg-canvas px-1 py-0.5">↵</kbd> to open</span>
        <span className="flex items-center gap-1"><kbd className="rounded border border-line bg-canvas px-1 py-0.5">esc</kbd> to close</span>
      </div>
    </Modal>
  );
}

export function Topbar({ onOpenMobileNav }: { onOpenMobileNav: () => void }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const now = useClock();
  const meta = routeMeta[pathname] ?? { title: "CyberKill", section: "Platform" };

  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [live, setLive] = useState<"checking" | "live" | "demo">("checking");
  const [unread, setUnread] = useState(notifications.filter((n) => n.unread).length);

  const notifRef = useOutsideClick(() => setNotifOpen(false));
  const profileRef = useOutsideClick(() => setProfileOpen(false));

  useEffect(() => {
    let cancelled = false;
    api
      .health()
      .then(() => !cancelled && setLive("live"))
      .catch(() => !cancelled && setLive("demo"));
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
      if (e.key === "/" && !(e.target instanceof HTMLInputElement) && !(e.target instanceof HTMLTextAreaElement)) {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  return (
    <>
      <GlassNavigation className="sticky top-0 z-30 border-b border-line">
        <div className="flex h-16 items-center gap-2 px-3 sm:gap-3 sm:px-5">
          <button
            onClick={onOpenMobileNav}
            className="cursor-pointer rounded-md p-2 text-muted transition hover:bg-ink/5 hover:text-ink lg:hidden"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="hidden min-w-0 items-center gap-1.5 text-xs md:flex">
            <span className="text-faint">{meta.section}</span>
            <ChevronRight className="h-3 w-3 text-faint/60" />
            <span className="truncate font-medium text-ink">{meta.title}</span>
          </div>

          <button
            onClick={() => setSearchOpen(true)}
            className="ml-auto flex h-9 w-9 items-center justify-center gap-2 rounded-lg border border-line bg-panel text-muted transition hover:border-line-strong hover:text-ink sm:w-64 sm:justify-start sm:px-3 lg:w-80"
            aria-label="Open global search"
          >
            <Search className="h-4 w-4" />
            <span className="hidden truncate text-xs sm:inline">Search incidents, entities…</span>
            <span className="ml-auto hidden items-center gap-0.5 rounded border border-line bg-canvas px-1.5 py-0.5 text-[10px] text-faint sm:flex">
              <Command className="h-2.5 w-2.5" />K
            </span>
          </button>

          <div className="hidden items-center gap-1.5 rounded-lg border border-line bg-panel px-2.5 py-1.5 text-[11px] text-muted xl:flex">
            <Clock3 className="h-3.5 w-3.5 text-faint" />
            <span className="tnum">{formatTime(now)}</span>
            <span className="text-faint">IST</span>
          </div>

          <div
            className={cn(
              "hidden items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium md:flex",
              live === "live"
                ? "border-ok/25 bg-ok/10 text-ok"
                : live === "demo"
                  ? "border-warn/25 bg-warn/10 text-warn"
                  : "border-line bg-panel text-muted",
            )}
            title={live === "live" ? "FastAPI backend reachable" : live === "demo" ? "Backend offline — demo data" : "Checking backend"}
          >
            <Activity className="h-3.5 w-3.5" />
            {live === "live" ? "Live API" : live === "demo" ? "Demo mode" : "Checking"}
          </div>

          <div className="relative" ref={notifRef}>
            <button
              onClick={() => {
                setNotifOpen((v) => !v);
                setProfileOpen(false);
              }}
              className="relative grid h-9 w-9 cursor-pointer place-items-center rounded-lg border border-line bg-panel text-muted transition hover:border-line-strong hover:text-ink"
              aria-label={`Notifications (${unread} unread)`}
              aria-expanded={notifOpen}
            >
              <Bell className="h-4 w-4" />
              {unread > 0 && (
                <span className="absolute -top-1 -right-1 grid h-4 min-w-4 place-items-center rounded-full bg-crit px-1 text-[9px] font-bold text-on-brand">
                  {unread}
                </span>
              )}
            </button>
            {notifOpen && (
              <div className="glass-dropdown absolute right-0 z-50 mt-2 w-[320px] max-w-[calc(100vw-24px)] overflow-hidden rounded-xl animate-rise">
                <div className="flex items-center justify-between border-b border-line px-4 py-3">
                  <p className="text-xs font-semibold text-ink">Notification centre</p>
                  <button
                    onClick={() => {
                      setUnread(0);
                      toast.success("All notifications marked as read");
                    }}
                    className="cursor-pointer text-[10px] text-cyan hover:underline"
                  >
                    Mark all read
                  </button>
                </div>
                <ul className="max-h-80 overflow-y-auto">
                  {notifications.map((n) => (
                    <li key={n.id} className="border-b border-line/60 last:border-0">
                      <button
                        onClick={() => {
                          setNotifOpen(false);
                          navigate(n.id === "n1" ? "/investigations?incident=INC-2026-0412" : n.id === "n2" ? "/graph" : "/alerts");
                        }}
                        className="flex w-full cursor-pointer gap-2.5 px-4 py-3 text-left transition hover:bg-ink/5"
                      >
                        <span
                          className={cn(
                            "mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full",
                            n.tone === "crit" && "bg-crit",
                            n.tone === "warn" && "bg-warn",
                            n.tone === "brand" && "bg-brand",
                            n.tone === "ok" && "bg-ok",
                          )}
                        />
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center justify-between gap-2">
                            <span className={cn("truncate text-[11px] font-medium", n.unread ? "text-ink" : "text-muted")}>
                              {n.title}
                            </span>
                            <span className="tnum shrink-0 text-[9px] text-faint">{n.time}</span>
                          </span>
                          <span className="mt-0.5 block text-[10px] leading-relaxed text-faint">{n.detail}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
                <div className="border-t border-line p-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full"
                    onClick={() => {
                      setNotifOpen(false);
                      navigate("/alerts");
                    }}
                  >
                    View all incidents
                  </Button>
                </div>
              </div>
            )}
          </div>

          <div className="relative" ref={profileRef}>
            <button
              onClick={() => {
                setProfileOpen((v) => !v);
                setNotifOpen(false);
              }}
              className="flex cursor-pointer items-center gap-2 rounded-lg border border-line bg-panel py-1 pr-2 pl-1 transition hover:border-line-strong"
              aria-label="User profile menu"
              aria-expanded={profileOpen}
            >
              <span className="grid h-7 w-7 place-items-center rounded-md bg-gradient-to-br from-brand to-cyan text-[10px] font-bold text-on-brand">
                AR
              </span>
              <span className="hidden text-left sm:block">
                <span className="block text-[11px] font-medium text-ink">A. Raman</span>
                <span className="block text-[9px] text-faint">Senior Analyst</span>
              </span>
              <ChevronDown className="h-3 w-3 text-faint" />
            </button>
            {profileOpen && (
              <div className="glass-dropdown absolute right-0 z-50 mt-2 w-56 overflow-hidden rounded-xl animate-rise">
                <div className="border-b border-line px-4 py-3">
                  <p className="text-xs font-semibold text-ink">A. Raman</p>
                  <p className="text-[10px] text-faint">araman@cyberkill.demo</p>
                  <p className="mt-1.5 inline-flex items-center gap-1 rounded-full border border-ok/25 bg-ok/10 px-1.5 py-0.5 text-[9px] text-ok">
                    <ShieldCheck className="h-2.5 w-2.5" /> Analyst access
                  </p>
                </div>
                <div className="p-1.5">
                  <button
                    onClick={() => {
                      setProfileOpen(false);
                      navigate("/settings");
                    }}
                    className="flex w-full cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-[11px] text-muted transition hover:bg-ink/5 hover:text-ink"
                  >
                    <User className="h-3.5 w-3.5" /> Profile & preferences
                  </button>
                  <button
                    onClick={() => {
                      setProfileOpen(false);
                      navigate("/settings");
                    }}
                    className="flex w-full cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-[11px] text-muted transition hover:bg-ink/5 hover:text-ink"
                  >
                    <Settings className="h-3.5 w-3.5" /> Platform settings
                  </button>
                  <button
                    onClick={() => {
                      setProfileOpen(false);
                      toast.info("Sign-out disabled in demo mode");
                    }}
                    className="flex w-full cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-[11px] text-crit transition hover:bg-crit/10"
                  >
                    <LogOut className="h-3.5 w-3.5" /> Sign out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </GlassNavigation>

      <GlobalSearch open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
