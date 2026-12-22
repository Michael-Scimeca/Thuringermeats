import { readFile } from "node:fs/promises";
import path from "node:path";
import { desc } from "drizzle-orm";
import type { ShopOrder } from "@/lib/orders";
import { requireOperator } from "@/lib/server/admin/session";
import { db, schema } from "@/lib/server/db";

const ORDERS_FILE = path.join(process.cwd(), "lib", "orders-db.json");

async function readOrders(): Promise<ShopOrder[]> {
  try {
    const raw = await readFile(ORDERS_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ShopOrder[]) : [];
  } catch {
    return [];
  }
}

const digitsOnly = (v: string | null | undefined) => (v ?? "").replace(/\D/g, "").slice(-10);

export async function GET(request: Request) {
  const gate = await requireOperator("counterLookup");
  if ("response" in gate) return gate.response;

  const { searchParams } = new URL(request.url);
  const phoneQ = digitsOnly(searchParams.get("phone"));
  const nameQ = (searchParams.get("name") ?? "").trim().toLowerCase();

  const [d, orders] = await Promise.all([db(), readOrders()]);
  const customers = await d
    .select({
      id: schema.customers.id,
      name: schema.customers.name,
      email: schema.customers.email,
      phone: schema.customers.phone,
      address: schema.customers.address,
      favoriteCut: schema.customers.favoriteCut,
      loyaltyStamps: schema.customers.loyaltyStamps,
    })
    .from(schema.customers)
    .orderBy(desc(schema.customers.createdAt))
    .limit(200);

  let matched = null as (typeof customers)[number] | null;
  let suggestions: (typeof customers)[number][] = [];

  if (phoneQ.length >= 7) {
    matched = customers.find((c) => digitsOnly(c.phone) === phoneQ) ?? null;
  } else if (nameQ.length >= 2) {
    suggestions = customers
      .filter((c) => `${c.name ?? ""} ${c.email} ${c.phone ?? ""}`.toLowerCase().includes(nameQ))
      .slice(0, 6);
    if (suggestions.length === 1) matched = suggestions[0];
  }

  const matchedOrders = orders.filter((o) => {
    if (o.status === "cancelled") return false;
    if (matched) {
      const mPhone = digitsOnly(matched.phone);
      return (
        (matched.email && o.customer.email.toLowerCase() === matched.email.toLowerCase()) ||
        (mPhone && digitsOnly(o.customer.phone) === mPhone)
      );
    }
    if (phoneQ.length >= 7) return digitsOnly(o.customer.phone) === phoneQ;
    return false;
  });

  const usualMap = new Map<string, { id: string; name: string; count: number; unit: "lb" | "each" }>();
  for (const o of matchedOrders) {
    for (const it of o.items) {
      const prev = usualMap.get(it.id);
      if (prev) prev.count += 1;
      else usualMap.set(it.id, { id: it.id, name: it.name, count: 1, unit: it.unit === "each" ? "each" : "lb" });
    }
  }
  const usualItems = Array.from(usualMap.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  return Response.json(
    {
      customer: matched
        ? {
            id: matched.id,
            name: matched.name || matched.email.split("@")[0],
            email: matched.email,
            phone: matched.phone || "",
            address: matched.address || "",
            favoriteCut: matched.favoriteCut || "",
            loyaltyStamps: matched.loyaltyStamps,
            orderCount: matchedOrders.length,
          }
        : null,
      suggestions: suggestions.map((c) => ({
        id: c.id,
        name: c.name || c.email.split("@")[0],
        email: c.email,
        phone: c.phone || "",
      })),
      recentOrders: matchedOrders.slice(0, 5),
      usualItems,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

