import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  ArrowRight,
  Check,
  Contrast,
  Moon,
  Palette,
  RotateCcw,
  Sparkles,
  Sun,
  Wand2,
} from "lucide-react";
import { Button } from "../ui/Button";
import { GlassCard } from "../ui/Glass";
import { useToast } from "../ui/Toast";
import { cn } from "../../lib/utils";
import {
  themeCssVars,
  useTheme,
  type CyberKillTheme,
} from "../../theme/ThemeProvider";
import {
  MODE_CANVAS,
  accessibleOn,
  contrastRatio,
  formatRgb,
  generateHarmony,
  harmonyPalette,
  hexToHsl,
  hexToRgb,
  hslToHex,
  normalizeHex,
  rgbToHex,
  type ColourHarmony,
  type ThemeMode,
} from "../../theme/color";

type Target = "primary" | "secondary" | "highlight";

const MODE_META: Record<ThemeMode, { label: string; blurb: string; icon: typeof Sun }> = {
  light: { label: "Light", blurb: "Frosted white glass on a cool daylight canvas.", icon: Sun },
  dark: { label: "Dark", blurb: "Deep navy glass with cyan-lit SOC surfaces.", icon: Moon },
  rgb: { label: "RGB", blurb: "Neon glass with your own colour palette and glow.", icon: Sparkles },
};

const HARMONIES: { id: ColourHarmony; label: string; hint: string }[] = [
  { id: "monochromatic", label: "Monochromatic", hint: "One hue, controlled lightness steps" },
  { id: "analogous", label: "Analogous", hint: "Neighbouring hues ±30°" },
  { id: "complementary", label: "Complementary", hint: "Opposite hue, high contrast" },
  { id: "split-complementary", label: "Split complement", hint: "±150° and 210° around the wheel" },
  { id: "triadic", label: "Triadic", hint: "Three evenly spaced hues" },
  { id: "custom", label: "Custom", hint: "Pick each accent manually" },
];

