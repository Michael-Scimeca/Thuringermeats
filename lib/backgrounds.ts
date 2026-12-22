import type { CSSProperties } from "react";
import saved from "./background-settings.json";

export type ThemeMode = "dark" | "light";

export type BackgroundPalette = {
  theme: ThemeMode;
  surface: string;
  surfaceRaised: string;
  header: string;
  footer: string;
  line: string;
  borderAccent: string;
  inputInk: string;
  inputPlaceholder: string;
};

export type NavShadow = {
  enabled: boolean;
  color: string;
  opacity: number;
  y: number;
  blur: number;
  spread: number;
};

export type BackgroundSettings = {
  default: BackgroundPalette;
  pages: Record<string, BackgroundPalette>;
  navShadow: NavShadow;
};

export const defaultNavShadow: NavShadow = {
  enabled: true,
  color: "#000000",
  opacity: 0.45,
  y: 8,
  blur: 24,
  spread: 0,
};

export const backgroundSettings: BackgroundSettings = {
  default: {
    line: "#3a3d58",
    borderAccent: "#c9962e",
    inputInk: saved.default?.theme === "light" ? "#1e2033" : "#f3ebdd",
    inputPlaceholder: saved.default?.theme === "light" ? "#6e6a62" : "#9ca3b8",
    ...(saved.default as Partial<BackgroundPalette>),
  } as BackgroundPalette,
  pages: Object.fromEntries(
    Object.entries((saved.pages ?? {}) as Record<string, Partial<BackgroundPalette>>).map(([k, v]) => [
      k,
      {
        line: v.theme === "light" ? "#cdbfa6" : "#3a3d58",
        borderAccent: "#c9962e",
        inputInk: v.theme === "light" ? "#1e2033" : "#f3ebdd",
        inputPlaceholder: v.theme === "light" ? "#6e6a62" : "#9ca3b8",
        ...v,
      } as BackgroundPalette,
    ]),
  ),
  navShadow: { ...defaultNavShadow, ...((saved as Partial<BackgroundSettings>).navShadow ?? {}) },
};

export type BackgroundColorKey = Exclude<keyof BackgroundPalette, "theme">;

export const backgroundFields: { key: BackgroundColorKey; label: string; hint: string }[] = [
  { key: "surface", label: "Page", hint: "Main background" },
  { key: "surfaceRaised", label: "Cards", hint: "Cards, tiles & inputs" },
  { key: "header", label: "Header", hint: "Top navigation bar" },
  { key: "footer", label: "Footer", hint: "Bottom footer bar" },
  { key: "line", label: "Borders", hint: "Cards, inputs & dividers" },
  { key: "borderAccent", label: "Accent borders", hint: "Featured boxes & buttons" },
  { key: "inputInk", label: "Input text", hint: "Typed text inside inputs" },
  { key: "inputPlaceholder", label: "Placeholder", hint: "Hint text inside inputs" },
];

