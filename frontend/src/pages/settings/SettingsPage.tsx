import { useState } from "react";
import {
  BellRing,
  Check,
  KeyRound,
  LayoutGrid,
  Loader2,
  Save,
  ServerCog,
  ShieldCheck,
  SlidersHorizontal,
  UserRound,
} from "lucide-react";
import { PageHeader, SectionCard } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";
import { Badge } from "../../components/ui/Badge";
import { Field, Input, Select } from "../../components/ui/Field";
import { DemoNotice } from "../../components/ui/DemoNotice";
import { ProgressBar } from "../../components/ui/Feedback";
import { useToast } from "../../components/ui/Toast";
import { ThemeStudio } from "../../components/settings/ThemeStudio";
import { api } from "../../services/intelligenceApi";
import { users } from "../../data/demo";
import { cn } from "../../lib/utils";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "/api/v1";

function Toggle({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  description: string;
}) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 rounded-lg border border-line bg-canvas/40 px-3 py-2.5">
      <span>
        <span className="block text-xs font-medium text-ink">{label}</span>
        <span className="mt-0.5 block text-[10.5px] leading-relaxed text-muted">{description}</span>
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative mt-0.5 h-5 w-9 shrink-0 cursor-pointer rounded-full border transition-colors",
          checked ? "border-cyan/40 bg-cyan/30" : "border-line bg-raised",
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 h-3.5 w-3.5 rounded-full transition-transform",
            checked ? "translate-x-4.5 bg-cyan" : "translate-x-0.5 bg-faint",
          )}
        />
      </button>
    </label>
  );
}

