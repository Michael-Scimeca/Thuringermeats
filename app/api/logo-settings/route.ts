import { writeFile } from "node:fs/promises";
import path from "node:path";
import { alignOptions, ornamentOptions, logoControls, logoSettings, type LogoSettings } from "@/lib/logo-lockup";

/** Saves the logo panel's numbers to lib/logo-settings.json. Development only. */
export async function POST(request: Request) {
  if (process.env.NODE_ENV !== "development") return new Response("Not found", { status: 404 });
  const body = (await request.json()) as Partial<Record<keyof LogoSettings, unknown>>;
  const next: LogoSettings = { ...logoSettings };
  for (const c of logoControls.flatMap((g) => g.items)) {
    const v = Number(body[c.key]);
    if (Number.isFinite(v)) (next[c.key] as number) = Math.min(c.max, Math.max(c.min, v));
  }
  if (alignOptions.some((o) => o.value === body.align)) next.align = body.align as string;
  if (ornamentOptions.some((o) => o.value === body.ornament)) next.ornament = body.ornament as string;
  await writeFile(path.join(process.cwd(), "lib/logo-settings.json"), JSON.stringify(next, null, 2) + "\n");
  return Response.json(next);
}