export const backgroundPresets: { name: string; palette: BackgroundPalette }[] = [
  {
    name: "Midnight",
    palette: { theme: "dark", surface: "#1e2033", surfaceRaised: "#272a42", header: "#1e2033", footer: "#14162a", line: "#3a3d58", borderAccent: "#c9962e", inputInk: "#f3ebdd", inputPlaceholder: "#9ca3b8" },
  },
  {
    name: "Cream",
    palette: { theme: "light", surface: "#f3ebdd", surfaceRaised: "#fbf6ec", header: "#1e2033", footer: "#14162a", line: "#cdbfa6", borderAccent: "#c9962e", inputInk: "#1e2033", inputPlaceholder: "#6e6a62" },
  },
  {
    name: "All Cream",
    palette: { theme: "light", surface: "#f3ebdd", surfaceRaised: "#fbf6ec", header: "#e8dcc6", footer: "#e8dcc6", line: "#cdbfa6", borderAccent: "#c9962e", inputInk: "#1e2033", inputPlaceholder: "#6e6a62" },
  },
  {
    name: "Warm White",
    palette: { theme: "light", surface: "#faf7f2", surfaceRaised: "#ffffff", header: "#1e2033", footer: "#14162a", line: "#dcd3c2", borderAccent: "#c9962e", inputInk: "#1e2033", inputPlaceholder: "#6e6a62" },
  },
  {
    name: "Deep Navy",
    palette: { theme: "dark", surface: "#14162a", surfaceRaised: "#1b1e36", header: "#14162a", footer: "#14162a", line: "#2e3354", borderAccent: "#c9962e", inputInk: "#f3ebdd", inputPlaceholder: "#9ca3b8" },
  },
  {
    name: "Charcoal",
    palette: { theme: "dark", surface: "#1c1d21", surfaceRaised: "#26282e", header: "#1c1d21", footer: "#131417", line: "#3b3e47", borderAccent: "#c9962e", inputInk: "#f3ebdd", inputPlaceholder: "#9ea2b0" },
  },
  {
    name: "Oxblood",
    palette: { theme: "dark", surface: "#261618", surfaceRaised: "#331f22", header: "#1e2033", footer: "#14162a", line: "#4c3236", borderAccent: "#c9962e", inputInk: "#f3ebdd", inputPlaceholder: "#b59da0" },
  },
  {
    name: "Forest",
    palette: { theme: "dark", surface: "#16231e", surfaceRaised: "#20322b", header: "#16231e", footer: "#0f1915", line: "#334b41", borderAccent: "#c9962e", inputInk: "#f3ebdd", inputPlaceholder: "#99ada4" },
  },
];

export const sitePages: { path: string; label: string }[] = [
  { path: "/", label: "Home" },
  { path: "/order", label: "Order" },
  { path: "/order/complete", label: "Complete order" },
  { path: "/account", label: "Customer account" },
  { path: "/admin", label: "Shop admin" },
  { path: "/delivery", label: "Delivery" },
  { path: "/specials", label: "Weekly Specials" },
  { path: "/gift-certificates", label: "Gift Certificates" },
  { path: "/cut-guide", label: "Cut Guide" },
  { path: "/recipes", label: "Recipes" },
  { path: "/faq", label: "FAQ" },
  { path: "/careers", label: "Careers" },
  { path: "/contact", label: "Contact" },
  { path: "/privacy", label: "Privacy Policy" },
  { path: "/terms", label: "Terms of Service" },
  { path: "/order-policy", label: "Order & Allergen Policy" },
  { path: "/accessibility", label: "Accessibility" },
  { path: "/design-system", label: "Design system" },
  { path: "/logos", label: "Logos" },
  { path: "/engravings", label: "Wood engravings" },
  { path: "/shortlist", label: "Shortlist" },
];

const HEX_RE = /^#[0-9a-f]{6}$/i;

