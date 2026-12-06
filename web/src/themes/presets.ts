import { parseColor, THEME_PRESET_PALETTES, type ThemePresetPalette } from "@hermes/shared";
import type { DashboardTheme, ThemePalette, ThemeTypography, ThemeLayout } from "./types";

/**
 * Built-in dashboard themes.
 *
 * Each theme defines its own palette, typography, and layout so switching
 * themes produces visible changes beyond just color — fonts, density, and
 * corner-radius all shift to match the theme's personality.
 *
 * Theme names must stay in sync with the backend's
 * `_BUILTIN_DASHBOARD_THEMES` list in `hermes_cli/web_server.py`.
 *
 * Presets that also ship on the desktop (midnight, ember, mono, cyberpunk,
 * midnight-purple, hacker, synthwave, aurora, forest)
 * take their colours from `@hermes/shared` `THEME_PRESET_PALETTES` so both
 * surfaces render one palette; only typography/layout/overrides live here.
 */

// ---------------------------------------------------------------------------
// Shared typography / layout presets
// ---------------------------------------------------------------------------

/** Default system stack — neutral, safe fallback for every platform. */
const SYSTEM_SANS =
  'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
const SYSTEM_MONO =
  'ui-monospace, "SF Mono", "Cascadia Mono", Menlo, Consolas, monospace';

/** Inter is loaded by index.html; the system stack is its fallback. */
const DEFAULT_TYPOGRAPHY: ThemeTypography = {
  fontSans: `"Inter", ${SYSTEM_SANS}`,
  fontDisplay: `"Plus Jakarta Sans", "Inter", ${SYSTEM_SANS}`,
  fontMono: `"JetBrains Mono", ${SYSTEM_MONO}`,
  baseSize: "15px",
  lineHeight: "1.55",
  letterSpacing: "-0.006em",
};

const DEFAULT_LAYOUT: ThemeLayout = {
  radius: "0.75rem",
  density: "comfortable",
};

/**
 * Project a shared (desktop-shaped) preset palette onto the dashboard's
 * 3-slot model. The dashboard's `midground` is its text + primary-fill
 * colour, which is the desktop's `primary`; its `warmGlow` is the brand
 * accent stroke, which is the desktop's `midground` (falling back to `ring`).
 * `foreground` stays the dashboard's invisible white overlay. Dark palettes
 * are the dashboard's home turf, so a preset shipping `darkColors` is read
 * from that side.
 */
export function webPresetFromShared(
  preset: ThemePresetPalette,
): Omit<ThemePalette, "noiseOpacity"> {
  const colors = preset.darkColors ?? preset.colors;
  const [r, g, b] = parseColor(colors.midground ?? colors.ring) ?? [255, 255, 255];
  return {
    background: { hex: colors.background, alpha: 1 },
    midground: { hex: colors.primary, alpha: 1 },
    foreground: { hex: "#ffffff", alpha: 0 },
    warmGlow: `rgba(${r}, ${g}, ${b}, 0.3)`,
  };
}

// ---------------------------------------------------------------------------
// Themes
// ---------------------------------------------------------------------------

/**
 * The accent trio `bear-skin.css` paints buttons, focus rings and the active
 * nav item with. Every theme sets its own, so a switch repaints the chrome and
 * not only the canvas. `ink` is the text colour on an accent fill.
 */
function accentCSS(accent: string, deep: string, ink: string, extra = ""): string {
  return `html:root{--bear-honey:${accent};--bear-honey-deep:${deep};--bear-on-accent:${ink};}${extra}`;
}

/** Canvas backdrop for a theme: layered gradients over the theme background. */
function canvasCSS(layers: string): string {
  return `html .bear-canvas{background:${layers},var(--background-base);}`;
}

export const defaultTheme: DashboardTheme = {
  name: "default",
  label: "Bear Honey",
  description: "Warm honey on deep umber — the canonical Bear look",
  palette: {
    background: { hex: "#110d0a", alpha: 1 },
    midground: { hex: "#f6e7d4", alpha: 1 },
    foreground: { hex: "#ffffff", alpha: 0 },
    warmGlow: "rgba(245, 165, 36, 0.35)",
    noiseOpacity: 0,
  },
  typography: DEFAULT_TYPOGRAPHY,
  layout: DEFAULT_LAYOUT,
  terminalBackground: "#0b0806",
  swatchColors: ["#110d0a", "#f6e7d4", "#f5a524"],
};

