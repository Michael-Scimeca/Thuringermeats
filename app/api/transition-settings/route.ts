import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { DEFAULT_TRANSITION_SETTINGS, type TransitionSettings } from "@/lib/transition";

const FILE_PATH = path.join(process.cwd(), "lib/transition-settings.json");

const clamp = (val: unknown, min: number, max: number, fallback: number) => {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
};

export async function GET() {
  try {
    const raw = await readFile(FILE_PATH, "utf8");
    const parsed = JSON.parse(raw) as Partial<TransitionSettings>;
    return Response.json({ ...DEFAULT_TRANSITION_SETTINGS, ...parsed });
  } catch {
    return Response.json(DEFAULT_TRANSITION_SETTINGS);
  }
}

export async function POST(request: Request) {
  if (process.env.NODE_ENV !== "development") {
    return Response.json({ error: "Transition tuning is only writable in development." }, { status: 403 });
  }
  const body = (await request.json()) as Partial<TransitionSettings>;
  const d = DEFAULT_TRANSITION_SETTINGS;
  const next: TransitionSettings = {
    enabled: typeof body.enabled === "boolean" ? body.enabled : d.enabled,
    durationMs: clamp(body.durationMs, 200, 3500, d.durationMs),
    easing: body.easing ?? d.easing,
    knifeScale: clamp(body.knifeScale, 0.3, 3.5, d.knifeScale),
    knifeRotation: clamp(body.knifeRotation, -180, 180, d.knifeRotation),
    knifeBlurPx: clamp(body.knifeBlurPx, 0, 24, d.knifeBlurPx),
    motionBlurStrength: clamp(body.motionBlurStrength, 0, 24, d.motionBlurStrength),
    oldPageBlurPx: clamp(body.oldPageBlurPx, 0, 20, d.oldPageBlurPx),
    oldPageBlurStartPct: clamp(body.oldPageBlurStartPct, 0, 95, d.oldPageBlurStartPct),
    oldPageBlurEndPct: clamp(body.oldPageBlurEndPct, 5, 100, d.oldPageBlurEndPct),
    travelAngle: clamp(body.travelAngle, -180, 180, d.travelAngle),
    originOffsetX: clamp(body.originOffsetX, -50, 50, d.originOffsetX),
    originOffsetY: clamp(body.originOffsetY, -50, 50, d.originOffsetY),
    startOffset: clamp(body.startOffset, -2.2, -0.2, d.startOffset),
    endOffset: clamp(body.endOffset, 0.2, 2.2, d.endOffset),
    maskScale: clamp(body.maskScale, 0.4, 2.2, d.maskScale),
    maskAngleOffset: clamp(body.maskAngleOffset, -45, 45, d.maskAngleOffset),
    maskOffsetPx: clamp(body.maskOffsetPx, -120, 120, d.maskOffsetPx),
    maskOffsetX: clamp(body.maskOffsetX, -240, 240, d.maskOffsetX),
    maskOffsetY: clamp(body.maskOffsetY, -240, 240, d.maskOffsetY),
    maskFeatherPx: clamp(body.maskFeatherPx, 0, 40, d.maskFeatherPx),
    shadowOpacity: clamp(body.shadowOpacity, 0, 1, d.shadowOpacity),
    shadowBlur: clamp(body.shadowBlur, 0, 80, d.shadowBlur),
    pagePerspectivePx: clamp(body.pagePerspectivePx, 400, 3000, d.pagePerspectivePx),
    oldPageStartPct: clamp(body.oldPageStartPct, 0, 95, d.oldPageStartPct),
    oldPageEndPct: clamp(body.oldPageEndPct, 5, 100, d.oldPageEndPct),
    oldPageX: clamp(body.oldPageX, -600, 600, d.oldPageX),
    oldPageY: clamp(body.oldPageY, -600, 600, d.oldPageY),
    oldPageZ: clamp(body.oldPageZ, -900, 500, d.oldPageZ),
    oldPageRotX: clamp(body.oldPageRotX, -45, 45, d.oldPageRotX),
    oldPageRotY: clamp(body.oldPageRotY, -45, 45, d.oldPageRotY),
    oldPageRotZ: clamp(body.oldPageRotZ, -45, 45, d.oldPageRotZ),
    newPageStartPct: clamp(body.newPageStartPct, 0, 95, d.newPageStartPct),
    newPageEndPct: clamp(body.newPageEndPct, 5, 100, d.newPageEndPct),
    newPageX: clamp(body.newPageX, -600, 600, d.newPageX),
    newPageY: clamp(body.newPageY, -600, 600, d.newPageY),
    newPageZ: clamp(body.newPageZ, -900, 500, d.newPageZ),
    newPageRotX: clamp(body.newPageRotX, -45, 45, d.newPageRotX),
    newPageRotY: clamp(body.newPageRotY, -45, 45, d.newPageRotY),
    newPageRotZ: clamp(body.newPageRotZ, -45, 45, d.newPageRotZ),
    showGuides: typeof body.showGuides === "boolean" ? body.showGuides : false,
  };

  await writeFile(FILE_PATH, JSON.stringify(next, null, 2) + "\n", "utf8");
  return Response.json({ ok: true, settings: next });
}
