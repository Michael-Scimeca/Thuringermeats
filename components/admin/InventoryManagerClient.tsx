"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import type {
  CoolerTempLogEntry,
  EnrichedInventoryItem,
  GrindLogEntry,
  ReceivedLotEntry,
  StockLedgerEntry,
  StockStatus,
} from "@/lib/inventory";
import s from "./InventoryManagerClient.module.css";

type ViewTab = "stock" | "ledger" | "counts" | "compliance";
type StatusFilter = "all" | StockStatus | "featured" | "hidden";

interface InventoryPayload {
  products: EnrichedInventoryItem[];
  categories: { id: string; name: string; unit: "lb" | "each"; count: number }[];
  stockLedger: StockLedgerEntry[];
  receivedLots: ReceivedLotEntry[];
  grindLogs: GrindLogEntry[];
  coolerTempLogs: CoolerTempLogEntry[];
}

const VIEW_TABS: { id: ViewTab; icon: string; label: string }[] = [
  { id: "stock", icon: "📦", label: "Stock & Catalog" },
  { id: "ledger", icon: "📒", label: "Ledger & Receiving" },
  { id: "counts", icon: "📋", label: "Count Sheet & Waste" },
  { id: "compliance", icon: "🌡️", label: "Compliance & Temps" },
];

const STATUS_LABEL: Record<StockStatus, string> = {
  "in-stock": "In Stock",
  "low-stock": "Low Stock",
  "out-of-stock": "Out of Stock",
};

