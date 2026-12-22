import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { DEFAULT_CATEGORY_ICON_SETTINGS, type CategoryIconSettings } from "@/lib/category-icons";

const FILE_PATH = path.join(process.cwd(), "lib/category-icon-settings.json");

const HEX = /^#[0-9a-fA-F]{6}$/;
const hexOr = (val: unknown, fallback: string) => (typeof val === "string" && HEX.test(val.trim()) ? val.trim().toLowerCase() : fallback);
const clamp = (val: unknown, min: number, max: number, fallback: number) => {
  const n = Number(val);
  return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
};

export async function GET() {
  try {
    const raw = await readFile(FILE_PATH, "utf8");
    const parsed = JSON.parse(raw) as Partial<CategoryIconSettings>;
    return Response.json({ ...DEFAULT_CATEGORY_ICON_SETTINGS, ...parsed });
  } catch {
    return Response.json(DEFAULT_CATEGORY_ICON_SETTINGS);
  }
}

export async function POST(request: Request) {
  if (process.env.NODE_ENV !== "development") {
    return Response.json({ error: "Category icon tuning is only writable in development." }, { status: 403 });
  }
  const body = (await request.json()) as Partial<CategoryIconSettings>;
  const d = DEFAULT_CATEGORY_ICON_SETTINGS;
  const next: CategoryIconSettings = {
    bgColor: hexOr(body.bgColor, d.bgColor),
    bgTransparent: typeof body.bgTransparent === "boolean" ? body.bgTransparent : d.bgTransparent,
    inkColor: hexOr(body.inkColor, d.inkColor),
    borderColor: hexOr(body.borderColor, d.borderColor),
    activeBgColor: hexOr(body.activeBgColor, d.activeBgColor),
    activeBgTransparent: typeof body.activeBgTransparent === "boolean" ? body.activeBgTransparent : d.activeBgTransparent,
    activeInkColor: hexOr(body.activeInkColor, d.activeInkColor),
    activeBorderColor: hexOr(body.activeBorderColor, d.activeBorderColor),
    sizePx: clamp(body.sizePx, 28, 68, d.sizePx),
    iconScalePct: clamp(body.iconScalePct, 55, 120, d.iconScalePct),
    borderWidthPx: clamp(body.borderWidthPx, 0, 4, d.borderWidthPx),
    radiusPct: clamp(body.radiusPct, 0, 50, d.radiusPct),
  };

  await writeFile(FILE_PATH, JSON.stringify(next, null, 2) + "\n", "utf8");
  return Response.json({ ok: true, settings: next });
}

