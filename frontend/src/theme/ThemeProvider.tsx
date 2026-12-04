import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  MODE_CANVAS,
  mixHex,
  normalizeHex,
  readableAccent,
  rgbChannels,
  accessibleOn,
  type ColourHarmony,
  type ThemeMode,
} from "./color";

export interface CyberKillTheme {
  mode: ThemeMode;
  harmony: ColourHarmony;
  primary: string;
  secondary: string;
  highlight: string;
  glowEnabled: boolean;
  glowIntensity: number;
  backgroundGlow: number;
  borderGlow: number;
  gradientIntensity: number;
  animationIntensity: number;
}

export const THEME_MODES: ThemeMode[] = ["light", "dark", "rgb"];

export const DEFAULT_THEMES: Record<ThemeMode, CyberKillTheme> = {
  light: {
    mode: "light",
    harmony: "custom",
    primary: "#1d4ed8",
    secondary: "#0e7490",
    highlight: "#6d28d9",
    glowEnabled: false,
    glowIntensity: 30,
    backgroundGlow: 30,
    borderGlow: 20,
    gradientIntensity: 30,
    animationIntensity: 40,
  },
  dark: {
    mode: "dark",
    harmony: "custom",
    primary: "#2563eb",
    secondary: "#00d4ff",
    highlight: "#60a5fa",
    glowEnabled: false,
    glowIntensity: 35,
    backgroundGlow: 40,
    borderGlow: 20,
    gradientIntensity: 30,
    animationIntensity: 50,
  },
  rgb: {
    mode: "rgb",
    harmony: "custom",
    primary: "#ff2d95",
    secondary: "#9d4edd",
    highlight: "#00e0ff",
    glowEnabled: true,
    glowIntensity: 78,
    backgroundGlow: 70,
    borderGlow: 65,
    gradientIntensity: 72,
    animationIntensity: 60,
  },
};

const STORAGE_KEY = "cyberkill.theme.v1";

interface PersistedThemeState {
  active: CyberKillTheme;
  byMode: Partial<Record<ThemeMode, CyberKillTheme>>;
}

const isMode = (value: unknown): value is ThemeMode =>
  value === "light" || value === "dark" || value === "rgb";

const isHarmony = (value: unknown): value is ColourHarmony =>
  value === "monochromatic" ||
  value === "analogous" ||
  value === "complementary" ||
  value === "split-complementary" ||
  value === "triadic" ||
  value === "custom";

const numberOr = (value: unknown, fallback: number) =>
  typeof value === "number" && Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : fallback;

const colourOr = (value: unknown, fallback: string) =>
  typeof value === "string" && normalizeHex(value) ? normalizeHex(value)! : fallback;

export function sanitiseTheme(input: unknown, fallbackMode: ThemeMode = "dark"): CyberKillTheme {
  const base = DEFAULT_THEMES[fallbackMode];
  if (!input || typeof input !== "object") return { ...base };
  const raw = input as Partial<CyberKillTheme>;
  const mode = isMode(raw.mode) ? raw.mode : fallbackMode;
  const defaults = DEFAULT_THEMES[mode];
  return {
    mode,
    harmony: isHarmony(raw.harmony) ? raw.harmony : defaults.harmony,
    primary: colourOr(raw.primary, defaults.primary),
    secondary: colourOr(raw.secondary, defaults.secondary),
    highlight: colourOr(raw.highlight, defaults.highlight),
    glowEnabled: typeof raw.glowEnabled === "boolean" ? raw.glowEnabled : defaults.glowEnabled,
    glowIntensity: numberOr(raw.glowIntensity, defaults.glowIntensity),
    backgroundGlow: numberOr(raw.backgroundGlow, defaults.backgroundGlow),
    borderGlow: numberOr(raw.borderGlow, defaults.borderGlow),
    gradientIntensity: numberOr(raw.gradientIntensity, defaults.gradientIntensity),
    animationIntensity: numberOr(raw.animationIntensity, defaults.animationIntensity),
  };
}