/** Same look as `defaultTheme` with a larger root size and roomier spacing. */
export const defaultLargeTheme: DashboardTheme = {
  name: "default-large",
  label: "Bear Honey (Large)",
  description: "Bear Honey with bigger fonts and roomier spacing",
  palette: defaultTheme.palette,
  typography: {
    ...DEFAULT_TYPOGRAPHY,
    baseSize: "18px",
    lineHeight: "1.65",
  },
  layout: {
    ...DEFAULT_LAYOUT,
    density: "spacious",
  },
  swatchColors: defaultTheme.swatchColors,
};

/** Black-and-white film: pure neutrals, a serif headline, a single spotlight. */
export const noirTheme: DashboardTheme = {
  name: "noir",
  label: "Noir",
  description: "Black-and-white film — pure neutrals, serif headlines, one spotlight",
  palette: {
    background: { hex: "#060606", alpha: 1 },
    midground: { hex: "#f2f2f2", alpha: 1 },
    foreground: { hex: "#ffffff", alpha: 0 },
    warmGlow: "rgba(255, 255, 255, 0.16)",
    noiseOpacity: 0,
  },
  typography: {
    ...DEFAULT_TYPOGRAPHY,
    fontDisplay: `"Playfair Display", Georgia, serif`,
    fontUrl:
      "https://fonts.googleapis.com/css2?family=Playfair+Display:wght@500;600;700&display=swap",
    letterSpacing: "-0.004em",
  },
  layout: { ...DEFAULT_LAYOUT, radius: "0.375rem" },
  terminalBackground: "#000000",
  terminalForeground: "#ececec",
  swatchColors: ["#060606", "#f2f2f2", "#8a8a8a"],
  colorOverrides: { destructive: "#e5484d", success: "#d4d4d4", warning: "#bdbdbd" },
  customCSS: accentCSS(
    "#f4f4f4",
    "#bdbdbd",
    "#0a0a0a",
    canvasCSS(
      "radial-gradient(900px 520px at 50% -12%, rgba(255,255,255,0.075), transparent 65%), radial-gradient(1400px 900px at 50% 120%, rgba(0,0,0,0.6), transparent 70%)",
    ),
  ),
};

/** Deep violet night with lavender light and amethyst glows. */
export const midnightPurpleTheme: DashboardTheme = {
  name: "midnight-purple",
  label: "Midnight Purple",
  description: "Deep violet night with lavender light and amethyst glow",
  palette: {
    ...webPresetFromShared(THEME_PRESET_PALETTES["midnight-purple"]),
    noiseOpacity: 0,
  },
  typography: {
    ...DEFAULT_TYPOGRAPHY,
    fontSans: `"Sora", ${SYSTEM_SANS}`,
    fontDisplay: `"Sora", ${SYSTEM_SANS}`,
    fontUrl: "https://fonts.googleapis.com/css2?family=Sora:wght@400;500;600;700&display=swap",
    letterSpacing: "-0.01em",
  },
  layout: { ...DEFAULT_LAYOUT, radius: "0.875rem" },
  terminalBackground: "#08040f",
  terminalForeground: "#ece4ff",
  swatchColors: ["#0c0717", "#c4a1ff", "#7c3aed"],
  colorOverrides: { destructive: "#ff5c8a", success: "#5eead4", warning: "#fbbf77" },
  customCSS: accentCSS(
    "#b98cff",
    "#7c3aed",
    "#12081f",
    canvasCSS(
      "radial-gradient(1000px 560px at 88% -14%, rgba(169,112,255,0.20), transparent 62%), radial-gradient(800px 520px at -8% 108%, rgba(236,72,153,0.10), transparent 60%)",
    ),
  ),
};