const TARGETS: { id: Target; label: string }[] = [
  { id: "primary", label: "Primary" },
  { id: "secondary", label: "Secondary" },
  { id: "highlight", label: "Highlight" },
];

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function ColourWheel({
  hex,
  onChange,
  label,
}: {
  hex: string;
  onChange: (value: string) => void;
  label: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const dragging = useRef(false);
  const hsl = hexToHsl(hex);
  const rad = (hsl.h * Math.PI) / 180;
  const radius = (hsl.s / 100) * 46;

  const commitAt = (clientX: number, clientY: number) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const distance = Math.min(Math.hypot(dx, dy), rect.width / 2);
    const saturation = clamp((distance / (rect.width / 2)) * 100, 0, 100);
    const hue = (Math.atan2(dx, -dy) * 180) / Math.PI;
    onChange(hslToHex({ h: (hue + 360) % 360, s: saturation, l: hsl.l }));
  };

  return (
    <div className="flex flex-col items-center gap-2">
      <div
        ref={ref}
        role="slider"
        tabIndex={0}
        aria-label={`${label} colour wheel`}
        aria-valuemin={0}
        aria-valuemax={360}
        aria-valuenow={Math.round(hsl.h)}
        aria-valuetext={`Hue ${Math.round(hsl.h)} degrees, saturation ${Math.round(hsl.s)} percent`}
        onPointerDown={(e: ReactPointerEvent<HTMLDivElement>) => {
          dragging.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          commitAt(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (dragging.current) commitAt(e.clientX, e.clientY);
        }}
        onPointerUp={() => {
          dragging.current = false;
        }}
        onPointerCancel={() => {
          dragging.current = false;
        }}
        onKeyDown={(e) => {
          const step = e.shiftKey ? 12 : 2;
          if (e.key === "ArrowLeft" || e.key === "ArrowRight" || e.key === "ArrowUp" || e.key === "ArrowDown") {
            e.preventDefault();
            const next =
              e.key === "ArrowLeft"
                ? { h: hsl.h - step, s: hsl.s }
                : e.key === "ArrowRight"
                  ? { h: hsl.h + step, s: hsl.s }
                  : e.key === "ArrowUp"
                    ? { h: hsl.h, s: hsl.s + step }
                    : { h: hsl.h, s: hsl.s - step };
            onChange(hslToHex({ h: next.h, s: clamp(next.s, 0, 100), l: hsl.l }));
          }
        }}
        className="relative aspect-square w-full max-w-[212px] cursor-crosshair touch-none rounded-full shadow-[0_10px_30px_-12px_rgb(0_0_0/0.55)] outline-offset-4"
        style={{
          backgroundImage:
            "conic-gradient(from 0deg, hsl(0 100% 50%), hsl(60 100% 50%), hsl(120 100% 50%), hsl(180 100% 50%), hsl(240 100% 50%), hsl(300 100% 50%), hsl(360 100% 50%))",
        }}
      >
        <div
          className="absolute inset-0 rounded-full"
          style={{
            backgroundImage:
              "radial-gradient(circle, rgb(255 255 255 / 0.98) 0%, rgb(255 255 255 / 0) 58%, rgb(0 0 0 / 0.35) 100%)",
          }}
        />
        <span
          className="pointer-events-none absolute h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white shadow-[0_0_0_1px_rgb(0_0_0/0.35)]"
          style={{
            left: `${50 + Math.sin(rad) * radius}%`,
            top: `${50 - Math.cos(rad) * radius}%`,
            backgroundColor: hex,
          }}
        />
      </div>
      <p className="text-[10px] text-faint">
        Drag the wheel or use arrow keys · Shift for larger steps
      </p>
    </div>
  );
}

function ThemeSlider({
  id,
  label,
  value,
  onChange,
  min = 0,
  max = 100,
  suffix = "%",
  disabled = false,
  trackStyle,
  hint,
}: {
  id: string;
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  suffix?: string;
  disabled?: boolean;
  trackStyle?: CSSProperties;
  hint?: string;
}) {
  return (
    <div className={cn("space-y-1.5", disabled && "opacity-55")}>
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-[11px] font-medium text-muted">
          {label}
          {hint && <span className="ml-1 text-[10px] font-normal text-faint">{hint}</span>}
        </label>
        <span className="tnum rounded border border-line bg-canvas/50 px-1.5 py-0.5 text-[10px] text-ink">
          {Math.round(value)}
          {suffix}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        value={value}
        disabled={disabled}
        aria-label={label}
        onChange={(e) => onChange(Number(e.target.value))}
        className="theme-range"
        style={trackStyle}
      />
    </div>
  );
}

function GlowSwitch({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  description: string;
}) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-lg border border-line bg-canvas/40 px-3 py-2.5">
      <div>
        <p className="text-xs font-medium text-ink">{label}</p>
        <p className="mt-0.5 text-[10.5px] leading-relaxed text-muted">{description}</p>
      </div>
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
    </div>
  );
}

