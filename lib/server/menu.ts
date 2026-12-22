import "server-only";
import { cacheLife } from "next/cache";
import { getItemPrice, menu as localMenu, orderUnits } from "../order";

export const sanity = {
  projectId: process.env.SANITY_PROJECT_ID ?? "s0ah0y1c",
  dataset: process.env.SANITY_DATASET ?? "production",
  apiVersion: "2025-08-15",
};

/** Runs a read-only query against Sanity. A private dataset needs SANITY_READ_TOKEN; a public one doesn't. */
export async function sanityQuery<T>(query: string): Promise<T> {
  const url = `https://${sanity.projectId}.api.sanity.io/v${sanity.apiVersion}/data/query/${sanity.dataset}?perspective=published&query=${encodeURIComponent(query)}`;
  const token = process.env.SANITY_READ_TOKEN;
  const res = await fetch(url, { headers: token ? { Authorization: `Bearer ${token}` } : undefined });
  if (!res.ok) throw new Error(`Sanity answered ${res.status}`);
  return ((await res.json()) as { result: T }).result;
}

export type MenuItem = {
  id: string; name: string; options?: string[]; photo?: string; category: string;
  /** Dollars per pound or each (Sanity price when set, or realistic butcher placeholder). */
  price: number;
  /** Cents per pound or each; missing when the shop hasn't set a price. */
  priceCents?: number; soldOut?: boolean; averageWeightLb?: number;
};
export type MenuCategory = { id: string; name: string; photo: string; unit: "lb" | "each"; hint: string; items: MenuItem[] };

type Row = {
  id: string; name: string; sitePhoto?: string;
  items: { _id: string; name: string; options?: string[]; sitePhoto?: string; unit?: "lb" | "each"; price?: number; soldOut?: boolean; averageWeightLb?: number }[];
};

const MENU_QUERY = `*[_type == "category"] | order(order asc) {
  "id": slug.current, name, sitePhoto,
  "items": *[_type == "product" && references(^._id) && hidden != true] | order(order asc) { _id, name, options, sitePhoto, unit, price, soldOut, averageWeightLb }
}`;

/**
 * The menu the shop edits in Sanity (studio/). Falls back to the menu in lib/products.ts when Sanity
 * can't be read or is empty, so the order page never comes up blank.
 */
export async function getMenu(): Promise<{ menu: MenuCategory[]; source: "sanity" | "local" }> {
  "use cache";
  cacheLife("minutes");
  try {
    const rows = await sanityQuery<Row[]>(MENU_QUERY);
    const menu = rows
      .map((c): MenuCategory => {
        const units = orderUnits[c.id] ?? { unit: "each" as const, hint: "Each." };
        return {
          id: c.id, name: c.name, photo: c.sitePhoto ?? "/photos/storefront.jpg", ...units,
          items: c.items.map((i) => {
            const cleanId = i._id.replace(/^product\./, "");
            const price = typeof i.price === "number" ? i.price : getItemPrice(cleanId);
            return {
              id: cleanId, name: i.name, category: c.id, price,
              ...(i.options?.length ? { options: i.options } : {}),
              ...(i.sitePhoto ? { photo: i.sitePhoto } : {}),
              ...(typeof i.price === "number" ? { priceCents: Math.round(i.price * 100) } : {}),
              ...(i.soldOut ? { soldOut: true } : {}),
              ...(i.averageWeightLb ? { averageWeightLb: i.averageWeightLb } : {}),
            };
          }),
        };
      })
      .filter((c) => c.items.length);
    if (menu.length) return { menu, source: "sanity" };
  } catch {
    // fall through to the local copy
  }
  return { menu: localMenu, source: "local" };
}