/** A phosphor terminal: green on black, monospace everything, faint scanlines. */
export const hackerTheme: DashboardTheme = {
  name: "hacker",
  label: "Hacker Terminal",
  description: "Phosphor green on black — monospace, scanlines, CRT glow",
  palette: {
    ...webPresetFromShared(THEME_PRESET_PALETTES.hacker),
    noiseOpacity: 0,
  },
  typography: {
    ...DEFAULT_TYPOGRAPHY,
    fontSans: `"JetBrains Mono", ${SYSTEM_MONO}`,
    fontMono: `"JetBrains Mono", ${SYSTEM_MONO}`,
    fontDisplay: `"VT323", "JetBrains Mono", ${SYSTEM_MONO}`,
    fontUrl:
      "https://fonts.googleapis.com/css2?family=VT323&family=JetBrains+Mono:wght@400;500;700&display=swap",
    baseSize: "14px",
    letterSpacing: "0",
  },
  layout: { radius: "0.125rem", density: "compact" },
  terminalBackground: "#010402",
  terminalForeground: "#7dffa6",
  swatchColors: ["#020604", "#39ff7a", "#0d2414"],
  colorOverrides: { success: "#39ff7a", warning: "#ffd23f", destructive: "#ff4d4d" },
  customCSS: accentCSS(
    "#39ff7a",
    "#00c853",
    "#001a08",
    canvasCSS(
      "radial-gradient(1200px 700px at 50% -20%, rgba(57,255,122,0.10), transparent 60%)",
    ) +
      // CRT: scanlines over everything, a soft glow on headings and the accent.
      "html body::after{content:'';position:fixed;inset:0;pointer-events:none;z-index:2147483646;" +
      "background:repeating-linear-gradient(to bottom,rgba(0,0,0,0) 0,rgba(0,0,0,0) 2px,rgba(0,0,0,0.18) 3px);" +
      "mix-blend-mode:multiply;}" +
      "html h1,html h2,html h3{font-size:1.25em;letter-spacing:0.02em;text-shadow:0 0 8px rgba(57,255,122,0.45);}" +
      "html ::selection{background:#39ff7a;color:#001a08;}",
  ),
};

/** 1984 at sunset: hot pink, electric cyan, a horizon grid under the page. */
export const synthwaveTheme: DashboardTheme = {
  name: "synthwave",
  label: "Synthwave",
  description: "Neon sunset — hot pink, electric cyan and a retro horizon grid",
  palette: {
    ...webPresetFromShared(THEME_PRESET_PALETTES.synthwave),
    noiseOpacity: 0,
  },
  typography: {
    ...DEFAULT_TYPOGRAPHY,
    fontSans: `"Space Grotesk", ${SYSTEM_SANS}`,
    fontDisplay: `"Orbitron", "Space Grotesk", ${SYSTEM_SANS}`,
    fontUrl:
      "https://fonts.googleapis.com/css2?family=Orbitron:wght@500;700&family=Space+Grotesk:wght@400;500;600;700&display=swap",
  },
  layout: { ...DEFAULT_LAYOUT, radius: "0.625rem" },
  terminalBackground: "#0d061b",
  terminalForeground: "#fbe8ff",
  swatchColors: ["#120a24", "#ff7ad9", "#2de2ff"],
  colorOverrides: { destructive: "#ff4f6d", success: "#2de2ff", warning: "#ffcc4d" },
  customCSS: accentCSS(
    "#ff5fd2",
    "#a855f7",
    "#1a0420",
    canvasCSS(
      "radial-gradient(700px 260px at 50% 100%, rgba(255,95,210,0.22), transparent 70%), " +
        "linear-gradient(to bottom, transparent 62%, rgba(45,226,255,0.05) 62%, transparent 100%), " +
        "repeating-linear-gradient(to right, rgba(45,226,255,0.06) 0 1px, transparent 1px 72px)",
    ) +
      "html h1,html h2,html h3{letter-spacing:0.03em;text-shadow:0 0 12px rgba(255,95,210,0.35);}",
  ),
};

/** Northern lights: teal and violet ribbons over a deep arctic night. */
export const auroraTheme: DashboardTheme = {
  name: "aurora",
  label: "Aurora",
  description: "Northern lights — teal and violet ribbons over an arctic night",
  palette: {
    ...webPresetFromShared(THEME_PRESET_PALETTES.aurora),
    noiseOpacity: 0,
  },
  typography: {
    ...DEFAULT_TYPOGRAPHY,
    fontSans: `"Manrope", ${SYSTEM_SANS}`,
    fontDisplay: `"Manrope", ${SYSTEM_SANS}`,
    fontUrl: "https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap",
  },
  layout: { ...DEFAULT_LAYOUT, radius: "1rem" },
  terminalBackground: "#041016",
  terminalForeground: "#def7f3",
  swatchColors: ["#06141a", "#6ff5cf", "#8f7cff"],
  colorOverrides: { destructive: "#ff6b81", success: "#6ff5cf", warning: "#ffd27a" },
  customCSS: accentCSS(
    "#5ef2c8",
    "#22b8cf",
    "#03201a",
    canvasCSS(
      "radial-gradient(900px 380px at 18% -8%, rgba(94,242,200,0.16), transparent 65%), " +
        "radial-gradient(900px 420px at 78% -4%, rgba(143,124,255,0.18), transparent 62%), " +
        "radial-gradient(700px 500px at 50% 115%, rgba(34,184,207,0.08), transparent 60%)",
    ),
  ),
};