function fmtTime(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

export function InventoryManagerClient({ standalone = false }: { standalone?: boolean }) {
  const [data, setData] = useState<InventoryPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);
  const [view, setView] = useState<ViewTab>("stock");

  // Stock filters
  const [query, setQuery] = useState("");
  const [categoryId, setCategoryId] = useState("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  // Ledger / Receive Lot / Adjust form state
  const [adjProductId, setAdjProductId] = useState("");
  const [adjMode, setAdjMode] = useState<"add" | "remove" | "set">("add");
  const [adjAmount, setAdjAmount] = useState("5");
  const [adjReason, setAdjReason] = useState("Received");
  const [adjNote, setAdjNote] = useState("");

  const [lotProductId, setLotProductId] = useState("");
  const [lotSupplier, setLotSupplier] = useState("Chicago Boxed Beef / Midwest Provisions");
  const [lotEst, setLotEst] = useState("EST. 245M");
  const [lotNumber, setLotNumber] = useState("");
  const [lotPackDate, setLotPackDate] = useState("2026-12-21");
  const [lotQty, setLotQty] = useState("10");
  const [lotCost, setLotCost] = useState("");

  // Count sheet & waste state
  const [countCategory, setCountCategory] = useState("all");
  const [countDrafts, setCountDrafts] = useState<Record<string, string>>({});
  const [wasteProductId, setWasteProductId] = useState("");
  const [wasteReason, setWasteReason] = useState("trim");
  const [wasteQty, setWasteQty] = useState("1");
  const [wasteNote, setWasteNote] = useState("");

  // Compliance: Cooler Temp & FSIS Grind Log
  const [tempUnitName, setTempUnitName] = useState("Main Walk-In Cooler");
  const [tempUnitType, setTempUnitType] = useState<CoolerTempLogEntry["unitType"]>("cooler");
  const [tempF, setTempF] = useState("36");
  const [tempNotes, setTempNotes] = useState("");

  const [grindSources, setGrindSources] = useState("USDA Prime Chuck trim, Sirloin trim");
  const [grindEst, setGrindEst] = useState("EST. 245M");
  const [grindLots, setGrindLots] = useState("");
  const [grindPackDate, setGrindPackDate] = useState("2026-12-21");
  const [grindCleanTime, setGrindCleanTime] = useState("08:30 AM");
  const [grindNotes, setGrindNotes] = useState("");

  const hydrate = useCallback((payload: InventoryPayload) => {
    setData(payload);
    const firstId = payload.products[0]?.id ?? "";
    setAdjProductId((prev) => prev || firstId);
    setLotProductId((prev) => prev || firstId);
    setWasteProductId((prev) => prev || firstId);
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/inventory", { cache: "no-store" });
      if (res.ok) hydrate((await res.json()) as InventoryPayload);
    } finally {
      setLoading(false);
    }
  }, [hydrate]);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/inventory", { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<InventoryPayload>) : null))
      .then((payload) => {
        if (!active) return;
        if (payload) hydrate(payload);
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [hydrate]);

  async function runPatch(body: Record<string, unknown>, okText: string) {
    setBusy(true);
    setToast(null);
    try {
      const res = await fetch("/api/admin/inventory", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = (await res.json()) as InventoryPayload & { ok?: boolean; error?: string };
      if (!res.ok) {
        setToast({ ok: false, text: json.error ?? "Update failed." });
        return;
      }
      hydrate(json);
      setToast({ ok: true, text: okText });
    } catch {
      setToast({ ok: false, text: "Network error updating inventory." });
    } finally {
      setBusy(false);
    }
  }

  async function runPost(body: Record<string, unknown>, okText: string) {
    setBusy(true);
    setToast(null);
    try {
      const res = await fetch("/api/admin/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = (await res.json()) as InventoryPayload & { ok?: boolean; error?: string };
      if (!res.ok) {
        setToast({ ok: false, text: json.error ?? "Operation failed." });
        return;
      }
      hydrate(json);
      setToast({ ok: true, text: okText });
    } catch {
      setToast({ ok: false, text: "Network error running inventory operation." });
    } finally {
      setBusy(false);
    }
  }

  const products = useMemo(() => data?.products ?? [], [data]);
  const categories = useMemo(() => data?.categories ?? [], [data]);

  const stats = useMemo(() => {
    let inStock = 0;
    let lowStock = 0;
    let outOfStock = 0;
    let totalOnHand = 0;
    let totalCommitted = 0;
    let hidden = 0;
    for (const p of products) {
      if (p.stockStatus === "in-stock") inStock++;
      else if (p.stockStatus === "low-stock") lowStock++;
      else outOfStock++;
      totalOnHand += p.stockQuantity;
      totalCommitted += p.committed;
      if (p.hiddenFromShop) hidden++;
    }
    return { total: products.length, inStock, lowStock, outOfStock, totalOnHand, totalCommitted, hidden };
  }, [products]);

  const alertItems = useMemo(
    () => products.filter((p) => p.stockStatus === "out-of-stock" || p.stockStatus === "low-stock"),
    [products],
  );

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryId !== "all" && p.categoryId !== categoryId) return false;
      if (statusFilter === "featured" && !p.isFeatured) return false;
      else if (statusFilter === "hidden" && !p.hiddenFromShop) return false;
      else if (statusFilter !== "all" && statusFilter !== "featured" && statusFilter !== "hidden" && p.stockStatus !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return `${p.name} ${p.categoryName} ${p.adminNotes}`.toLowerCase().includes(q);
    });
  }, [products, categoryId, statusFilter, query]);

  const groupedProducts = useMemo(() => {
    const map = new Map<string, { id: string; name: string; items: EnrichedInventoryItem[] }>();
    for (const p of filteredProducts) {
      const g = map.get(p.categoryId);
      if (g) g.items.push(p);
      else map.set(p.categoryId, { id: p.categoryId, name: p.categoryName, items: [p] });
    }
    return Array.from(map.values());
  }, [filteredProducts]);

  const countProducts = useMemo(
    () => products.filter((p) => countCategory === "all" || p.categoryId === countCategory),
    [products, countCategory],
  );

  function exportStockCsv() {
    const headers = ["Product ID", "Name", "Category", "Unit", "On Hand", "Committed", "Available", "Low Par", "Status", "Featured", "Hidden"];
    const rows = products.map((p) => [
      p.id,
      p.name,
      p.categoryName,
      p.unit,
      p.stockQuantity,
      p.committed,
      p.available,
      p.lowStockThreshold,
      p.stockStatus,
      p.isFeatured ? "Yes" : "No",
      p.hiddenFromShop ? "Yes" : "No",
    ]);
    const csv = [headers, ...rows].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `thuringer-inventory-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportGrindCsv() {
    const logs = data?.grindLogs ?? [];
    const headers = ["Batch Code", "Timestamp", "Source Materials", "USDA Est #", "Supplier Lots", "Pack Date", "Equipment Cleaned", "Operator", "Notes"];
    const rows = logs.map((g) => [
      g.batchCode,
      g.createdAt,
      g.sourceMaterials,
      g.supplierEstNumbers,
      g.supplierLotNumbers,
      g.supplierPackDates,
      g.equipmentCleanTime,
      g.operator,
      g.notes,
    ]);
    const csv = [headers, ...rows].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `thuringer-fsis-grind-log-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function commitCountSheet() {
    const counts: Record<string, number> = {};
    for (const [id, raw] of Object.entries(countDrafts)) {
      if (raw.trim() === "") continue;
      const n = Number(raw);
      if (Number.isFinite(n)) counts[id] = n;
    }
    if (Object.keys(counts).length === 0) {
      setToast({ ok: false, text: "Type at least one counted quantity first." });
      return;
    }
    await runPatch({ action: "commit_counts", counts }, `Committed physical count sheet (${Object.keys(counts).length} cuts).`);
    setCountDrafts({});
  }

  async function handleAdjustSubmit(e: FormEvent) {
    e.preventDefault();
    await runPost(
      { action: "adjust", productId: adjProductId, mode: adjMode, amount: Number(adjAmount), reason: adjReason, note: adjNote },
      "Stock adjustment recorded in ledger.",
    );
    setAdjNote("");
  }

  async function handleLotSubmit(e: FormEvent) {
    e.preventDefault();
    await runPost(
      {
        action: "receive_lot",
        productId: lotProductId,
        supplier: lotSupplier,
        establishmentNumber: lotEst,
        lotNumber,
        packDate: lotPackDate,
        qty: Number(lotQty),
        unitCost: lotCost,
      },
      `Logged supplier delivery (+${lotQty}) and updated stock.`,
    );
    setLotNumber("");
    setLotCost("");
  }

  async function handleWasteSubmit(e: FormEvent) {
    e.preventDefault();
    await runPost(
      { action: "waste", productId: wasteProductId, reason: wasteReason, qty: Number(wasteQty), note: wasteNote },
      "Logged trim / waste adjustment.",
    );
    setWasteNote("");
  }

  async function handleTempSubmit(e: FormEvent) {
    e.preventDefault();
    await runPost(
      { action: "cooler_temp", unitName: tempUnitName, unitType: tempUnitType, tempF: Number(tempF), notes: tempNotes },
      `Logged ${tempUnitName} at ${tempF}°F.`,
    );
    setTempNotes("");
  }

  async function handleGrindSubmit(e: FormEvent) {
    e.preventDefault();
    await runPost(
      {
        action: "grind_log",
        sourceMaterials: grindSources,
        supplierEstNumbers: grindEst,
        supplierLotNumbers: grindLots,
        supplierPackDates: grindPackDate,
        equipmentCleanTime: grindCleanTime,
        notes: grindNotes,
      },
      "FSIS grind batch recorded.",
    );
    setGrindLots("");
    setGrindNotes("");
  }

  return (
    <div className={standalone ? s.standalonePage : s.embeddedWrap}>
      {/* Top Header */}
      <header className={s.topBar}>
        <div>
          {standalone && (
            <Link href="/admin" className={s.backLink}>
              ← Back to Admin Console
            </Link>
          )}
          <p className={s.kicker}>Thuringer Meats · Butcher Inventory &amp; Compliance</p>
          <h1 className={standalone ? "display-l" : s.embeddedTitle}>Inventory Control Center</h1>
        </div>
        <div className={s.topActions}>
          <button type="button" className={s.ghostBtn} onClick={() => void refresh()} disabled={loading}>
            ↻ Refresh
          </button>
          <button type="button" className={s.ghostBtn} onClick={exportStockCsv} disabled={!products.length}>
            ⬇ Export CSV
          </button>
          <button
            type="button"
            className={s.ghostBtn}
            disabled={busy}
            onClick={() => void runPatch({ action: "reset_all_10" }, "Reset every counter item to default qty 10.")}
          >
            ↺ Reset All to 10
          </button>
          {!standalone && (
            <Link href="/admin/inventory" className="tm-btn tm-btn-primary">
              Full-Screen View ↗
            </Link>
          )}
        </div>
      </header>

      {/* 6 KPI Stat Cards */}
      <section className={s.kpiGrid} aria-label="Inventory summary">
        <div className={s.kpiCard}>
          <span>Total Cuts</span>
          <strong>{stats.total}</strong>
        </div>
        <div className={s.kpiCard}>
          <span>In Stock</span>
          <strong className={s.valGreen}>{stats.inStock}</strong>
        </div>
        <div className={s.kpiCard}>
          <span>Low Stock (≤ Par)</span>
          <strong className={s.valAmber}>{stats.lowStock}</strong>
        </div>
        <div className={s.kpiCard}>
          <span>Out of Stock</span>
          <strong className={s.valRed}>{stats.outOfStock}</strong>
        </div>
        <div className={s.kpiCard}>
          <span>Committed (Open Orders)</span>
          <strong className={s.valGold}>{stats.totalCommitted}</strong>
        </div>
        <div className={s.kpiCard}>
          <span>Total Units On Hand</span>
          <strong>{stats.totalOnHand.toLocaleString()}</strong>
        </div>
      </section>

      {/* Low / Out of Stock Alert Strip */}
      {alertItems.length > 0 && (
        <section className={s.alertBanner} aria-label="Stock alerts">
          <div>
            <strong>⚠️ {alertItems.length} {alertItems.length === 1 ? "cut needs" : "cuts need"} restocking</strong>
            <p>Quick-restock straight back to 10 or adjust par thresholds below.</p>
          </div>
          <div className={s.alertChips}>
            {alertItems.slice(0, 8).map((it) => (
              <button
                key={it.id}
                type="button"
                className={s.alertChip}
                disabled={busy}
                onClick={() =>
                  void runPatch(
                    { action: "update_item", id: it.id, stockQuantity: 10, reason: "Quick Restock" },
                    `Restocked ${it.name} to 10.`,
                  )
                }
              >
                <span>{it.name} ({it.stockQuantity})</span>
                <em>+10</em>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* 4 View Tabs */}
      <nav className={s.viewTabs} aria-label="Inventory views">
        {VIEW_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            className={s.viewTabBtn}
            data-active={view === t.id || undefined}
            onClick={() => setView(t.id)}
          >
            <span>{t.icon}</span>
            <span>{t.label}</span>
          </button>
        ))}
      </nav>

      {toast && <div className={toast.ok ? s.toastOk : s.toastErr} role="status">{toast.text}</div>}

      {/* TAB 1: STOCK & CATALOG */}
      {view === "stock" && (
        <div className={s.stack}>
          <section className={s.filterCard}>
            <div className={s.filterTop}>
              <input
                type="search"
                className={s.searchInput}
                placeholder="Search cuts, categories, or butcher notes…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <div className={s.statusPills}>
                {(
                  [
                    ["all", `All (${stats.total})`],
                    ["in-stock", `In Stock (${stats.inStock})`],
                    ["low-stock", `Low (${stats.lowStock})`],
                    ["out-of-stock", `Out (${stats.outOfStock})`],
                    ["featured", "★ Featured"],
                    ["hidden", `Hidden (${stats.hidden})`],
                  ] as [StatusFilter, string][]
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    className={s.pillBtn}
                    data-active={statusFilter === key || undefined}
                    onClick={() => setStatusFilter(key)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className={s.catStrip}>
              <button
                type="button"
                className={s.catChip}
                data-active={categoryId === "all" || undefined}
                onClick={() => setCategoryId("all")}
              >
                All Categories ({stats.total})
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  className={s.catChip}
                  data-active={categoryId === cat.id || undefined}
                  onClick={() => setCategoryId(cat.id)}
                >
                  {cat.name} ({cat.count})
                </button>
              ))}
            </div>
          </section>

          {loading ? (
            <p className={s.muted}>Loading butcher inventory…</p>
          ) : groupedProducts.length === 0 ? (
            <p className={s.muted}>No cuts match your filters.</p>
          ) : (
            groupedProducts.map((group) => (
              <section key={group.id} className={s.catCard}>
                <div className={s.catHead}>
                  <div>
                    <h2>{group.name}</h2>
                    <span>{group.items.length} cuts</span>
                  </div>
                  <div className={s.catBulkBtns}>
                    <button
                      type="button"
                      className={s.bulkBtn}
                      disabled={busy}
                      onClick={() =>
                        void runPatch(
                          { action: "bulk_category", categoryId: group.id, stockQuantity: 10, reason: "Category Restock" },
                          `Set all ${group.name} cuts to 10.`,
                        )
                      }
                    >
                      Set All to 10
                    </button>
                    <button
                      type="button"
                      className={s.bulkBtn}
                      disabled={busy}
                      onClick={() =>
                        void runPatch(
                          { action: "bulk_category", categoryId: group.id, stockQuantity: 0, reason: "Category Sold Out" },
                          `Marked all ${group.name} cuts out of stock (0).`,
                        )
                      }
                    >
                      Mark Out (0)
                    </button>
                  </div>
                </div>

                <div className={s.tableWrap}>
                  <table className={s.table}>
                    <thead>
                      <tr>
                        <th>Cut</th>
                        <th>Status</th>
                        <th>On Hand</th>
                        <th>Committed</th>
                        <th>Available</th>
                        <th>Low Par</th>
                        <th>Quick Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {group.items.map((item) => (
                        <tr key={item.id} data-hidden={item.hiddenFromShop || undefined}>
                          <td>
                            <div className={s.cutCell}>
                              <div className={s.thumb}>
                                <Image src={item.photo} alt={item.name} fill sizes="48px" />
                              </div>
                              <div>
                                <strong className={s.goldName}>{item.name}</strong>
                                <span className={s.subMeta}>
                                  by {item.unit} {item.totalSold > 0 ? `· ${item.totalSold} sold` : ""}
                                  {item.hiddenFromShop ? " · Hidden" : ""}
                                </span>
                              </div>
                            </div>
                          </td>
                          <td>
                            <span className={s.statusBadge} data-status={item.stockStatus}>
                              {STATUS_LABEL[item.stockStatus]}
                            </span>
                          </td>
                          <td>
                            <div className={s.stepper}>
                              <button
                                type="button"
                                disabled={busy || item.stockQuantity <= 0}
                                aria-label={`Decrease ${item.name}`}
                                onClick={() =>
                                  void runPatch(
                                    { action: "update_item", id: item.id, stockQuantity: Math.max(0, item.stockQuantity - 1), reason: "Counter Adjust" },
                                    `${item.name} → ${Math.max(0, item.stockQuantity - 1)}`,
                                  )
                                }
                              >
                                −
                              </button>
                              <input
                                type="number"
                                min="0"
                                step="1"
                                key={`${item.id}-${item.stockQuantity}`}
                                defaultValue={item.stockQuantity}
                                aria-label={`Quantity for ${item.name}`}
                                onBlur={(e) => {
                                  const next = Number(e.target.value);
                                  if (Number.isFinite(next) && next !== item.stockQuantity) {
                                    void runPatch(
                                      { action: "update_item", id: item.id, stockQuantity: Math.max(0, next), reason: "Direct Edit" },
                                      `${item.name} → ${Math.max(0, next)}`,
                                    );
                                  }
                                }}
                              />
                              <button
                                type="button"
                                disabled={busy}
                                aria-label={`Increase ${item.name}`}
                                onClick={() =>
                                  void runPatch(
                                    { action: "update_item", id: item.id, stockQuantity: item.stockQuantity + 1, reason: "Counter Adjust" },
                                    `${item.name} → ${item.stockQuantity + 1}`,
                                  )
                                }
                              >
                                +
                              </button>
                            </div>
                          </td>
                          <td className={s.numCell}>{item.committed}</td>
                          <td className={s.numCell}><strong>{item.available}</strong></td>
                          <td>
                            <input
                              type="number"
                              min="0"
                              className={s.parInput}
                              key={`${item.id}-par-${item.lowStockThreshold}`}
                              defaultValue={item.lowStockThreshold}
                              aria-label={`Low stock par for ${item.name}`}
                              onBlur={(e) => {
                                const next = Number(e.target.value);
                                if (Number.isFinite(next) && next !== item.lowStockThreshold) {
                                  void runPatch(
                                    { action: "update_item", id: item.id, lowStockThreshold: Math.max(0, next) },
                                    `Updated par for ${item.name} to ${Math.max(0, next)}.`,
                                  );
                                }
                              }}
                            />
                          </td>
                          <td>
                            <div className={s.rowActions}>
                              <button
                                type="button"
                                className={s.miniBtn}
                                disabled={busy}
                                onClick={() =>
                                  void runPatch(
                                    { action: "update_item", id: item.id, stockQuantity: 10, reason: "Reset to 10" },
                                    `${item.name} set to 10.`,
                                  )
                                }
                              >
                                10
                              </button>
                              <button
                                type="button"
                                className={s.miniBtn}
                                disabled={busy}
                                onClick={() =>
                                  void runPatch(
                                    { action: "update_item", id: item.id, stockQuantity: 0, reason: "Marked Out" },
                                    `${item.name} marked out of stock.`,
                                  )
                                }
                              >
                                0
                              </button>
                              <button
                                type="button"
                                className={s.miniBtn}
                                data-active={item.isFeatured || undefined}
                                disabled={busy}
                                title="Feature cut"
                                onClick={() =>
                                  void runPatch(
                                    { action: "update_item", id: item.id, isFeatured: !item.isFeatured },
                                    `${item.name} ${item.isFeatured ? "unfeatured" : "featured"}.`,
                                  )
                                }
                              >
                                ★
                              </button>
                              <button
                                type="button"
                                className={s.miniBtn}
                                data-active={item.hiddenFromShop || undefined}
                                disabled={busy}
                                onClick={() =>
                                  void runPatch(
                                    { action: "update_item", id: item.id, hiddenFromShop: !item.hiddenFromShop },
                                    `${item.name} ${item.hiddenFromShop ? "shown in shop" : "hidden from shop"}.`,
                                  )
                                }
                              >
                                {item.hiddenFromShop ? "Show" : "Hide"}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            ))
          )}
        </div>
      )}

      {/* TAB 2: LEDGER & RECEIVING */}
      {view === "ledger" && (
        <div className={s.stack}>
          <div className={s.twoCol}>
            <form className={s.panelCard} onSubmit={handleAdjustSubmit}>
              <h2>Stock Adjustment (Mandatory Reason)</h2>
              <label className={s.field}>
                <span>Product</span>
                <select className={s.input} value={adjProductId} onChange={(e) => setAdjProductId(e.target.value)}>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.categoryName} — {p.name} (On hand: {p.stockQuantity})
                    </option>
                  ))}
                </select>
              </label>
              <div className={s.threeCol}>
                <label className={s.field}>
                  <span>Action</span>
                  <select className={s.input} value={adjMode} onChange={(e) => setAdjMode(e.target.value as "add" | "remove" | "set")}>
                    <option value="add">Add (+)</option>
                    <option value="remove">Remove (−)</option>
                    <option value="set">Set Exact (=)</option>
                  </select>
                </label>
                <label className={s.field}>
                  <span>Quantity</span>
                  <input type="number" min="0" step="1" className={s.input} value={adjAmount} onChange={(e) => setAdjAmount(e.target.value)} required />
                </label>
                <label className={s.field}>
                  <span>Reason Code</span>
                  <select className={s.input} value={adjReason} onChange={(e) => setAdjReason(e.target.value)}>
                    <option value="Received">Received</option>
                    <option value="Count Correction">Count Correction</option>
                    <option value="Sold Offline">Sold Offline</option>
                    <option value="Trim / Prep">Trim / Prep</option>
                    <option value="Staff / Promo">Staff / Promo</option>
                  </select>
                </label>
              </div>
              <label className={s.field}>
                <span>Note</span>
                <input className={s.input} value={adjNote} onChange={(e) => setAdjNote(e.target.value)} placeholder="Invoice #, cooler shelf, butcher note…" />
              </label>
              <button type="submit" className="tm-btn tm-btn-primary" disabled={busy}>
                Record Stock Adjustment
              </button>
            </form>

            <form className={s.panelCard} onSubmit={handleLotSubmit}>
              <h2>Receive Supplier Lot</h2>
              <label className={s.field}>
                <span>Cut / Item</span>
                <select className={s.input} value={lotProductId} onChange={(e) => setLotProductId(e.target.value)}>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.categoryName} — {p.name}
                    </option>
                  ))}
                </select>
              </label>
              <div className={s.twoCol}>
                <label className={s.field}>
                  <span>Supplier *</span>
                  <input className={s.input} value={lotSupplier} onChange={(e) => setLotSupplier(e.target.value)} required />
                </label>
                <label className={s.field}>
                  <span>USDA Est. #</span>
                  <input className={s.input} value={lotEst} onChange={(e) => setLotEst(e.target.value)} placeholder="EST. 245M" />
                </label>
              </div>
              <div className={s.threeCol}>
                <label className={s.field}>
                  <span>Lot #</span>
                  <input className={s.input} value={lotNumber} onChange={(e) => setLotNumber(e.target.value)} placeholder="L-261221" />
                </label>
                <label className={s.field}>
                  <span>Pack Date</span>
                  <input type="date" className={s.input} value={lotPackDate} onChange={(e) => setLotPackDate(e.target.value)} />
                </label>
                <label className={s.field}>
                  <span>Qty Received *</span>
                  <input type="number" min="1" className={s.input} value={lotQty} onChange={(e) => setLotQty(e.target.value)} required />
                </label>
              </div>
              <label className={s.field}>
                <span>Unit Cost ($ optional)</span>
                <input type="number" step="0.01" min="0" className={s.input} value={lotCost} onChange={(e) => setLotCost(e.target.value)} placeholder="14.50" />
              </label>
              <button type="submit" className="tm-btn tm-btn-primary" disabled={busy}>
                Receive Lot &amp; Add to Stock
              </button>
            </form>
          </div>

          <section className={s.panelCard}>
            <h2>Stock Movement Ledger ({data?.stockLedger.length ?? 0})</h2>
            <div className={s.tableWrap}>
              <table className={s.table}>
                <thead>
                  <tr><th>When</th><th>Item</th><th>Reason</th><th>Delta</th><th>Qty</th><th>Operator</th><th>Note</th></tr>
                </thead>
                <tbody>
                  {(data?.stockLedger ?? []).map((entry) => (
                    <tr key={entry.id}>
                      <td>{fmtTime(entry.createdAt)}</td>
                      <td><strong className={s.goldName}>{entry.productName}</strong></td>
                      <td>{entry.reason}</td>
                      <td className={entry.deltaQty >= 0 ? s.valGreen : s.valRed}>
                        {entry.deltaQty >= 0 ? `+${entry.deltaQty}` : entry.deltaQty}
                      </td>
                      <td>{entry.previousQty} → <strong>{entry.newQty}</strong></td>
                      <td>{entry.actor}</td>
                      <td className={s.muted}>{entry.note || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: COUNT SHEET & WASTE */}
      {view === "counts" && (
        <div className={s.stack}>
          <div className={s.twoCol}>
            <section className={s.panelCard}>
              <div className={s.catHead}>
                <div>
                  <h2>Physical Cooler Count Sheet</h2>
                  <span className={s.muted}>Enter actual counted stock; commit all variances in one click.</span>
                </div>
                <div className={s.catBulkBtns}>
                  <select className={s.input} value={countCategory} onChange={(e) => setCountCategory(e.target.value)}>
                    <option value="all">All Categories</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                  <button type="button" className="tm-btn tm-btn-primary" disabled={busy} onClick={() => void commitCountSheet()}>
                    Commit Counts
                  </button>
                </div>
              </div>

              <div className={s.countScroll}>
                <table className={s.table}>
                  <thead>
                    <tr><th>Cut</th><th>System</th><th>Actual Count</th><th>Variance</th></tr>
                  </thead>
                  <tbody>
                    {countProducts.map((p) => {
                      const raw = countDrafts[p.id] ?? "";
                      const diff = raw.trim() !== "" && Number.isFinite(Number(raw)) ? Number(raw) - p.stockQuantity : null;
                      return (
                        <tr key={p.id}>
                          <td><strong className={s.goldName}>{p.name}</strong> <span className={s.subMeta}>({p.categoryName})</span></td>
                          <td>{p.stockQuantity}</td>
                          <td>
                            <input
                              type="number"
                              min="0"
                              className={s.parInput}
                              placeholder={String(p.stockQuantity)}
                              value={raw}
                              onChange={(e) => setCountDrafts((prev) => ({ ...prev, [p.id]: e.target.value }))}
                            />
                          </td>
                          <td className={diff === null ? s.muted : diff >= 0 ? s.valGreen : s.valRed}>
                            {diff === null ? "—" : diff >= 0 ? `+${diff}` : diff}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            <form className={s.panelCard} onSubmit={handleWasteSubmit}>
              <h2>Log Trim / Spoilage Waste</h2>
              <p className={s.muted}>Deducts stock immediately and records a reason-coded waste entry in the ledger.</p>
              <label className={s.field}>
                <span>Product</span>
                <select className={s.input} value={wasteProductId} onChange={(e) => setWasteProductId(e.target.value)}>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.categoryName} — {p.name} ({p.stockQuantity})
                    </option>
                  ))}
                </select>
              </label>
              <div className={s.twoCol}>
                <label className={s.field}>
                  <span>Waste Reason</span>
                  <select className={s.input} value={wasteReason} onChange={(e) => setWasteReason(e.target.value)}>
                    <option value="trim">Trim Loss</option>
                    <option value="spoilage">Spoilage / Past Date</option>
                    <option value="damaged">Damaged Package</option>
                    <option value="sample">Counter Sample</option>
                  </select>
                </label>
                <label className={s.field}>
                  <span>Qty Removed</span>
                  <input type="number" min="0.5" step="0.5" className={s.input} value={wasteQty} onChange={(e) => setWasteQty(e.target.value)} required />
                </label>
              </div>
              <label className={s.field}>
                <span>Note</span>
                <input className={s.input} value={wasteNote} onChange={(e) => setWasteNote(e.target.value)} placeholder="e.g. Heavy fat cap trim on prime ribeye subprimal" />
              </label>
              <button type="submit" className="tm-btn tm-btn-primary" disabled={busy}>
                Record Waste
              </button>
            </form>
          </div>
        </div>
      )}

      {/* TAB 4: COMPLIANCE LOGS (COOLER TEMPS + FSIS GRIND LOG) */}
      {view === "compliance" && (
        <div className={s.stack}>
          <div className={s.twoCol}>
            <form className={s.panelCard} onSubmit={handleTempSubmit}>
              <h2>Cooler &amp; Display Case Temperature Log</h2>
              <p className={s.muted}>Safe ranges: Walk-In &amp; Display Case 32–40°F · Freezer ≤ 0°F · Smokehouse ≥ 140°F.</p>
              <div className={s.twoCol}>
                <label className={s.field}>
                  <span>Unit Name</span>
                  <input className={s.input} value={tempUnitName} onChange={(e) => setTempUnitName(e.target.value)} required />
                </label>
                <label className={s.field}>
                  <span>Unit Type</span>
                  <select className={s.input} value={tempUnitType} onChange={(e) => setTempUnitType(e.target.value as CoolerTempLogEntry["unitType"])}>
                    <option value="cooler">Walk-In Cooler (32–40°F)</option>
                    <option value="display_case">Display Case (32–40°F)</option>
                    <option value="freezer">Walk-In Freezer (≤ 0°F)</option>
                    <option value="smokehouse">Smokehouse / Hot (≥ 140°F)</option>
                  </select>
                </label>
              </div>
              <div className={s.twoCol}>
                <label className={s.field}>
                  <span>Reading (°F)</span>
                  <input type="number" step="0.5" className={s.input} value={tempF} onChange={(e) => setTempF(e.target.value)} required />
                </label>
                <label className={s.field}>
                  <span>Notes</span>
                  <input className={s.input} value={tempNotes} onChange={(e) => setTempNotes(e.target.value)} placeholder="Opening / closing check" />
                </label>
              </div>
              <button type="submit" className="tm-btn tm-btn-primary" disabled={busy}>
                Log Temperature
              </button>

              <div className={s.tableWrap}>
                <table className={s.table}>
                  <thead>
                    <tr><th>When</th><th>Unit</th><th>Temp</th><th>Status</th><th>By</th></tr>
                  </thead>
                  <tbody>
                    {(data?.coolerTempLogs ?? []).map((t) => (
                      <tr key={t.id}>
                        <td>{fmtTime(t.createdAt)}</td>
                        <td><strong>{t.unitName}</strong></td>
                        <td>{t.tempF}°F</td>
                        <td>
                          <span className={s.statusBadge} data-status={t.inRange ? "in-stock" : "out-of-stock"}>
                            {t.inRange ? "In Range" : "Out of Range"}
                          </span>
                        </td>
                        <td>{t.operator}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </form>

            <form className={s.panelCard} onSubmit={handleGrindSubmit}>
              <div className={s.catHead}>
                <div>
                  <h2>USDA / FSIS Ground Meat &amp; Sausage Log</h2>
                  <span className={s.muted}>Track source trim, supplier Est #, lot #, and grinder clean-down.</span>
                </div>
                <button type="button" className={s.bulkBtn} onClick={exportGrindCsv} disabled={!data?.grindLogs.length}>
                  ⬇ Export FSIS CSV
                </button>
              </div>
              <label className={s.field}>
                <span>Source Materials *</span>
                <input className={s.input} value={grindSources} onChange={(e) => setGrindSources(e.target.value)} required />
              </label>
              <div className={s.twoCol}>
                <label className={s.field}>
                  <span>Supplier Est. #</span>
                  <input className={s.input} value={grindEst} onChange={(e) => setGrindEst(e.target.value)} />
                </label>
                <label className={s.field}>
                  <span>Supplier Lot #</span>
                  <input className={s.input} value={grindLots} onChange={(e) => setGrindLots(e.target.value)} placeholder="LOT-9021" />
                </label>
              </div>
              <div className={s.twoCol}>
                <label className={s.field}>
                  <span>Pack Date</span>
                  <input type="date" className={s.input} value={grindPackDate} onChange={(e) => setGrindPackDate(e.target.value)} />
                </label>
                <label className={s.field}>
                  <span>Equipment Sanitized Time</span>
                  <input className={s.input} value={grindCleanTime} onChange={(e) => setGrindCleanTime(e.target.value)} placeholder="08:30 AM" />
                </label>
              </div>
              <label className={s.field}>
                <span>Batch Notes</span>
                <input className={s.input} value={grindNotes} onChange={(e) => setGrindNotes(e.target.value)} placeholder="Triple Play burger grind / fresh Thuringer batch" />
              </label>
              <button type="submit" className="tm-btn tm-btn-primary" disabled={busy}>
                Record Grind Batch
              </button>

              {(data?.grindLogs.length ?? 0) > 0 && (
                <div className={s.tableWrap}>
                  <table className={s.table}>
                    <thead>
                      <tr><th>Batch</th><th>Sources</th><th>Est / Lot</th><th>Cleaned</th><th>By</th></tr>
                    </thead>
                    <tbody>
                      {(data?.grindLogs ?? []).map((g) => (
                        <tr key={g.id}>
                          <td><code>{g.batchCode}</code></td>
                          <td>{g.sourceMaterials}</td>
                          <td>{g.supplierEstNumbers} {g.supplierLotNumbers}</td>
                          <td>{g.equipmentCleanTime || "—"}</td>
                          <td>{g.operator}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
