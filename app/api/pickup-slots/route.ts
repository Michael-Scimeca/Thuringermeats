import { readFile } from "node:fs/promises";
import path from "node:path";
import type { ShopOrder } from "@/lib/orders";
import { fullSlots, slotKey, slotWeight } from "@/lib/pickup";

const DB_PATH = path.join(process.cwd(), "lib/orders-db.json");

/**
 * Which pickup windows are already full. Public on purpose: it leaks no customer detail, only
 * how busy the counter is, which is what the order page needs to grey out a sold-out time.
 */
export async function GET() {
  let orders: ShopOrder[] = [];
  try {
    const parsed = JSON.parse(await readFile(DB_PATH, "utf8"));
    if (Array.isArray(parsed)) orders = parsed as ShopOrder[];
  } catch {
    orders = [];
  }

  const booked: Record<string, number> = {};
  for (const o of orders) {
    if (o.mode !== "pickup" || o.status === "cancelled" || !o.scheduledAtDate) continue;
    const k = slotKey(o.scheduledAtDate, o.scheduledWindow);
    booked[k] = (booked[k] ?? 0) + slotWeight(o.bigOrder);
  }

  return Response.json({ full: fullSlots(booked) }, { headers: { "Cache-Control": "no-store" } });
}