/** Pine shade and moss with a warm lantern accent. */
export const forestTheme: DashboardTheme = {
  name: "forest",
  label: "Forest",
  description: "Pine shade and soft moss with a warm lantern glow",
  palette: {
    ...webPresetFromShared(THEME_PRESET_PALETTES.forest),
    noiseOpacity: 0,
  },
  typography: {
    ...DEFAULT_TYPOGRAPHY,
    fontSans: `"Nunito Sans", ${SYSTEM_SANS}`,
    fontDisplay: `"Fraunces", Georgia, serif`,
    fontUrl:
      "https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600&family=Nunito+Sans:wght@400;600;700&display=swap",
  },
  layout: { ...DEFAULT_LAYOUT, radius: "0.875rem" },
  terminalBackground: "#08100b",
  terminalForeground: "#e3eedd",
  swatchColors: ["#0b130e", "#c2e69a", "#d9b56a"],
  colorOverrides: { destructive: "#e36a5a", success: "#a3d977", warning: "#e8b45a" },
  customCSS: accentCSS(
    "#d9b56a",
    "#b7832f",
    "#1a1206",
    canvasCSS(
      "radial-gradient(1000px 560px at 85% -12%, rgba(217,181,106,0.10), transparent 62%), radial-gradient(900px 600px at -10% 110%, rgba(163,217,119,0.08), transparent 60%)",
    ),
  ),
};

/** Light mode: warm paper, umber ink, honey accents. */
export const daylightTheme: DashboardTheme = {
  name: "daylight",
  label: "Daylight",
  description: "Light mode — warm paper, umber ink and honey accents",
  palette: {
    background: { hex: "#f7f3ee", alpha: 1 },
    midground: { hex: "#2a1d12", alpha: 1 },
    foreground: { hex: "#170d02", alpha: 0 },
    warmGlow: "rgba(224, 118, 26, 0.14)",
    noiseOpacity: 0,
  },
  typography: DEFAULT_TYPOGRAPHY,
  layout: DEFAULT_LAYOUT,
  terminalBackground: "#fbf8f4",
  terminalForeground: "#2a1d12",
  seriesColors: {
    inputTokenAccent: "#2a1d12",
    outputTokenAccent: "#e0761a",
  },
  swatchColors: ["#f7f3ee", "#2a1d12", "#f5a524"],
  customCSS: accentCSS(
    "#f5a524",
    "#e0761a",
    "#1a120b",
    canvasCSS(
      "radial-gradient(1100px 560px at 85% -10%, rgba(245,165,36,0.14), transparent 60%)",
    ) + "html{--bear-shadow:0 1px 0 rgba(255,255,255,0.6) inset,0 8px 24px rgba(42,29,18,0.08);}",
  ),
};

export const midnightTheme: DashboardTheme = {
  name: "midnight",
  label: "Midnight",
  description: "Deep blue-violet with cool accents",
  palette: {
    ...webPresetFromShared(THEME_PRESET_PALETTES.midnight),
    noiseOpacity: 0,
  },
  typography: DEFAULT_TYPOGRAPHY,
  layout: DEFAULT_LAYOUT,
  customCSS: accentCSS(
    "#8ea8ff",
    "#5b6cf0",
    "#0a0d24",
    canvasCSS("radial-gradient(1000px 560px at 85% -12%, rgba(120,140,255,0.14), transparent 62%)"),
  ),
};

export const emberTheme: DashboardTheme = {
  name: "ember",
  label: "Ember",
  description: "Warm crimson and bronze — forge vibes",
  palette: {
    ...webPresetFromShared(THEME_PRESET_PALETTES.ember),
    noiseOpacity: 0,
  },
  typography: {
    ...DEFAULT_TYPOGRAPHY,
    fontSans: `"Spectral", Georgia, "Times New Roman", serif`,
    fontDisplay: `"Spectral", Georgia, "Times New Roman", serif`,
    fontMono: `"IBM Plex Mono", ${SYSTEM_MONO}`,
    fontUrl:
      "https://fonts.googleapis.com/css2?family=Spectral:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500;700&display=swap",
  },
  layout: {
    ...DEFAULT_LAYOUT,
    radius: "0.375rem",
  },
  colorOverrides: {
    destructive: "#c92d0f",
    warning: "#f97316",
  },
  customCSS: accentCSS(
    "#f97316",
    "#c2410c",
    "#160800",
    canvasCSS("radial-gradient(900px 520px at 50% 115%, rgba(249,115,22,0.16), transparent 62%)"),
  ),
};

