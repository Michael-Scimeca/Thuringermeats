/**
 * Writes studio/seed.ndjson: every category and product the website has today, in the shape the
 * Sanity Studio expects. Import it with `npm run seed` inside studio/ (needs a Sanity sign-in).
 * Product ids match the website's ids (for example product.steaks-ribeye-delmonico-spencer), so
 * running it again updates the same documents instead of making copies.
 */
import { writeFileSync } from "node:fs";
import path from "node:path";
import { menu } from "../lib/order";
import { categories } from "../lib/products";
import { recipes } from "../lib/recipes";

const lines: object[] = [];
menu.forEach((c, ci) => {
  const full = categories.find((x) => x.id === c.id)!;
  lines.push({
    _id: `category.${c.id}`, _type: "category", name: c.name, slug: { _type: "slug", current: c.id },
    listTitle: full.listTitle, intro: full.intro, sitePhoto: full.photo, sitePhotoAlt: full.alt, order: (ci + 1) * 10,
  });
  c.items.forEach((i, ii) => {
    lines.push({
      _id: `product.${i.id}`, _type: "product", name: i.name,
      category: { _type: "reference", _ref: `category.${c.id}` },
      ...(i.options?.length ? { options: i.options } : {}),
      ...(i.photo ? { sitePhoto: i.photo } : {}),
      unit: c.unit, soldOut: false, hidden: false, taxCategory: "grocery", order: (ii + 1) * 10,
    });
  });
});

const key = (n: number) => `k${n.toString(36).padStart(4, "0")}`;
for (const r of recipes) {
  const d = new Date(r.date);
  lines.push({
    _id: `recipe.${r.slug}`, _type: "recipe", title: r.title, slug: { _type: "slug", current: r.slug }, hub: r.hub,
    ...(Number.isNaN(d.getTime()) ? {} : { publishedAt: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}` }),
    summary: r.summary, ...(r.intro ? { intro: r.intro } : {}), sitePhoto: r.photo.src, sitePhotoAlt: r.photo.alt,
    ingredients: r.ingredients, steps: r.steps, closing: r.closing,
    buy: r.buy.map((b, i) => ({ _key: key(i), _type: "object", product: { _type: "reference", _ref: `product.${b.id}` }, ...(b.note ? { note: b.note } : {}) })),
  });
}

const out = path.join(__dirname, "..", "studio", "seed.ndjson");
writeFileSync(out, lines.map((l) => JSON.stringify(l)).join("\n") + "\n");
console.log(`${lines.length} documents written to ${out}`);
