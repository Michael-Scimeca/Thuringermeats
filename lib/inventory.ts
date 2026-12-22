import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { menu } from "./order";
import type { ShopOrder } from "./orders";

export type StockStatus = "in-stock" | "low-stock" | "out-of-stock";

export interface InventoryItemRecord {
  id: string;
  name: string;
  categoryId: string;
  categoryName: string;
  unit: "lb" | "each";
  photo: string;
  stockQuantity: number;
  lowStockThreshold: number;
  isFeatured: boolean;
  hiddenFromShop: boolean;
  adminNotes: string;
  updatedAt: string;
}

export interface StockLedgerEntry {
  id: string;
  productId: string;
  productName: string;
  reason: string;
  deltaQty: number;
  previousQty: number;
  newQty: number;
  actor: string;
  note: string;
  createdAt: string;
}

export interface ReceivedLotEntry {
  id: string;
  productId: string;
  productName: string;
  supplier: string;
  establishmentNumber: string;
  lotNumber: string;
  packDate: string;
  qty: number;
  unitCost: number | null;
  receivedBy: string;
  createdAt: string;
}

export interface GrindLogEntry {
  id: string;
  batchCode: string;
  sourceMaterials: string;
  supplierEstNumbers: string;
  supplierLotNumbers: string;
  supplierPackDates: string;
  equipmentCleanTime: string;
  operator: string;
  notes: string;
  createdAt: string;
}

export interface CoolerTempLogEntry {
  id: string;
  unitName: string;
  unitType: "cooler" | "display_case" | "freezer" | "smokehouse";
  tempF: number;
  inRange: boolean;
  operator: string;
  notes: string;
  createdAt: string;
}

export interface InventoryDatabase {
  items: Record<string, InventoryItemRecord>;
  stockLedger: StockLedgerEntry[];
  receivedLots: ReceivedLotEntry[];
  grindLogs: GrindLogEntry[];
  coolerTempLogs: CoolerTempLogEntry[];
}

export interface EnrichedInventoryItem extends InventoryItemRecord {
  stockStatus: StockStatus;
  committed: number;
  available: number;
  totalSold: number;
}

export const DEFAULT_STOCK_QTY = 10;
export const DEFAULT_LOW_PAR = 3;

const DB_FILE = path.join(process.cwd(), "lib", "inventory-db.json");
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

export function computeStatus(qty: number, par: number): StockStatus {
  if (qty <= 0) return "out-of-stock";
  if (qty <= par) return "low-stock";
  return "in-stock";
}

export function isTempInRange(unitType: CoolerTempLogEntry["unitType"], tempF: number): boolean {
  if (unitType === "freezer") return tempF <= 0;
  if (unitType === "smokehouse") return tempF >= 140;
  return tempF >= 32 && tempF <= 40;
}

function buildDefaultDb(): InventoryDatabase {
  const now = new Date().toISOString();
  const items: Record<string, InventoryItemRecord> = {};
  for (const cat of menu) {
    for (const item of cat.items) {
      items[item.id] = {
        id: item.id,
        name: item.name,
        categoryId: cat.id,
        categoryName: cat.name,
        unit: cat.unit,
        photo: item.photo ?? cat.photo,
        stockQuantity: DEFAULT_STOCK_QTY,
        lowStockThreshold: DEFAULT_LOW_PAR,
        isFeatured: cat.id === "steaks" && (item.id.includes("ribeye") || item.id.includes("filet")),
        hiddenFromShop: false,
        adminNotes: "",
        updatedAt: now,
      };
    }
  }
  return {
    items,
    stockLedger: [
      {
        id: "led-init",
        productId: "all",
        productName: `All Counter Cuts (${Object.keys(items).length} items)`,
        reason: "Initial Seed",
        deltaQty: DEFAULT_STOCK_QTY,
        previousQty: 0,
        newQty: DEFAULT_STOCK_QTY,
        actor: "Thuringer Owner",
        note: "Initialized all counter inventory items at default qty 10.",
        createdAt: now,
      },
    ],
    receivedLots: [],
    grindLogs: [],
    coolerTempLogs: [
      {
        id: "temp-init-1",
        unitName: "Main Walk-In Cooler",
        unitType: "cooler",
        tempF: 36,
        inRange: true,
        operator: "Thuringer Owner",
        notes: "Morning opening check",
        createdAt: now,
      },
      {
        id: "temp-init-2",
        unitName: "Front Butcher Display Case",
        unitType: "display_case",
        tempF: 37,
        inRange: true,
        operator: "Thuringer Owner",
        notes: "Morning opening check",
        createdAt: now,
      },
    ],
  };
}

export async function readInventoryDb(): Promise<InventoryDatabase> {
  try {
    const raw = await readFile(DB_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<InventoryDatabase>;
    const defaults = buildDefaultDb();
    const mergedItems: Record<string, InventoryItemRecord> = {};
    // Ensure every item in lib/order.ts always exists, defaulting to 10
    for (const [id, def] of Object.entries(defaults.items)) {
      const saved = parsed.items?.[id];
      mergedItems[id] = saved
        ? {
            ...def,
            ...saved,
            photo: def.photo,
            categoryId: def.categoryId,
            categoryName: def.categoryName,
            unit: def.unit,
          }
        : def;
    }
    return {
      items: mergedItems,
      stockLedger: Array.isArray(parsed.stockLedger) ? parsed.stockLedger : defaults.stockLedger,
      receivedLots: Array.isArray(parsed.receivedLots) ? parsed.receivedLots : [],
      grindLogs: Array.isArray(parsed.grindLogs) ? parsed.grindLogs : [],
      coolerTempLogs: Array.isArray(parsed.coolerTempLogs) ? parsed.coolerTempLogs : defaults.coolerTempLogs,
    };
  } catch {
    const fresh = buildDefaultDb();
    await writeInventoryDb(fresh);
    return fresh;
  }
}

export async function writeInventoryDb(db: InventoryDatabase): Promise<void> {
  await writeFile(DB_FILE, `${JSON.stringify(db, null, 2)}\n`, "utf8");
}

export async function getEnrichedInventory() {
  const [inv, orders] = await Promise.all([readInventoryDb(), readOrders()]);
  const committedMap = new Map<string, number>();
  const soldMap = new Map<string, number>();

  for (const order of orders) {
    if (order.status === "cancelled") continue;
    const isOpen = order.status !== "completed";
    for (const line of order.items) {
      const qty = Number(line.qty) || 1;
      soldMap.set(line.id, (soldMap.get(line.id) ?? 0) + qty);
      if (isOpen) {
        committedMap.set(line.id, (committedMap.get(line.id) ?? 0) + qty);
      }
    }
  }

  const products: EnrichedInventoryItem[] = Object.values(inv.items).map((item) => {
    const committed = Number((committedMap.get(item.id) ?? 0).toFixed(2));
    const available = Math.max(0, Number((item.stockQuantity - committed).toFixed(2)));
    const totalSold = Number((soldMap.get(item.id) ?? 0).toFixed(2));
    return {
      ...item,
      stockStatus: computeStatus(item.stockQuantity, item.lowStockThreshold),
      committed,
      available,
      totalSold,
    };
  });

  return {
    products,
    categories: menu.map((c) => ({ id: c.id, name: c.name, unit: c.unit, count: c.items.length })),
    stockLedger: inv.stockLedger.slice(0, 120),
    receivedLots: inv.receivedLots.slice(0, 60),
    grindLogs: inv.grindLogs.slice(0, 60),
    coolerTempLogs: inv.coolerTempLogs.slice(0, 60),
  };
}