export const monoTheme: DashboardTheme = {
  name: "mono",
  label: "Mono",
  description: "Clean grayscale — minimal and focused",
  palette: {
    ...webPresetFromShared(THEME_PRESET_PALETTES.mono),
    noiseOpacity: 0,
  },
  typography: {
    ...DEFAULT_TYPOGRAPHY,
    fontSans: `"IBM Plex Sans", ${SYSTEM_SANS}`,
    fontDisplay: `"IBM Plex Sans", ${SYSTEM_SANS}`,
    fontMono: `"IBM Plex Mono", ${SYSTEM_MONO}`,
    fontUrl:
      "https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&display=swap",
  },
  layout: {
    ...DEFAULT_LAYOUT,
    radius: "0.25rem",
  },
  customCSS: accentCSS("#eaeaea", "#a3a3a3", "#0e0e0e"),
};

export const cyberpunkTheme: DashboardTheme = {
  name: "cyberpunk",
  label: "Cyberpunk",
  description: "Neon green on black — matrix terminal",
  palette: {
    ...webPresetFromShared(THEME_PRESET_PALETTES.cyberpunk),
    noiseOpacity: 0,
  },
  typography: {
    ...DEFAULT_TYPOGRAPHY,
    fontSans: `"Share Tech Mono", "JetBrains Mono", ${SYSTEM_MONO}`,
    fontDisplay: `"Share Tech Mono", "JetBrains Mono", ${SYSTEM_MONO}`,
    fontMono: `"Share Tech Mono", "JetBrains Mono", ${SYSTEM_MONO}`,
    fontUrl:
      "https://fonts.googleapis.com/css2?family=Share+Tech+Mono&family=JetBrains+Mono:wght@400;700&display=swap",
  },
  layout: {
    ...DEFAULT_LAYOUT,
    radius: "0",
  },
  colorOverrides: {
    success: "#00ff88",
    warning: "#ffd700",
    destructive: "#ff0055",
  },
  customCSS: accentCSS("#00ff41", "#00b32d", "#000a00"),
};

export const roseTheme: DashboardTheme = {
  name: "rose",
  label: "Rosé",
  description: "Soft pink and warm ivory — easy on the eyes",
  palette: {
    background: { hex: "#1a0f15", alpha: 1 },
    midground: { hex: "#ffd4e1", alpha: 1 },
    foreground: { hex: "#ffffff", alpha: 0 },
    warmGlow: "rgba(249, 168, 212, 0.3)",
    noiseOpacity: 0,
  },
  typography: {
    ...DEFAULT_TYPOGRAPHY,
    fontSans: `"DM Sans", ${SYSTEM_SANS}`,
    fontDisplay: `"Fraunces", Georgia, serif`,
    fontMono: `"DM Mono", ${SYSTEM_MONO}`,
    fontUrl:
      "https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600&family=DM+Sans:wght@400;500;600&family=DM+Mono:wght@400;500&display=swap",
  },
  layout: {
    ...DEFAULT_LAYOUT,
    radius: "1rem",
  },
  customCSS: accentCSS(
    "#f9a8d4",
    "#ec4899",
    "#2a0d1c",
    canvasCSS("radial-gradient(1000px 560px at 85% -12%, rgba(249,168,212,0.14), transparent 62%)"),
  ),
};

/** Order is the picker's order: Bear first, then the showcase themes, then the classics. */
export const BUILTIN_THEMES: Record<string, DashboardTheme> = {
  default: defaultTheme,
  "default-large": defaultLargeTheme,
  daylight: daylightTheme,
  noir: noirTheme,
  "midnight-purple": midnightPurpleTheme,
  hacker: hackerTheme,
  synthwave: synthwaveTheme,
  aurora: auroraTheme,
  forest: forestTheme,
  midnight: midnightTheme,
  ember: emberTheme,
  mono: monoTheme,
  cyberpunk: cyberpunkTheme,
  rose: roseTheme,
};

