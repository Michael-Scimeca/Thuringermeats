import saved from "./van-settings.json";
import { normalizeHex } from "./backgrounds";

export type VanSettings = {
  widthPct: number;
  maxHeight: number;
  offsetX: number;
  offsetY: number;
  flip: boolean;
  shadowEnabled: boolean;
  shadowColor: string;
  shadowOpacity: number;
  shadowX: number;
  shadowY: number;
  shadowBlur: number;
  groundEnabled: boolean;
  groundColor: string;
  groundOpacity: number;
  groundWidth: number;
  groundHeight: number;
  groundBlur: number;
  groundY: number;
};

export const defaultVanSettings: VanSettings = {
  widthPct: 108,
  maxHeight: 480,
  offsetX: 0,
  offsetY: 0,
  flip: false,
  shadowEnabled: true,
  shadowColor: "#000000",
  shadowOpacity: 0.6,
  shadowX: 0,
  shadowY: 22,
  shadowBlur: 28,
  groundEnabled: false,
  groundColor: "#000000",
  groundOpacity: 0.55,
  groundWidth: 84,
  groundHeight: 24,
  groundBlur: 16,
  groundY: -10,
};

export const vanSettings: VanSettings = {
  ...defaultVanSettings,
  ...(saved as Partial<VanSettings>),
};

function hexToRgbString(hex: string): string {
  const clean = normalizeHex(hex, "#000000").slice(1);
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `${r} ${g} ${b}`;
}

export function vanFilterCss(s: VanSettings): string {
  if (!s.shadowEnabled || s.shadowOpacity <= 0) return "none";
  return `drop-shadow(${s.shadowX}px ${s.shadowY}px ${s.shadowBlur}px rgb(${hexToRgbString(s.shadowColor)} / ${s.shadowOpacity}))`;
}

export function vanGroundBgCss(s: VanSettings): string {
  return `radial-gradient(ellipse at center, rgb(${hexToRgbString(s.groundColor)} / ${s.groundOpacity}) 0%, rgb(${hexToRgbString(s.groundColor)} / 0) 72%)`;
}

export function sanitizeVanSettings(input: unknown, fallback: VanSettings): VanSettings {
  const obj = (input && typeof input === "object" ? input : {}) as Partial<Record<keyof VanSettings, unknown>>;
  const clamp = (val: unknown, min: number, max: number, fb: number) => {
    const n = Number(val);
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fb;
  };
  const round2 = (n: number) => Math.round(n * 100) / 100;

  return {
    widthPct: Math.round(clamp(obj.widthPct, 40, 160, fallback.widthPct)),
    maxHeight: Math.round(clamp(obj.maxHeight, 160, 760, fallback.maxHeight)),
    offsetX: Math.round(clamp(obj.offsetX, -160, 160, fallback.offsetX)),
    offsetY: Math.round(clamp(obj.offsetY, -160, 160, fallback.offsetY)),
    flip: typeof obj.flip === "boolean" ? obj.flip : fallback.flip,
    shadowEnabled: typeof obj.shadowEnabled === "boolean" ? obj.shadowEnabled : fallback.shadowEnabled,
    shadowColor: normalizeHex(obj.shadowColor, fallback.shadowColor),
    shadowOpacity: round2(clamp(obj.shadowOpacity, 0, 1, fallback.shadowOpacity)),
    shadowX: Math.round(clamp(obj.shadowX, -50, 50, fallback.shadowX)),
    shadowY: Math.round(clamp(obj.shadowY, -30, 80, fallback.shadowY)),
    shadowBlur: Math.round(clamp(obj.shadowBlur, 0, 100, fallback.shadowBlur)),
    groundEnabled: typeof obj.groundEnabled === "boolean" ? obj.groundEnabled : fallback.groundEnabled,
    groundColor: normalizeHex(obj.groundColor, fallback.groundColor),
    groundOpacity: round2(clamp(obj.groundOpacity, 0, 1, fallback.groundOpacity)),
    groundWidth: Math.round(clamp(obj.groundWidth, 30, 120, fallback.groundWidth)),
    groundHeight: Math.round(clamp(obj.groundHeight, 6, 80, fallback.groundHeight)),
    groundBlur: Math.round(clamp(obj.groundBlur, 0, 60, fallback.groundBlur)),
    groundY: Math.round(clamp(obj.groundY, -50, 50, fallback.groundY)),
  };
}
