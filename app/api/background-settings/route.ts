import { writeFile } from "node:fs/promises";
import path from "node:path";
import {
  backgroundSettings,
  normalizePathname,
  sanitizeNavShadow,
  sanitizePalette,
  type BackgroundPalette,
  type BackgroundSettings,
} from "@/lib/backgrounds";

const VALID_PATH_RE = /^\/[a-z0-9/_-]*$/i;

/** Saves background colors and nav shadow settings to lib/background-settings.json. Development only. */
export async function POST(request: Request) {
  if (process.env.NODE_ENV !== "development") return new Response("Not found", { status: 404 });

  const body = (await request.json()) as Partial<BackgroundSettings>;
  const nextDefault = sanitizePalette(body.default, backgroundSettings.default);
  const nextPages: Record<string, BackgroundPalette> = {};

  if (body.pages && typeof body.pages === "object") {
    for (const [rawPath, rawPalette] of Object.entries(body.pages)) {
      const cleanPath = normalizePathname(rawPath);
      if (!VALID_PATH_RE.test(cleanPath)) continue;
      nextPages[cleanPath] = sanitizePalette(rawPalette, nextDefault);
    }
  }

  const nextNavShadow = sanitizeNavShadow(body.navShadow, backgroundSettings.navShadow);
  const next: BackgroundSettings = { default: nextDefault, pages: nextPages, navShadow: nextNavShadow };
  await writeFile(path.join(process.cwd(), "lib/background-settings.json"), JSON.stringify(next, null, 2) + "\n");
  return Response.json(next);
}