function ThemePreview({ theme }: { theme: CyberKillTheme }) {
  const bars = [38, 62, 46, 74, 58, 86, 52, 68, 44, 78, 60, 70];
  return (
    <div
      data-theme={theme.mode}
      style={themeCssVars(theme) as CSSProperties}
      className="rounded-xl border border-line bg-canvas p-3 text-ink"
      aria-label="Live theme preview"
    >
      <div className="flex gap-2.5">
        <div className="glass-sidebar hidden w-[104px] shrink-0 flex-col gap-1.5 rounded-lg border border-line p-2 sm:flex">
          <div className="mb-1 flex items-center gap-1.5">
            <span className="grid h-5 w-5 place-items-center rounded-md border border-brand/40 bg-gradient-to-br from-brand/30 to-cyan/10">
              <Palette className="h-3 w-3 text-cyan" />
            </span>
            <span className="text-[8px] font-bold tracking-[0.12em] text-ink">CYBERKILL</span>
          </div>
          {["Command centre", "Investigations", "KinesisGraph", "Callers", "Reports"].map((item, i) => (
            <span
              key={item}
              className={cn(
                "relative flex items-center gap-1.5 rounded px-1.5 py-1 text-[8px]",
                i === 0 ? "bg-brand/12 text-ink" : "text-muted",
              )}
            >
              {i === 0 && <span className="absolute top-1/2 left-0 h-2.5 w-0.5 -translate-y-1/2 rounded-full bg-cyan" />}
              <span className={cn("h-1 w-1 rounded-full", i === 0 ? "bg-cyan" : "bg-faint")} />
              {item}
            </span>
          ))}
        </div>

        <div className="min-w-0 flex-1 space-y-2">
          <div className="glass-nav flex items-center justify-between rounded-lg border border-line px-2.5 py-1.5">
            <span className="text-[9px] font-medium text-ink">Command centre</span>
            <span className="flex items-center gap-1 rounded-full border border-ok/30 bg-ok/10 px-1.5 py-0.5 text-[7.5px] text-ok">
              <span className="live-dot h-1 w-1 rounded-full bg-ok" /> Demo live
            </span>
          </div>

          <div className="glass-panel rounded-lg p-2.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[8px] tracking-wide text-faint uppercase">Unified risk posture</p>
                <p className="tnum text-lg leading-tight font-semibold text-ink">78.4</p>
              </div>
              <span className="rounded-full border border-crit/30 bg-crit/10 px-1.5 py-0.5 text-[7.5px] font-medium text-crit">
                Critical
              </span>
            </div>
            <div className="mt-2 flex h-14 items-end gap-[3px]" aria-hidden>
              {bars.map((height, i) => (
                <span
                  key={i}
                  className="flex-1 rounded-[2px]"
                  style={{
                    height: `${height}%`,
                    background: i % 3 === 0 ? "var(--color-cyan)" : i % 3 === 1 ? "var(--color-brand)" : "var(--color-highlight)",
                    opacity: 0.82,
                  }}
                />
              ))}
            </div>
            <div className="mt-2.5 flex items-center gap-1.5">
              <span className="rounded-md bg-brand px-2 py-1 text-[8px] font-medium text-on-brand">Apply theme</span>
              <span className="glass-button rounded-md border border-line px-2 py-1 text-[8px] text-ink">Secondary</span>
              <span className="rounded-md border border-cyan/35 bg-cyan/10 px-2 py-1 text-[8px] text-cyan">Accent</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="glass-panel rounded-lg p-2">
              <p className="mb-1 text-[7.5px] tracking-wide text-faint uppercase">Network</p>
              <svg viewBox="0 0 120 64" className="h-[52px] w-full" aria-hidden>
                <line x1="18" y1="18" x2="60" y2="34" stroke="var(--color-line-strong)" strokeWidth="1" />
                <line x1="60" y1="34" x2="100" y2="16" stroke="var(--color-cyan)" strokeWidth="1" strokeDasharray="2 2" />
                <line x1="60" y1="34" x2="94" y2="52" stroke="var(--color-line-strong)" strokeWidth="1" />
                <line x1="60" y1="34" x2="24" y2="52" stroke="var(--color-brand)" strokeWidth="1" />
                <circle cx="18" cy="18" r="4" fill="var(--graph-bg)" stroke="var(--color-brand)" strokeWidth="1.5" />
                <circle cx="60" cy="34" r="6" fill="var(--graph-bg)" stroke="var(--color-cyan)" strokeWidth="1.5" />
                <circle cx="100" cy="16" r="4" fill="var(--graph-bg)" stroke="var(--color-crit)" strokeWidth="1.5" />
                <circle cx="94" cy="52" r="4" fill="var(--graph-bg)" stroke="var(--color-highlight)" strokeWidth="1.5" />
                <circle cx="24" cy="52" r="4" fill="var(--graph-bg)" stroke="var(--color-warn)" strokeWidth="1.5" />
              </svg>
            </div>
            <div className="glass-panel space-y-1 rounded-lg p-2">
              <p className="mb-1 text-[7.5px] tracking-wide text-faint uppercase">Status</p>
              {[
                { label: "Identity verified", color: "var(--color-ok)", text: "45 alerts" },
                { label: "Under watchlist", color: "var(--color-warn)", text: "12 alerts" },
                { label: "Critical fraud", color: "var(--color-crit)", text: "3 alerts" },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between gap-1 text-[7.5px]">
                  <span className="flex items-center gap-1 text-muted">
                    <span className="h-1.5 w-1.5 rounded-full" style={{ background: row.color }} />
                    {row.label}
                  </span>
                  <span className="tnum text-faint">{row.text}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-crit/30 bg-crit/10 px-2.5 py-1.5">
            <p className="text-[8px] font-semibold text-crit">Critical alert · synthetic demo</p>
            <p className="mt-0.5 text-[7.5px] leading-relaxed text-muted">
              Coordinated mule network detected across 5 accounts. Analyst review required.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ThemeStudio() {
  const toast = useToast();
  const { theme, applyTheme, resetTheme, themeForMode } = useTheme();
  const [draft, setDraft] = useState<CyberKillTheme>({ ...theme });
  const [target, setTarget] = useState<Target>("primary");
  const [hexText, setHexText] = useState(theme.primary);
  const hueId = useId();
  const saturationId = useId();
  const lightnessId = useId();
  const glowId = useId();
  const backgroundId = useId();
  const borderId = useId();
  const gradientId = useId();
  const animationId = useId();

  useEffect(() => {
    setDraft({ ...theme });
  }, [theme]);

  useEffect(() => {
    setHexText(draft[target]);
  }, [draft, target]);

  const currentHex = draft[target];
  const hsl = hexToHsl(currentHex);
  const rgb = hexToRgb(currentHex);
  const palette = harmonyPalette(draft.primary, draft.harmony, draft.mode);
  const canvas = MODE_CANVAS[draft.mode];
  const primaryContrast = contrastRatio(draft.primary, canvas);
  const secondaryContrast = contrastRatio(draft.secondary, canvas);
  const onBrandContrast = contrastRatio(draft.primary, accessibleOn(draft.primary));
  const dirty = JSON.stringify(draft) !== JSON.stringify(theme);

  const setColour = (hex: string) => {
    setDraft((prev) => ({ ...prev, [target]: hex, harmony: "custom" }));
  };

  const setChannel = (channel: "r" | "g" | "b", value: number) => {
    const next = { ...rgb, [channel]: clamp(value, 0, 255) };
    setColour(rgbToHex(next));
  };

  const changeMode = (mode: ThemeMode) => {
    setTarget("primary");
    setDraft({ ...themeForMode(mode) });
  };

  const changeHarmony = (harmony: ColourHarmony) => {
    setDraft((prev) => {
      const generated = generateHarmony(prev.primary, harmony, prev.mode);
      return generated ? { ...prev, harmony, ...generated } : { ...prev, harmony };
    });
  };

  const apply = () => {
    applyTheme(draft);
    toast.success("Theme applied", `${MODE_META[draft.mode].label} appearance saved to this workstation.`);
  };

  const reset = () => {
    const fresh = resetTheme(draft.mode);
    setDraft(fresh);
    toast.success("Theme reset", `Restored the default ${MODE_META[draft.mode].label.toLowerCase()} appearance.`);
  };

  const pass = (ratio: number) => ratio >= 4.5;
  const contrastRows = [
    { label: "Primary on canvas", ratio: primaryContrast },
    { label: "Secondary on canvas", ratio: secondaryContrast },
    { label: "Button label on primary", ratio: onBrandContrast },
  ];

  return (
    <GlassCard className="p-4 sm:p-5">
      <div className="flex flex-col gap-3 border-b border-line/70 pb-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-md border border-line bg-raised text-cyan">
            <Wand2 className="h-4 w-4" />
          </span>
          <div>
            <h2 className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink">
              Appearance &amp; Theme Studio
              {dirty && (
                <span className="rounded-full border border-warn/30 bg-warn/10 px-1.5 py-0.5 text-[9px] font-medium text-warn">
                  Unsaved preview
                </span>
              )}
            </h2>
            <p className="mt-0.5 max-w-2xl text-xs text-muted">
              Choose Light, Dark or RGB glass, pick an accent on the colour wheel and preview every surface before
              applying. Your palette drives navigation, charts, graphs, buttons and glow.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="secondary" onClick={reset}>
            <RotateCcw className="h-3.5 w-3.5" /> Reset theme
          </Button>
          <Button size="sm" variant="primary" onClick={apply}>
            <Check className="h-3.5 w-3.5" /> Apply theme
          </Button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.02fr)]">
        <div className="space-y-4">
          <div>
            <p className="mb-2 text-[10px] font-semibold tracking-[0.14em] text-faint uppercase">Appearance mode</p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Appearance mode">
              {(Object.keys(MODE_META) as ThemeMode[]).map((mode) => {
                const meta = MODE_META[mode];
                const Icon = meta.icon;
                const selected = draft.mode === mode;
                return (
                  <button
                    key={mode}
                    role="radio"
                    aria-checked={selected}
                    onClick={() => changeMode(mode)}
                    className={cn(
                      "cursor-pointer rounded-lg border p-2.5 text-left transition",
                      selected
                        ? "border-cyan/45 bg-cyan/[0.07] shadow-[0_0_0_1px_rgb(var(--accent2-rgb)/0.15)]"
                        : "border-line bg-canvas/40 hover:border-line-strong",
                    )}
                  >
                    <span className="flex items-center justify-between">
                      <Icon className={cn("h-4 w-4", selected ? "text-cyan" : "text-faint")} />
                      {selected && <Check className="h-3.5 w-3.5 text-cyan" />}
                    </span>
                    <span className="mt-1.5 block text-xs font-medium text-ink">{meta.label}</span>
                    <span className="mt-0.5 block text-[9.5px] leading-relaxed text-faint">{meta.blurb}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-lg border border-line bg-canvas/35 p-3">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-[10px] font-semibold tracking-[0.14em] text-faint uppercase">Palette accents</p>
              <div className="flex gap-1 rounded-md border border-line bg-canvas/50 p-0.5" role="group" aria-label="Colour slot to edit">
                {TARGETS.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setTarget(t.id)}
                    aria-pressed={target === t.id}
                    className={cn(
                      "flex cursor-pointer items-center gap-1.5 rounded px-2 py-1 text-[10px] font-medium transition",
                      target === t.id ? "bg-ink/10 text-ink" : "text-faint hover:text-muted",
                    )}
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full border border-white/20"
                      style={{ background: draft[t.id] }}
                    />
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-[212px_minmax(0,1fr)]">
              <ColourWheel hex={currentHex} onChange={setColour} label={`${target} accent`} />

              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor={`${hueId}-hex`} className="mb-1 block text-[10px] text-faint">
                      HEX
                    </label>
                    <input
                      id={`${hueId}-hex`}
                      value={hexText}
                      onChange={(e) => {
                        setHexText(e.target.value);
                        const normalized = normalizeHex(e.target.value);
                        if (normalized) setColour(normalized);
                      }}
                      onBlur={() => setHexText(draft[target])}
                      spellCheck={false}
                      autoComplete="off"
                      className="glass-input h-8 w-full rounded-md border border-line px-2 font-mono text-[11px] text-ink focus:border-cyan/60 focus:outline-none"
                      aria-label={`${target} HEX colour`}
                    />
                  </div>
                  <div>
                    <span className="mb-1 block text-[10px] text-faint">RGB</span>
                    <div className="grid grid-cols-3 gap-1">
                      {(["r", "g", "b"] as const).map((channel) => (
                        <input
                          key={channel}
                          type="number"
                          min={0}
                          max={255}
                          value={rgb[channel]}
                          onChange={(e) => setChannel(channel, Number(e.target.value))}
                          aria-label={`${target} ${channel.toUpperCase()} channel`}
                          className="glass-input h-8 w-full rounded-md border border-line px-1 text-center font-mono text-[10px] text-ink focus:border-cyan/60 focus:outline-none"
                        />
                      ))}
                    </div>
                  </div>
                </div>
                <p className="text-[9.5px] text-faint">
                  {formatRgb(currentHex)} · selected {target} accent
                </p>

                <ThemeSlider
                  id={hueId}
                  label="Hue"
                  value={hsl.h}
                  min={0}
                  max={360}
                  suffix="°"
                  trackStyle={{
                    background:
                      "linear-gradient(90deg, hsl(0 90% 55%), hsl(60 90% 55%), hsl(120 90% 55%), hsl(180 90% 55%), hsl(240 90% 55%), hsl(300 90% 55%), hsl(360 90% 55%))",
                  }}
                  onChange={(value) => setColour(hslToHex({ h: value, s: hsl.s, l: hsl.l }))}
                />
                <ThemeSlider
                  id={saturationId}
                  label="Saturation"
                  value={hsl.s}
                  onChange={(value) => setColour(hslToHex({ h: hsl.h, s: value, l: hsl.l }))}
                />
                <ThemeSlider
                  id={lightnessId}
                  label="Brightness"
                  value={hsl.l}
                  min={8}
                  max={92}
                  onChange={(value) => setColour(hslToHex({ h: hsl.h, s: hsl.s, l: value }))}
                />
              </div>
            </div>
          </div>

          <div>
            <p className="mb-2 text-[10px] font-semibold tracking-[0.14em] text-faint uppercase">Colour harmony</p>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3" role="group" aria-label="Colour harmony">
              {HARMONIES.map((item) => {
                const selected = draft.harmony === item.id;
                const generated =
                  item.id === "custom"
                    ? [draft.primary, draft.secondary, draft.highlight]
                    : (() => {
                        const result = generateHarmony(draft.primary, item.id, draft.mode);
                        return result ? [draft.primary, result.secondary, result.highlight] : [draft.primary];
                      })();
                return (
                  <button
                    key={item.id}
                    onClick={() => changeHarmony(item.id)}
                    aria-pressed={selected}
                    title={item.hint}
                    className={cn(
                      "cursor-pointer rounded-lg border px-2 py-1.5 text-left transition",
                      selected
                        ? "border-cyan/45 bg-cyan/[0.07]"
                        : "border-line bg-canvas/40 hover:border-line-strong",
                    )}
                  >
                    <span className="flex items-center justify-between gap-1">
                      <span className={cn("truncate text-[10.5px] font-medium", selected ? "text-ink" : "text-muted")}>
                        {item.label}
                      </span>
                      <span className="flex shrink-0 -space-x-0.5">
                        {generated.map((colour, i) => (
                          <span
                            key={i}
                            className="h-2.5 w-2.5 rounded-full border border-white/25"
                            style={{ background: colour }}
                          />
                        ))}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="mt-1.5 text-[10px] text-faint">
              {HARMONIES.find((h) => h.id === draft.harmony)?.hint}. Manual wheel edits switch harmony to Custom.
            </p>
          </div>

          <div className="rounded-lg border border-line bg-canvas/35 p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="text-[10px] font-semibold tracking-[0.14em] text-faint uppercase">Glow &amp; motion</p>
              <span className="text-[9px] text-faint">Respects reduced-motion</span>
            </div>
            <GlowSwitch
              checked={draft.glowEnabled}
              onChange={(value) => setDraft((prev) => ({ ...prev, glowEnabled: value }))}
              label="RGB glow effects"
              description="Adds accent glow to glass edges, ambient background light and animated data flows."
            />
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <ThemeSlider
                id={glowId}
                label="Glow intensity"
                value={draft.glowIntensity}
                disabled={!draft.glowEnabled}
                onChange={(value) => setDraft((prev) => ({ ...prev, glowIntensity: value }))}
              />
              <ThemeSlider
                id={backgroundId}
                label="Background glow"
                value={draft.backgroundGlow}
                disabled={!draft.glowEnabled}
                onChange={(value) => setDraft((prev) => ({ ...prev, backgroundGlow: value }))}
              />
              <ThemeSlider
                id={borderId}
                label="Border glow"
                value={draft.borderGlow}
                disabled={!draft.glowEnabled}
                onChange={(value) => setDraft((prev) => ({ ...prev, borderGlow: value }))}
              />
              <ThemeSlider
                id={gradientId}
                label="Gradient intensity"
                value={draft.gradientIntensity}
                disabled={!draft.glowEnabled}
                onChange={(value) => setDraft((prev) => ({ ...prev, gradientIntensity: value }))}
              />
              <ThemeSlider
                id={animationId}
                label="Animation intensity"
                value={draft.animationIntensity}
                disabled={!draft.glowEnabled}
                onChange={(value) => setDraft((prev) => ({ ...prev, animationIntensity: value }))}
              />
            </div>
            <p className="mt-2 text-[10px] leading-relaxed text-faint">
              Glow is decorative only. Severity labels, icons and text always carry meaning without relying on colour or
              motion.
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="text-[10px] font-semibold tracking-[0.14em] text-faint uppercase">Live preview</p>
              <span className="text-[9.5px] text-faint">Updates instantly · not yet applied</span>
            </div>
            <ThemePreview theme={draft} />
          </div>

          <div>
            <p className="mb-2 text-[10px] font-semibold tracking-[0.14em] text-faint uppercase">Generated palette</p>
            <div className="grid grid-cols-5 overflow-hidden rounded-lg border border-line">
              {[
                { label: "Primary", colour: palette.primary },
                { label: "Soft", colour: palette.soft },
                { label: "Secondary", colour: palette.secondary },
                { label: "Highlight", colour: palette.highlight },
                { label: "Deep", colour: palette.deep },
              ].map((swatch) => (
                <div key={swatch.label} className="border-r border-line last:border-r-0">
                  <div className="h-10" style={{ background: swatch.colour }} />
                  <div className="bg-canvas/50 px-1.5 py-1">
                    <p className="truncate text-[8.5px] font-medium text-muted">{swatch.label}</p>
                    <p className="truncate font-mono text-[8px] text-faint">{swatch.colour}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-line bg-canvas/35 p-3">
            <div className="mb-2 flex items-center gap-1.5">
              <Contrast className="h-3.5 w-3.5 text-cyan" />
              <p className="text-[10px] font-semibold tracking-[0.14em] text-faint uppercase">Contrast check</p>
            </div>
            <ul className="space-y-1.5">
              {contrastRows.map((row) => (
                <li key={row.label} className="flex items-center justify-between gap-2 text-[10.5px]">
                  <span className="text-muted">{row.label}</span>
                  <span className="flex items-center gap-1.5">
                    <span className="tnum text-ink">{row.ratio.toFixed(1)}:1</span>
                    <span
                      className={cn(
                        "rounded-full border px-1.5 py-0.5 text-[8.5px] font-semibold",
                        pass(row.ratio)
                          ? "border-ok/30 bg-ok/10 text-ok"
                          : row.ratio >= 3
                            ? "border-warn/30 bg-warn/10 text-warn"
                            : "border-crit/30 bg-crit/10 text-crit",
                      )}
                    >
                      {pass(row.ratio) ? "AA" : row.ratio >= 3 ? "Large text" : "Low"}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-[9.5px] leading-relaxed text-faint">
              Measurements use the current mode canvas. On-brand labels switch automatically between white and navy to
              preserve button legibility.
            </p>
          </div>

          <div className="flex flex-col gap-2 rounded-lg border border-line bg-canvas/35 p-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-[10.5px] font-medium text-ink">
                {dirty ? "You have an unapplied preview" : "Current theme is applied"}
              </p>
              <p className="text-[9.5px] text-faint">Saved to localStorage and restored on reload.</p>
            </div>
            <Button variant="primary" size="sm" onClick={apply} disabled={!dirty}>
              <ArrowRight className="h-3.5 w-3.5" /> Apply theme
            </Button>
          </div>
        </div>
      </div>
    </GlassCard>
  );
}
