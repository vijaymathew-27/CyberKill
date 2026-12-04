export interface RGB {
  r: number;
  g: number;
  b: number;
}

export interface HSL {
  h: number;
  s: number;
  l: number;
}

export type ThemeMode = "light" | "dark" | "rgb";

export type ColourHarmony =
  | "monochromatic"
  | "analogous"
  | "complementary"
  | "split-complementary"
  | "triadic"
  | "custom";

export const MODE_CANVAS: Record<ThemeMode, string> = {
  light: "#e9eef7",
  dark: "#050914",
  rgb: "#05040c",
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function normalizeHex(input: string): string | null {
  const raw = input.trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{3}$/.test(raw)) {
    return `#${raw
      .split("")
      .map((c) => c + c)
      .join("")}`.toLowerCase();
  }
  if (/^[0-9a-fA-F]{6}$/.test(raw)) return `#${raw.toLowerCase()}`;
  return null;
}

export function hexToRgb(hex: string): RGB {
  const normalized = normalizeHex(hex) ?? "#000000";
  return {
    r: parseInt(normalized.slice(1, 3), 16),
    g: parseInt(normalized.slice(3, 5), 16),
    b: parseInt(normalized.slice(5, 7), 16),
  };
}

export function rgbToHex({ r, g, b }: RGB): string {
  const part = (n: number) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, "0");
  return `#${part(r)}${part(g)}${part(b)}`;
}

export function rgbToHsl({ r, g, b }: RGB): HSL {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;
  let h = 0;
  if (delta !== 0) {
    if (max === rn) h = ((gn - bn) / delta) % 6;
    else if (max === gn) h = (bn - rn) / delta + 2;
    else h = (rn - gn) / delta + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const l = (max + min) / 2;
  const s = delta === 0 ? 0 : delta / (1 - Math.abs(2 * l - 1));
  return { h, s: s * 100, l: l * 100 };
}

export function hslToHex({ h, s, l }: HSL): string {
  const hn = ((h % 360) + 360) % 360;
  const sn = clamp(s, 0, 100) / 100;
  const ln = clamp(l, 0, 100) / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = ln - c / 2;
  let rp = 0;
  let gp = 0;
  let bp = 0;
  if (hn < 60) [rp, gp, bp] = [c, x, 0];
  else if (hn < 120) [rp, gp, bp] = [x, c, 0];
  else if (hn < 180) [rp, gp, bp] = [0, c, x];
  else if (hn < 240) [rp, gp, bp] = [0, x, c];
  else if (hn < 300) [rp, gp, bp] = [x, 0, c];
  else [rp, gp, bp] = [c, 0, x];
  return rgbToHex({ r: (rp + m) * 255, g: (gp + m) * 255, b: (bp + m) * 255 });
}

export function hexToHsl(hex: string): HSL {
  return rgbToHsl(hexToRgb(hex));
}

export function mixHex(a: string, b: string, weight: number): string {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  const w = clamp(weight, 0, 1);
  return rgbToHex({
    r: ca.r + (cb.r - ca.r) * w,
    g: ca.g + (cb.g - ca.g) * w,
    b: ca.b + (cb.b - ca.b) * w,
  });
}

export function relativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const channel = (value: number) => {
    const c = value / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const lighter = Math.max(la, lb);
  const darker = Math.min(la, lb);
  return (lighter + 0.05) / (darker + 0.05);
}

export function accessibleOn(background: string): "#ffffff" | "#06101f" {
  return contrastRatio(background, "#ffffff") >= contrastRatio(background, "#06101f")
    ? "#ffffff"
    : "#06101f";
}

const SHIFT: Partial<Record<ColourHarmony, [number, number]>> = {
  monochromatic: [0, 0],
  analogous: [30, -30],
  complementary: [180, 180],
  "split-complementary": [150, 210],
  triadic: [120, 240],
};

function tuneAccent(hex: string, mode: ThemeMode): string {
  let hsl = hexToHsl(hex);
  const target = MODE_CANVAS[mode];
  let guard = 0;
  while (contrastRatio(hslToHex(hsl), target) < 4.5 && guard < 24) {
    hsl = { ...hsl, l: clamp(hsl.l + (mode === "light" ? -4 : 4), 8, 92) };
    guard += 1;
  }
  return hslToHex(hsl);
}

export function readableAccent(hex: string, mode: ThemeMode): string {
  return tuneAccent(hex, mode);
}

export function generateHarmony(
  primary: string,
  harmony: ColourHarmony,
  mode: ThemeMode,
): { secondary: string; highlight: string } | null {
  const shifts = SHIFT[harmony];
  if (!shifts) return null;
  const base = hexToHsl(primary);
  const light = mode === "light";
  const make = (shift: number, index: 0 | 1) => {
    const hue = base.h + shift;
    if (harmony === "monochromatic") {
      const l = base.l + (light ? (index === 0 ? -14 : -24) : index === 0 ? 10 : 20);
      return readableAccent(hslToHex({ h: hue, s: base.s, l: clamp(l, 18, 82) }), mode);
    }
    const s = clamp(base.s * (index === 0 ? 0.94 : 0.84), 34, 100);
    const l = clamp(base.l + (light ? 0 : index === 0 ? 2 : 8), 24, 74);
    return readableAccent(hslToHex({ h: hue, s, l }), mode);
  };
  return { secondary: make(shifts[0], 0), highlight: make(shifts[1], 1) };
}

export function harmonyPalette(
  primary: string,
  harmony: ColourHarmony,
  mode: ThemeMode,
): { primary: string; secondary: string; highlight: string; soft: string; deep: string } {
  const generated = generateHarmony(primary, harmony, mode) ?? {
    secondary: primary,
    highlight: primary,
  };
  const anchor = mode === "light" ? "#06101f" : "#ffffff";
  return {
    primary,
    secondary: generated.secondary,
    highlight: generated.highlight,
    soft: mixHex(primary, anchor, 0.34),
    deep: mixHex(primary, mode === "light" ? "#ffffff" : "#050914", 0.62),
  };
}

export function formatRgb(hex: string): string {
  const { r, g, b } = hexToRgb(hex);
  return `${r}, ${g}, ${b}`;
}

export function rgbChannels(hex: string): string {
  const { r, g, b } = hexToRgb(hex);
  return `${r} ${g} ${b}`;
}