export function normalizeHex(value: unknown, fallback: string): string {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  const withHash = trimmed.startsWith("#") ? trimmed : `#${trimmed}`;
  if (/^#[0-9a-f]{3}$/i.test(withHash)) {
    const [, r, g, b] = withHash;
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  return HEX_RE.test(withHash) ? withHash.toLowerCase() : fallback;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = normalizeHex(hex, "#1e2033").slice(1);
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
  return `#${clamp(r)}${clamp(g)}${clamp(b)}`;
}

function mixHex(a: string, b: string, amount: number): string {
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  return rgbToHex(ar + (br - ar) * amount, ag + (bg - ag) * amount, ab + (bb - ab) * amount);
}

/** WCAG relative luminance, 0 (black) to 1 (white). */
export function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function isLightHex(hex: string): boolean {
  return luminance(hex) > 0.36;
}

/** Derive harmonious card, border, and input text shades from a page background color. */
export function deriveSurfaceShades(
  surfaceHex: string,
): Pick<BackgroundPalette, "theme" | "surfaceRaised" | "line" | "inputInk" | "inputPlaceholder"> {
  const light = isLightHex(surfaceHex);
  if (light) {
    return {
      theme: "light",
      surfaceRaised: mixHex(surfaceHex, "#ffffff", 0.55),
      line: mixHex(surfaceHex, "#1e2033", 0.18),
      inputInk: "#1e2033",
      inputPlaceholder: "#6e6a62",
    };
  }
  return {
    theme: "dark",
    surfaceRaised: mixHex(surfaceHex, "#ffffff", 0.06),
    line: mixHex(surfaceHex, "#ffffff", 0.16),
    inputInk: "#f3ebdd",
    inputPlaceholder: "#9ca3b8",
  };
}

export function normalizePathname(pathname: string): string {
  if (!pathname || pathname === "/") return "/";
  return pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
}

export function resolvePageBackground(settings: BackgroundSettings, pathname: string): BackgroundPalette {
  const key = normalizePathname(pathname);
  return settings.pages[key] ?? settings.default;
}

export function navShadowCss(s: NavShadow): string {
  if (!s.enabled || s.opacity <= 0) return "none";
  const [r, g, b] = hexToRgb(s.color);
  const alpha = Math.max(0, Math.min(1, s.opacity));
  return `0 ${s.y}px ${s.blur}px ${s.spread}px rgb(${r} ${g} ${b} / ${alpha})`;
}

export function backgroundVars(p: BackgroundPalette, navShadow?: NavShadow): Record<string, string> {
  const lightHeader = isLightHex(p.header);
  const lightFooter = isLightHex(p.footer);
  return {
    "--surface": p.surface,
    "--surface-deep": p.surface,
    "--surface-raised": p.surfaceRaised,
    "--header-bg": p.header,
    "--header-ink": lightHeader ? "#1e2033" : "#f3ebdd",
    "--header-muted": lightHeader ? "rgb(30 32 51 / 0.75)" : "rgb(243 235 221 / 0.75)",
    "--header-accent": lightHeader ? "#7e5a12" : "#e2b85a",
    "--header-line": lightHeader ? "rgb(30 32 51 / 0.2)" : "rgb(255 255 255 / 0.25)",
    "--footer-bg": p.footer,
    "--footer-ink": lightFooter ? "#1e2033" : "#f3ebdd",
    "--footer-accent": lightFooter ? "#7e5a12" : "#e2b85a",
    "--line": p.line,
    "--border-accent": p.borderAccent,
    "--input-ink": p.inputInk,
    "--input-placeholder": p.inputPlaceholder,
    ...(navShadow ? { "--nav-shadow": navShadowCss(navShadow) } : {}),
  };
}

export function backgroundStyle(p: BackgroundPalette, navShadow?: NavShadow): CSSProperties {
  return backgroundVars(p, navShadow) as CSSProperties;
}

export function sanitizeNavShadow(input: unknown, fallback: NavShadow): NavShadow {
  const obj = (input && typeof input === "object" ? input : {}) as Partial<Record<keyof NavShadow, unknown>>;
  const clamp = (val: unknown, min: number, max: number, fb: number) => {
    const n = Number(val);
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fb;
  };
  return {
    enabled: typeof obj.enabled === "boolean" ? obj.enabled : fallback.enabled,
    color: normalizeHex(obj.color, fallback.color),
    opacity: Math.round(clamp(obj.opacity, 0, 1, fallback.opacity) * 100) / 100,
    y: Math.round(clamp(obj.y, 0, 40, fallback.y)),
    blur: Math.round(clamp(obj.blur, 0, 80, fallback.blur)),
    spread: Math.round(clamp(obj.spread, -20, 30, fallback.spread)),
  };
}

export function sanitizePalette(input: unknown, fallback: BackgroundPalette): BackgroundPalette {
  const obj = (input && typeof input === "object" ? input : {}) as Partial<Record<keyof BackgroundPalette, unknown>>;
  const surface = normalizeHex(obj.surface, fallback.surface);
  const theme: ThemeMode = obj.theme === "light" || obj.theme === "dark" ? obj.theme : isLightHex(surface) ? "light" : "dark";
  return {
    theme,
    surface,
    surfaceRaised: normalizeHex(obj.surfaceRaised, fallback.surfaceRaised),
    header: normalizeHex(obj.header, fallback.header),
    footer: normalizeHex(obj.footer, fallback.footer),
    line: normalizeHex(obj.line, fallback.line),
    borderAccent: normalizeHex(obj.borderAccent, fallback.borderAccent),
    inputInk: normalizeHex(obj.inputInk, fallback.inputInk),
    inputPlaceholder: normalizeHex(obj.inputPlaceholder, fallback.inputPlaceholder),
  };
}

