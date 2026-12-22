import {
  DEFAULT_STOCK_QTY,
  getEnrichedInventory,
  isTempInRange,
  readInventoryDb,
  writeInventoryDb,
  type CoolerTempLogEntry,
} from "@/lib/inventory";
import { requireOperator } from "@/lib/server/admin/session";

export async function GET() {
  const gate = await requireOperator("workQueue");
  if ("response" in gate) return gate.response;
  const data = await getEnrichedInventory();
  return Response.json(data, { headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(request: Request) {
  const gate = await requireOperator("workQueue");
  if ("response" in gate) return gate.response;

  const body = (await request.json().catch(() => ({}))) as {
    action?: "update_item" | "bulk_category" | "reset_all_10" | "commit_counts";
    id?: string;
    categoryId?: string;
    stockQuantity?: number;
    lowStockThreshold?: number;
    isFeatured?: boolean;
    hiddenFromShop?: boolean;
    adminNotes?: string;
    reason?: string;
    note?: string;
    counts?: Record<string, number>;
  };

  const db = await readInventoryDb();
  const now = new Date().toISOString();
  const actor = gate.operator.name;

  if (body.action === "reset_all_10") {
    let changed = 0;
    for (const item of Object.values(db.items)) {
      if (item.stockQuantity !== DEFAULT_STOCK_QTY) changed++;
      item.stockQuantity = DEFAULT_STOCK_QTY;
      item.updatedAt = now;
    }
    db.stockLedger.unshift({
      id: `led-${Date.now()}`,
      productId: "all",
      productName: `All Counter Cuts (${Object.keys(db.items).length} items)`,
      reason: "Bulk Reset",
      deltaQty: DEFAULT_STOCK_QTY,
      previousQty: 0,
      newQty: DEFAULT_STOCK_QTY,
      actor,
      note: `Reset all counter items to default qty ${DEFAULT_STOCK_QTY} (${changed} updated).`,
      createdAt: now,
    });
    await writeInventoryDb(db);
    return Response.json({ ok: true, ...(await getEnrichedInventory()) });
  }

  if (body.action === "bulk_category" && body.categoryId) {
    const targetQty = Math.max(0, Number(body.stockQuantity ?? DEFAULT_STOCK_QTY));
    const matched = Object.values(db.items).filter(
      (i) => body.categoryId === "all" || i.categoryId === body.categoryId,
    );
    for (const item of matched) {
      item.stockQuantity = targetQty;
      item.updatedAt = now;
    }
    db.stockLedger.unshift({
      id: `led-${Date.now()}`,
      productId: body.categoryId,
      productName:
        body.categoryId === "all"
          ? `All Categories (${matched.length} items)`
          : `${matched[0]?.categoryName ?? body.categoryId} (${matched.length} items)`,
      reason: body.reason || "Bulk Update",
      deltaQty: targetQty,
      previousQty: 0,
      newQty: targetQty,
      actor,
      note: body.note || `Bulk set category stock to ${targetQty}.`,
      createdAt: now,
    });
    await writeInventoryDb(db);
    return Response.json({ ok: true, ...(await getEnrichedInventory()) });
  }

  if (body.action === "commit_counts" && body.counts) {
    let applied = 0;
    for (const [id, rawQty] of Object.entries(body.counts)) {
      const item = db.items[id];
      const nextQty = Math.max(0, Number(rawQty));
      if (!item || !Number.isFinite(nextQty) || nextQty === item.stockQuantity) continue;
      const prev = item.stockQuantity;
      item.stockQuantity = nextQty;
      item.updatedAt = now;
      applied++;
      db.stockLedger.unshift({
        id: `led-${Date.now()}-${applied}`,
        productId: item.id,
        productName: item.name,
        reason: "Physical Count",
        deltaQty: Number((nextQty - prev).toFixed(2)),
        previousQty: prev,
        newQty: nextQty,
        actor,
        note: "Updated from physical cooler count sheet.",
        createdAt: now,
      });
    }
    await writeInventoryDb(db);
    return Response.json({ ok: true, applied, ...(await getEnrichedInventory()) });
  }

  // Single item update
  const item = body.id ? db.items[body.id] : undefined;
  if (!item) return Response.json({ error: "Product not found." }, { status: 404 });

  const prevQty = item.stockQuantity;
  if (typeof body.stockQuantity === "number" && Number.isFinite(body.stockQuantity)) {
    item.stockQuantity = Math.max(0, Number(body.stockQuantity.toFixed(2)));
  }
  if (typeof body.lowStockThreshold === "number" && Number.isFinite(body.lowStockThreshold)) {
    item.lowStockThreshold = Math.max(0, Math.round(body.lowStockThreshold));
  }
  if (typeof body.isFeatured === "boolean") item.isFeatured = body.isFeatured;
  if (typeof body.hiddenFromShop === "boolean") item.hiddenFromShop = body.hiddenFromShop;
  if (typeof body.adminNotes === "string") item.adminNotes = body.adminNotes.slice(0, 300);
  item.updatedAt = now;

  if (item.stockQuantity !== prevQty) {
    db.stockLedger.unshift({
      id: `led-${Date.now()}`,
      productId: item.id,
      productName: item.name,
      reason: body.reason || "Counter Adjustment",
      deltaQty: Number((item.stockQuantity - prevQty).toFixed(2)),
      previousQty: prevQty,
      newQty: item.stockQuantity,
      actor,
      note: body.note || "",
      createdAt: now,
    });
  }

  await writeInventoryDb(db);
  return Response.json({ ok: true, ...(await getEnrichedInventory()) });
}

export async function POST(request: Request) {
  const gate = await requireOperator("workQueue");
  if ("response" in gate) return gate.response;

  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const action = String(body.action ?? "");
  const db = await readInventoryDb();
  const now = new Date().toISOString();
  const actor = gate.operator.name;

  if (action === "adjust") {
    const productId = String(body.productId ?? "");
    const item = db.items[productId];
    if (!item) return Response.json({ error: "Select a valid product." }, { status: 400 });
    const mode = String(body.mode ?? "add");
    const amount = Number(body.amount ?? 0);
    if (!Number.isFinite(amount) || amount < 0) {
      return Response.json({ error: "Enter a valid quantity." }, { status: 400 });
    }
    const prev = item.stockQuantity;
    const next =
      mode === "set"
        ? amount
        : mode === "remove"
          ? Math.max(0, prev - amount)
          : prev + amount;
    item.stockQuantity = Number(next.toFixed(2));
    item.updatedAt = now;
    db.stockLedger.unshift({
      id: `led-${Date.now()}`,
      productId: item.id,
      productName: item.name,
      reason: String(body.reason || "Manual Adjustment"),
      deltaQty: Number((item.stockQuantity - prev).toFixed(2)),
      previousQty: prev,
      newQty: item.stockQuantity,
      actor,
      note: String(body.note || ""),
      createdAt: now,
    });
    await writeInventoryDb(db);
    return Response.json({ ok: true, ...(await getEnrichedInventory()) });
  }

  if (action === "receive_lot") {
    const productId = String(body.productId ?? "");
    const item = db.items[productId];
    if (!item) return Response.json({ error: "Select a valid product." }, { status: 400 });
    const qty = Math.max(0, Number(body.qty ?? 0));
    const supplier = String(body.supplier ?? "").trim();
    if (!supplier || qty <= 0) {
      return Response.json({ error: "Enter a supplier name and quantity > 0." }, { status: 400 });
    }
    const prev = item.stockQuantity;
    item.stockQuantity = Number((prev + qty).toFixed(2));
    item.updatedAt = now;
    const unitCost = body.unitCost !== "" && body.unitCost !== undefined ? Number(body.unitCost) : null;
    db.receivedLots.unshift({
      id: `lot-${Date.now()}`,
      productId: item.id,
      productName: item.name,
      supplier,
      establishmentNumber: String(body.establishmentNumber ?? "").trim(),
      lotNumber: String(body.lotNumber ?? "").trim(),
      packDate: String(body.packDate ?? now.slice(0, 10)),
      qty,
      unitCost: Number.isFinite(unitCost) ? unitCost : null,
      receivedBy: actor,
      createdAt: now,
    });
    db.stockLedger.unshift({
      id: `led-${Date.now()}`,
      productId: item.id,
      productName: item.name,
      reason: "Received Lot",
      deltaQty: qty,
      previousQty: prev,
      newQty: item.stockQuantity,
      actor,
      note: `${supplier}${body.lotNumber ? ` · Lot ${String(body.lotNumber)}` : ""}`,
      createdAt: now,
    });
    await writeInventoryDb(db);
    return Response.json({ ok: true, ...(await getEnrichedInventory()) });
  }

  if (action === "waste") {
    const productId = String(body.productId ?? "");
    const item = db.items[productId];
    if (!item) return Response.json({ error: "Select a valid product." }, { status: 400 });
    const qty = Math.max(0, Number(body.qty ?? 0));
    if (qty <= 0) return Response.json({ error: "Enter waste quantity > 0." }, { status: 400 });
    const prev = item.stockQuantity;
    item.stockQuantity = Math.max(0, Number((prev - qty).toFixed(2)));
    item.updatedAt = now;
    db.stockLedger.unshift({
      id: `led-${Date.now()}`,
      productId: item.id,
      productName: item.name,
      reason: `Waste (${String(body.reason || "trim")})`,
      deltaQty: Number((item.stockQuantity - prev).toFixed(2)),
      previousQty: prev,
      newQty: item.stockQuantity,
      actor,
      note: String(body.note || ""),
      createdAt: now,
    });
    await writeInventoryDb(db);
    return Response.json({ ok: true, ...(await getEnrichedInventory()) });
  }

  if (action === "grind_log") {
    const sourceMaterials = String(body.sourceMaterials ?? "").trim();
    if (!sourceMaterials) return Response.json({ error: "Enter source trim/cuts for grind batch." }, { status: 400 });
    const code = `TM-GR-${now.slice(2, 10).replace(/-/g, "")}-${String(db.grindLogs.length + 1).padStart(2, "0")}`;
    db.grindLogs.unshift({
      id: `gr-${Date.now()}`,
      batchCode: code,
      sourceMaterials,
      supplierEstNumbers: String(body.supplierEstNumbers ?? "").trim(),
      supplierLotNumbers: String(body.supplierLotNumbers ?? "").trim(),
      supplierPackDates: String(body.supplierPackDates ?? now.slice(0, 10)).trim(),
      equipmentCleanTime: String(body.equipmentCleanTime ?? "").trim(),
      operator: actor,
      notes: String(body.notes ?? "").trim(),
      createdAt: now,
    });
    await writeInventoryDb(db);
    return Response.json({ ok: true, ...(await getEnrichedInventory()) });
  }

  if (action === "cooler_temp") {
    const unitName = String(body.unitName ?? "").trim();
    const unitType = String(body.unitType ?? "cooler") as CoolerTempLogEntry["unitType"];
    const tempF = Number(body.tempF);
    if (!unitName || !Number.isFinite(tempF)) {
      return Response.json({ error: "Enter a cooler/unit name and valid temperature (°F)." }, { status: 400 });
    }
    db.coolerTempLogs.unshift({
      id: `temp-${Date.now()}`,
      unitName,
      unitType,
      tempF,
      inRange: isTempInRange(unitType, tempF),
      operator: actor,
      notes: String(body.notes ?? "").trim(),
      createdAt: now,
    });
    await writeInventoryDb(db);
    return Response.json({ ok: true, ...(await getEnrichedInventory()) });
  }

  return Response.json({ error: "Unknown inventory action." }, { status: 400 });
}
