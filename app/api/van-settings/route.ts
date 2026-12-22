import { writeFile } from "node:fs/promises";
import path from "node:path";
import { sanitizeVanSettings, vanSettings } from "@/lib/van-settings";

/** Saves delivery van cutout size and shadow settings to lib/van-settings.json. Development only. */
export async function POST(request: Request) {
  if (process.env.NODE_ENV !== "development") return new Response("Not found", { status: 404 });

  const body = await request.json();
  const next = sanitizeVanSettings(body, vanSettings);
  await writeFile(path.join(process.cwd(), "lib/van-settings.json"), JSON.stringify(next, null, 2) + "\n");
  return Response.json(next);
}

