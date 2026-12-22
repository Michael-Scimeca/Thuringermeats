import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { revalidatePath } from "next/cache";
import { DEFAULT_SEO, type SeoSettings } from "@/lib/seo-settings";
import { requireOperator } from "@/lib/server/admin/session";

const FILE = path.join(process.cwd(), "lib", "seo-settings.json");

async function readSeoFile(): Promise<SeoSettings> {
  try {
    const raw = await readFile(FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<SeoSettings>;
    return {
      ...DEFAULT_SEO,
      ...parsed,
      seoKeywords: Array.isArray(parsed.seoKeywords) ? parsed.seoKeywords : DEFAULT_SEO.seoKeywords,
    };
  } catch {
    return DEFAULT_SEO;
  }
}

export async function GET() {
  const gate = await requireOperator("workQueue");
  if ("response" in gate) return gate.response;
  const data = await readSeoFile();
  return Response.json(data, { headers: { "Cache-Control": "no-store" } });
}

export async function PUT(request: Request) {
  const gate = await requireOperator("workQueue");
  if ("response" in gate) return gate.response;

  try {
    const body = (await request.json()) as Omit<Partial<SeoSettings>, "seoKeywords"> & {
      seoKeywords?: string[] | string;
    };
    const current = await readSeoFile();

    const seoKeywords = Array.isArray(body.seoKeywords)
      ? body.seoKeywords.map((k: string) => k.trim()).filter(Boolean)
      : typeof body.seoKeywords === "string"
        ? body.seoKeywords
            .split(",")
            .map((k: string) => k.trim())
            .filter(Boolean)
        : current.seoKeywords;

    const next: SeoSettings = {
      seoTitle: (body.seoTitle ?? current.seoTitle).trim().slice(0, 120) || DEFAULT_SEO.seoTitle,
      seoDescription: (body.seoDescription ?? current.seoDescription).trim().slice(0, 320) || DEFAULT_SEO.seoDescription,
      ogTitle: (body.ogTitle ?? current.ogTitle).trim().slice(0, 120) || DEFAULT_SEO.ogTitle,
      ogDescription: (body.ogDescription ?? current.ogDescription).trim().slice(0, 320) || DEFAULT_SEO.ogDescription,
      seoKeywords: seoKeywords.length ? seoKeywords : DEFAULT_SEO.seoKeywords,
      shopName: (body.shopName ?? current.shopName).trim().slice(0, 80) || DEFAULT_SEO.shopName,
      phone: (body.phone ?? current.phone).trim().slice(0, 40) || DEFAULT_SEO.phone,
      email: (body.email ?? current.email).trim().slice(0, 120) || DEFAULT_SEO.email,
      siteUrl: (body.siteUrl ?? current.siteUrl).trim().slice(0, 120) || DEFAULT_SEO.siteUrl,
      street: (body.street ?? current.street).trim().slice(0, 120) || DEFAULT_SEO.street,
      city: (body.city ?? current.city).trim().slice(0, 120) || DEFAULT_SEO.city,
      priceRange: (body.priceRange ?? current.priceRange).trim().slice(0, 8) || DEFAULT_SEO.priceRange,
      gbpPostBody: (body.gbpPostBody ?? current.gbpPostBody).trim().slice(0, 400) || DEFAULT_SEO.gbpPostBody,
      gbpPostCtaLabel: (body.gbpPostCtaLabel ?? current.gbpPostCtaLabel).trim().slice(0, 60) || DEFAULT_SEO.gbpPostCtaLabel,
      gbpPostCtaHref: (body.gbpPostCtaHref ?? current.gbpPostCtaHref).trim().slice(0, 120) || DEFAULT_SEO.gbpPostCtaHref,
    };

    await writeFile(FILE, `${JSON.stringify(next, null, 2)}\n`, "utf8");
    revalidatePath("/", "layout");

    return Response.json({ ok: true, ...next }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ ok: false, error: "Could not save SEO settings." }, { status: 500 });
  }
}
