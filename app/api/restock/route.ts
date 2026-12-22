import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { readInventoryDb } from "@/lib/inventory";
import { db, schema } from "@/lib/server/db";

const DB_PATH = path.join(process.cwd(), "lib/restock-db.json");

export type RestockRequestRecord = {
  id: string;
  productId: string;
  productName: string;
  customerName: string;
  email: string;
  phone: string;
  note: string;
  status: "pending" | "filled";
  createdAt: string;
  filledAt?: string;
};

export async function readRestockRequests(): Promise<RestockRequestRecord[]> {
  try {
    const raw = await readFile(DB_PATH, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as RestockRequestRecord[]) : [];
  } catch {
    return [];
  }
}

async function writeRestockRequests(rows: RestockRequestRecord[]) {
  await writeFile(DB_PATH, JSON.stringify(rows, null, 2) + "\n", "utf8");
}

/** Public endpoint for /order to read out-of-stock product IDs and existing restock requests. */
export async function GET() {
  const [requests, inv] = await Promise.all([readRestockRequests(), readInventoryDb()]);
  const outOfStockIds = Object.values(inv.items)
    .filter((item) => item.stockQuantity <= 0)
    .map((item) => item.id);
  return Response.json(
    { requests, outOfStockIds },
    { headers: { "Cache-Control": "no-store" } },
  );
}

/** Submit a new customer "Please Restock" request from /order. */
export async function POST(request: Request) {
  const body = (await request.json()) as Partial<RestockRequestRecord>;
  const productName = String(body.productName ?? "").trim();
  const email = String(body.email ?? "").trim();
  const phone = String(body.phone ?? "").trim();

  if (!productName) {
    return Response.json({ error: "Please enter the cut or item you want restocked." }, { status: 400 });
  }
  if (!email && !phone) {
    return Response.json({ error: "Please enter an email address or phone number so we can notify you." }, { status: 400 });
  }

  const rows = await readRestockRequests();
  const created: RestockRequestRecord = {
    id: `rs-${Date.now()}`,
    productId: String(body.productId ?? productName.toLowerCase().replace(/[^a-z0-9]+/g, "-")),
    productName,
    customerName: String(body.customerName ?? "").trim() || "Shopper",
    email,
    phone,
    note: String(body.note ?? "").trim(),
    status: "pending",
    createdAt: new Date().toISOString(),
  };

  rows.unshift(created);
  await writeRestockRequests(rows);
  return Response.json(created, { status: 201 });
}

/** Mark a restock request filled/notified from Admin and log the notification in Dev Outbox. */
export async function PATCH(request: Request) {
  const body = (await request.json()) as { id?: string; status?: "pending" | "filled" };
  if (!body.id) return Response.json({ error: "Missing restock id" }, { status: 400 });

  const rows = await readRestockRequests();
  const idx = rows.findIndex((r) => r.id === body.id);
  if (idx === -1) return Response.json({ error: "Restock request not found" }, { status: 404 });

  const nextStatus = body.status === "pending" ? "pending" : "filled";
  const updated: RestockRequestRecord = {
    ...rows[idx],
    status: nextStatus,
    filledAt: nextStatus === "filled" ? new Date().toISOString() : undefined,
  };
  rows[idx] = updated;
  await writeRestockRequests(rows);

  if (nextStatus === "filled" && updated.email) {
    try {
      await (await db()).insert(schema.messageLog).values({
        channel: "email",
        to: updated.email,
        subject: `Back in stock at Thuringer Meats: ${updated.productName}`,
        body: `Good news ${updated.customerName} — ${updated.productName} is back in our Arlington Heights butcher case! Order online or call (847) 253-4111.`,
        provider: "dry-run",
        status: "dry_run",
        marketing: false,
      });
    } catch {
      // ignore non-fatal outbox log errors
    }
  }

  return Response.json(updated);
}