export function SettingsPage() {
  const toast = useToast();
  const [name, setName] = useState(users[0].name);
  const [email, setEmail] = useState("a.raman@cyberkill.demo");
  const [role, setRole] = useState(users[0].role);
  const [saving, setSaving] = useState(false);

  const [prefs, setPrefs] = useState({
    criticalAlerts: true,
    emailDigest: true,
    weeklyReport: false,
    escalationSounds: true,
  });
  const [threshold, setThreshold] = useState("balanced");
  const [autoBlock, setAutoBlock] = useState(false);
  const [density, setDensity] = useState("comfortable");

  const [checking, setChecking] = useState(false);
  const [health, setHealth] = useState<"unknown" | "live" | "offline">("unknown");

  const saveProfile = () => {
    if (!name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast.error("Check profile details", "A name and valid email address are required.");
      return;
    }
    setSaving(true);
    window.setTimeout(() => {
      setSaving(false);
      toast.success("Preferences saved", "Local session settings updated (demo).");
    }, 420);
  };

  const checkApi = async () => {
    setChecking(true);
    setHealth("unknown");
    try {
      await api.health();
      setHealth("live");
      toast.success("API reachable", "Health endpoint responded successfully.");
    } catch {
      setHealth("offline");
      toast.warning("API unreachable", "The frontend will fall back to demo data.");
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="System · Configuration"
        title="Settings"
        subtitle="Profile, appearance and theme studio, notification routing, detection thresholds and platform connection details."
        meta={<DemoNotice compact />}
        actions={
          <Button variant="primary" onClick={saveProfile} loading={saving}>
            <Save className="h-3.5 w-3.5" /> Save changes
          </Button>
        }
      />

      <ThemeStudio />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <SectionCard title="Analyst profile" subtitle="Identity shown on investigations and audit records" icon={<UserRound className="h-3.5 w-3.5" />}>
          <div className="space-y-3">
            <Field label="Full name" htmlFor="settings-name" required>
              <Input id="settings-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
            </Field>
            <Field label="Email address" htmlFor="settings-email" required hint="Used for alert digests and escalation notices">
              <Input id="settings-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
            </Field>
            <Field label="Role" htmlFor="settings-role">
              <Select id="settings-role" value={role} onChange={(e) => setRole(e.target.value)}>
                {users.map((u) => (
                  <option key={u.role} value={u.role}>{u.role}</option>
                ))}
              </Select>
            </Field>
            <div className="flex items-center gap-2 rounded-lg border border-line bg-canvas/40 px-3 py-2">
              <ShieldCheck className="h-3.5 w-3.5 text-ok" />
              <p className="text-[10.5px] text-muted">Session authenticated with analyst role. Audit logging is enabled.</p>
            </div>
          </div>
        </SectionCard>

        <SectionCard title="Notification routing" subtitle="Choose which events reach you" icon={<BellRing className="h-3.5 w-3.5" />}>
          <div className="space-y-2">
            <Toggle
              checked={prefs.criticalAlerts}
              onChange={(v) => setPrefs((p) => ({ ...p, criticalAlerts: v }))}
              label="Critical alert push"
              description="Immediate in-app notification for everything scored CRITICAL."
            />
            <Toggle
              checked={prefs.emailDigest}
              onChange={(v) => setPrefs((p) => ({ ...p, emailDigest: v }))}
              label="Daily email digest"
              description="Morning summary of new alerts, open cases and module health."
            />
            <Toggle
              checked={prefs.weeklyReport}
              onChange={(v) => setPrefs((p) => ({ ...p, weeklyReport: v }))}
              label="Weekly analytics report"
              description="Attach the Reports & Analytics snapshot every Monday."
            />
            <Toggle
              checked={prefs.escalationSounds}
              onChange={(v) => setPrefs((p) => ({ ...p, escalationSounds: v }))}
              label="Escalation sounds"
              description="Audible cue when an alert escalates to CRITICAL."
            />
          </div>
        </SectionCard>

        <SectionCard title="Detection thresholds" subtitle="How sensitive the unified risk engine should be" icon={<SlidersHorizontal className="h-3.5 w-3.5" />}>
          <div className="space-y-3">
            <Field label="Operating profile" htmlFor="settings-threshold" hint="Applied to demo assessments only in this build">
              <Select id="settings-threshold" value={threshold} onChange={(e) => setThreshold(e.target.value)}>
                <option value="sensitive">Sensitive — flag earlier, more analyst review</option>
                <option value="balanced">Balanced — recommended for production</option>
                <option value="conservative">Conservative — fewer interruptions</option>
              </Select>
            </Field>
            <div>
              <div className="flex items-center justify-between text-[10px]">
                <span className="text-faint">Current sensitivity</span>
                <span className="tnum text-ink">{threshold === "sensitive" ? "High" : threshold === "balanced" ? "Balanced" : "Low"}</span>
              </div>
              <ProgressBar
                value={threshold === "sensitive" ? 0.82 : threshold === "balanced" ? 0.58 : 0.34}
                tone={threshold === "sensitive" ? "warn" : threshold === "balanced" ? "cyan" : "ok"}
                className="mt-1.5"
                label="Detection sensitivity"
              />
            </div>
            <Toggle
              checked={autoBlock}
              onChange={setAutoBlock}
              label="Automatic high-value hold"
              description="Temporarily hold transfers above ₹1,00,000 when unified risk is CRITICAL. Requires analyst release."
            />
          </div>
        </SectionCard>

        <SectionCard title="Interface density" subtitle="Data density for this workstation" icon={<LayoutGrid className="h-3.5 w-3.5" />}>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: "comfortable", label: "Comfortable", desc: "Larger rows, more spacing" },
                { id: "compact", label: "Compact", desc: "Denser tables and lists" },
              ].map((d) => (
                <button
                  key={d.id}
                  onClick={() => setDensity(d.id)}
                  className={cn(
                    "cursor-pointer rounded-lg border px-3 py-2.5 text-left transition",
                    density === d.id ? "border-cyan/40 bg-cyan/[0.06]" : "border-line bg-canvas/40 hover:border-line-strong",
                  )}
                >
                  <span className="flex items-center justify-between text-xs font-medium text-ink">
                    {d.label}
                    {density === d.id && <Check className="h-3.5 w-3.5 text-cyan" />}
                  </span>
                  <span className="mt-0.5 block text-[10px] text-faint">{d.desc}</span>
                </button>
              ))}
            </div>
            <p className="text-[10px] leading-relaxed text-faint">
              Density is a session preference. Theme, glass mode and palette are managed in the Theme Studio above and
              saved to this browser.
            </p>
          </div>
        </SectionCard>

        <SectionCard title="API connection" subtitle="FastAPI intelligence backend" icon={<ServerCog className="h-3.5 w-3.5" />}>
          <div className="space-y-3">
            <Field label="API base URL" htmlFor="settings-api" hint="Set at build time through VITE_API_BASE_URL">
              <Input id="settings-api" value={API_BASE} readOnly className="font-mono text-[11px]" />
            </Field>
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-canvas/40 px-3 py-2.5">
              <div>
                <p className="text-[9.5px] tracking-wide text-faint uppercase">Connection status</p>
                <Badge tone={health === "live" ? "ok" : health === "offline" ? "warn" : "muted"} dot>
                  {health === "live" ? "Reachable" : health === "offline" ? "Offline — demo fallback" : "Not checked"}
                </Badge>
              </div>
              <Button variant="secondary" size="sm" onClick={checkApi} disabled={checking}>
                {checking ? <Loader2 className="h-3 w-3 animate-spin" /> : <ServerCog className="h-3 w-3" />}
                Test connection
              </Button>
            </div>
            <p className="text-[10px] leading-relaxed text-faint">
              When the backend is unavailable, module pages fall back to clearly labelled synthetic demo results.
            </p>
          </div>
        </SectionCard>

        <SectionCard title="Security & session" subtitle="Analyst access controls" icon={<KeyRound className="h-3.5 w-3.5" />}>
          <div className="space-y-2">
            <div className="flex items-center justify-between rounded-lg border border-line bg-canvas/40 px-3 py-2.5">
              <div>
                <p className="text-xs text-ink">Two-factor authentication</p>
                <p className="text-[10px] text-faint">TOTP enrolment for analyst sign-in</p>
              </div>
              <Badge tone="ok">Enabled</Badge>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-line bg-canvas/40 px-3 py-2.5">
              <div>
                <p className="text-xs text-ink">Audit trail</p>
                <p className="text-[10px] text-faint">All status changes and exports are logged</p>
              </div>
              <Badge tone="ok">Active</Badge>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-line bg-canvas/40 px-3 py-2.5">
              <div>
                <p className="text-xs text-ink">Session timeout</p>
                <p className="text-[10px] text-faint">Automatic lock after inactivity</p>
              </div>
              <Badge tone="neutral">15 minutes</Badge>
            </div>
            <Button
              variant="danger"
              className="mt-1 w-full"
              onClick={() => toast.warning("Demo action only", "Session revocation is disabled in the demo build.")}
            >
              Sign out all sessions
            </Button>
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