function readStored(): PersistedThemeState {
  if (typeof window === "undefined") {
    return { active: { ...DEFAULT_THEMES.dark }, byMode: {} };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { active: { ...DEFAULT_THEMES.dark }, byMode: {} };
    const parsed = JSON.parse(raw) as Partial<PersistedThemeState>;
    const active = sanitiseTheme(parsed.active, "dark");
    const byMode: Partial<Record<ThemeMode, CyberKillTheme>> = {};
    if (parsed.byMode && typeof parsed.byMode === "object") {
      THEME_MODES.forEach((mode) => {
        const candidate = parsed.byMode?.[mode];
        if (candidate) byMode[mode] = sanitiseTheme(candidate, mode);
      });
    }
    byMode[active.mode] = active;
    return { active, byMode };
  } catch {
    return { active: { ...DEFAULT_THEMES.dark }, byMode: {} };
  }
}

export function themeCssVars(theme: CyberKillTheme): Record<string, string> {
  const primary = normalizeHex(theme.primary) ?? DEFAULT_THEMES[theme.mode].primary;
  const secondary = readableAccent(
    normalizeHex(theme.secondary) ?? DEFAULT_THEMES[theme.mode].secondary,
    theme.mode,
  );
  const highlight = readableAccent(
    normalizeHex(theme.highlight) ?? DEFAULT_THEMES[theme.mode].highlight,
    theme.mode,
  );
  const onBrand = accessibleOn(primary);
  const softAnchor = theme.mode === "light" ? "#06101f" : "#ffffff";
  const brandSoft = mixHex(primary, softAnchor, theme.mode === "light" ? 0.18 : 0.4);
  const glow = theme.glowEnabled ? theme.glowIntensity / 100 : 0;
  const ambientBase = theme.mode === "light" ? 0.1 : theme.mode === "rgb" ? 0.2 : 0.11;
  const ambient = theme.glowEnabled ? (theme.backgroundGlow / 100) * ambientBase : 0;
  const borderGlow = theme.glowEnabled ? theme.borderGlow / 100 : 0;
  const gradient = theme.gradientIntensity / 100;
  const motionScale = theme.animationIntensity / 100;
  return {
    "--color-brand": primary,
    "--color-brand-soft": brandSoft,
    "--color-on-brand": onBrand,
    "--color-cyan": secondary,
    "--color-highlight": highlight,
    "--accent-rgb": rgbChannels(primary),
    "--accent2-rgb": rgbChannels(secondary),
    "--highlight-rgb": rgbChannels(highlight),
    "--glow-strength": glow.toFixed(3),
    "--ambient-alpha": ambient.toFixed(3),
    "--border-glow-alpha": borderGlow.toFixed(3),
    "--gradient-alpha": gradient.toFixed(3),
    "--flow-duration": `${(2.4 - motionScale * 1.5).toFixed(2)}s`,
    "--live-duration": `${(2.8 - motionScale * 1.5).toFixed(2)}s`,
    "--motion-state": theme.animationIntensity <= 2 ? "paused" : "running",
  };
}

function applyToDocument(theme: CyberKillTheme) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.dataset.theme = theme.mode;
  const vars = themeCssVars(theme);
  Object.entries(vars).forEach(([key, value]) => root.style.setProperty(key, value));
}

interface ThemeContextValue {
  theme: CyberKillTheme;
  applyTheme: (theme: CyberKillTheme) => void;
  resetTheme: (mode?: ThemeMode) => CyberKillTheme;
  themeForMode: (mode: ThemeMode) => CyberKillTheme;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PersistedThemeState>(readStored);

  useEffect(() => {
    applyToDocument(state.active);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* storage may be unavailable */
    }
  }, [state]);

  const applyTheme = useCallback((next: CyberKillTheme) => {
    const theme = sanitiseTheme(next, next.mode);
    setState((prev) => ({
      active: theme,
      byMode: { ...prev.byMode, [theme.mode]: theme },
    }));
  }, []);

  const resetTheme = useCallback((mode?: ThemeMode) => {
    const fresh = { ...DEFAULT_THEMES[mode ?? state.active.mode] };
    setState((prev) => {
      const nextByMode = { ...prev.byMode };
      delete nextByMode[fresh.mode];
      return { active: fresh, byMode: nextByMode };
    });
    return fresh;
  }, [state.active.mode]);

  const themeForMode = useCallback(
    (mode: ThemeMode) => state.byMode[mode] ?? { ...DEFAULT_THEMES[mode] },
    [state.byMode],
  );

  const value = useMemo<ThemeContextValue>(
    () => ({ theme: state.active, applyTheme, resetTheme, themeForMode }),
    [state.active, applyTheme, resetTheme, themeForMode],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used inside ThemeProvider");
  return ctx;
}

export { MODE_CANVAS };
export type { ThemeMode, ColourHarmony };
