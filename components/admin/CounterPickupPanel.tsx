"use client";

import { useMemo, useState } from "react";
import { fmt } from "@/lib/cart";
import { calculateOrderPricing } from "@/lib/checkout";
import { menu } from "@/lib/order";
import { calcTicketTotal, ORDER_STATUS_META, type OrderLine, type OrderStatus, type ShopOrder } from "@/lib/orders";
import s from "./CounterPickupPanel.module.css";

interface CounterPickupPanelProps {
  orders: ShopOrder[];
  saving: boolean;
  onPatch: (
    id: string,
    patch: { status?: OrderStatus; items?: OrderLine[]; staffNote?: string; customerNotified?: boolean },
    message: string,
  ) => Promise<void>;
  onOpenWalkIn: () => void;
}

function parseBarcode(raw: string, mode: "price" | "weight"): number | null {
  const digits = raw.replace(/\D/g, "");
  if ((digits.length === 12 || digits.length === 13) && digits.startsWith("2")) {
    const val = Number(digits.slice(6, 11));
    if (Number.isFinite(val) && val > 0) return mode === "weight" ? val / 1000 : val / 100;
  }
  const direct = Number(raw);
  return Number.isFinite(direct) && direct > 0 ? direct : null;
}

export function CounterPickupPanel({ orders, saving, onPatch, onOpenWalkIn }: CounterPickupPanelProps) {
  const [query, setQuery] = useState("");
  const [scope, setScope] = useState<"open" | "all">("open");
  const [selectedId, setSelectedId] = useState<string>("");

  const openCount = useMemo(
    () => orders.filter((o) => o.status !== "completed" && o.status !== "cancelled").length,
    [orders],
  );

  const visibleOrders = useMemo(() => {
    const q = query.trim().toLowerCase();
    const digitsQ = q.replace(/\D/g, "");
    return orders.filter((o) => {
      if (scope === "open" && (o.status === "completed" || o.status === "cancelled")) return false;
      if (!q) return true;
      const phoneDigits = o.customer.phone.replace(/\D/g, "");
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.customer.name.toLowerCase().includes(q) ||
        o.customer.email.toLowerCase().includes(q) ||
        o.customer.phone.toLowerCase().includes(q) ||
        (digitsQ.length >= 3 && phoneDigits.includes(digitsQ))
      );
    });
  }, [orders, scope, query]);

  const active = useMemo(
    () => visibleOrders.find((o) => o.id === selectedId) ?? visibleOrders[0] ?? null,
    [visibleOrders, selectedId],
  );

  return (
    <div className={s.wrap}>
      {/* TOP SEARCH & ACTION BAR (Hofherr Style) */}
      <div className={s.topBar}>
        <input
          type="search"
          className={s.searchInput}
          placeholder="Search by phone number (e.g. 847-555-0142 or 0142), name, email, or order #…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button
          type="button"
          className={s.scopeBtn}
          data-active={scope === "open" || undefined}
          onClick={() => setScope("open")}
        >
          NOT COMPLETED ({openCount})
        </button>
        <button
          type="button"
          className={s.scopeBtn}
          data-active={scope === "all" || undefined}
          onClick={() => setScope("all")}
        >
          ALL ORDERS ({orders.length})
        </button>
        <button type="button" className={s.walkInBtn} onClick={onOpenWalkIn}>
          🥩 + NEW WALK-IN SALE
        </button>
      </div>

      {/* 2-COLUMN SPLIT: PICKUP QUEUE | SELECTED ORDER COUNTER VIEW */}
      <div className={s.split}>
        <aside className={s.queueCol} aria-label="Pickup queue">
          <div className={s.queueHead}>
            <span>PICKUP QUEUE</span>
            <strong>{visibleOrders.length}</strong>
          </div>
          {visibleOrders.length === 0 ? (
            <p className={s.emptyQueue}>No orders in this view.</p>
          ) : (
            <ul className={s.queueList}>
              {visibleOrders.map((o) => {
                const isSelected = active?.id === o.id;
                const meta = ORDER_STATUS_META[o.status];
                return (
                  <li key={o.id}>
                    <button
                      type="button"
                      className={s.queueCard}
                      data-active={isSelected || undefined}
                      onClick={() => setSelectedId(o.id)}
                    >
                      <div className={s.qTop}>
                        <strong>{o.customer.name}</strong>
                        <span className={s.qStatus} data-tone={meta.tone}>{meta.label.toUpperCase()}</span>
                      </div>
                      <div className={s.qBot}>
                        <span>{o.orderNumber} · {o.items.length} items</span>
                        <span className={s.storePill}>
                          {o.mode === "delivery" ? "Delivery Van" : "Counter Pickup"}
                        </span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </aside>

        <section className={s.detailCol} aria-label="Counter pickup settle bill">
          {!active ? (
            <div className={s.emptyDetail}>Select a customer from the Pickup Queue on the left.</div>
          ) : (
            <CounterOrderWorkspace key={active.id} order={active} saving={saving} onPatch={onPatch} />
          )}
        </section>
      </div>
    </div>
  );
}

function CounterOrderWorkspace({
  order,
  saving,
  onPatch,
}: {
  order: ShopOrder;
  saving: boolean;
  onPatch: CounterPickupPanelProps["onPatch"];
}) {
  const [items, setItems] = useState<OrderLine[]>(() => order.items.map((it) => ({ ...it })));
  const [targetIdx, setTargetIdx] = useState(0);
  const [barcode, setBarcode] = useState("");
  const [labelMode, setLabelMode] = useState<"price" | "weight">("price");
  const [scanMsg, setScanMsg] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [addSearch, setAddSearch] = useState("");

  const addCatalog = useMemo(() => {
    const q = addSearch.trim().toLowerCase();
    return menu
      .flatMap((c) => c.items.map((it) => ({ id: it.id, name: it.name, unit: c.unit, cat: c.name })))
      .filter((it) => !q || `${it.name} ${it.cat}`.toLowerCase().includes(q))
      .slice(0, 18);
  }, [addSearch]);

  const weighedSum = calcTicketTotal(items);
  const livePricing = calculateOrderPricing(items, {
    deliveryFeeLabel: order.delivery?.fee,
    paymentFlow: order.pricing?.paymentFlow ?? "pay_at_counter",
    useFinalPrices: weighedSum > 0,
  });
  const subtotal = livePricing.subtotal;
  const tax = livePricing.taxTotal;
  const grandTotal = livePricing.estTotal;
  const depositCredit = order.pricing?.depositAmount ?? 0;
  const balanceDue = Math.max(0, Number((grandTotal - depositCredit).toFixed(2)));

  function applyScan(e: React.FormEvent) {
    e.preventDefault();
    const parsed = parseBarcode(barcode, labelMode);
    const target = items[targetIdx];
    if (!target || parsed === null) {
      setScanMsg("Enter a valid 12-digit Hobart/CAS scale barcode or numeric value.");
      return;
    }
    const nextItems = items.map((it, idx) =>
      idx === targetIdx
        ? labelMode === "price"
          ? { ...it, finalPrice: Number(parsed.toFixed(2)) }
          : { ...it, actualWeightLb: Number(parsed.toFixed(2)) }
        : it,
    );
    setItems(nextItems);
    setBarcode("");
    setScanMsg(
      `Applied ${labelMode === "price" ? `$${parsed.toFixed(2)}` : `${parsed.toFixed(2)} lb`} to ${target.name}. Click Save Weights or Complete to persist.`,
    );
  }

  function appendCounterItem(item: { id: string; name: string; unit: "lb" | "each" }) {
    setItems((prev) => [...prev, { id: item.id, name: item.name, unit: item.unit, qty: 1, note: "Added at pickup" }]);
    setScanMsg(`Added ${item.name} to ${order.orderNumber}.`);
  }

  return (
    <div className={s.workspace}>
      {/* GIANT CUSTOMER HEADER (Hofherr Style) */}
      <div className={s.custHead}>
        <div>
          <span className={s.kicker}>COUNTER PICKUP &amp; SETTLE BILL · {order.orderNumber}</span>
          <h2 className={s.bigName}>{order.customer.name.toUpperCase()}</h2>
          <div className={s.contactRow}>
            <a href={`tel:${order.customer.phone.replace(/\D/g, "")}`}>📞 {order.customer.phone}</a>
            {order.customer.email && <span>✉️ {order.customer.email}</span>}
          </div>
        </div>
        <div className={s.headRight}>
          <strong>Thuringer Meats (Arlington Heights)</strong>
          <span>{order.mode === "delivery" ? `Delivery (${order.delivery?.town})` : "Pickup"}: {order.scheduledDate} · {order.scheduledWindow}</span>
          <span className={s.payBadge}>
            {depositCredit > 0
              ? `✓ $${depositCredit.toFixed(2)} Deposit Credit Loaded`
              : "💳 Pay at Counter"}
          </span>
        </div>
      </div>

      {/* ORDER NOTE BOX */}
      {(order.butcherNote || order.bigOrderSummary) && (
        <div className={s.noteBox}>
          <strong>Order Note:</strong> {order.butcherNote || order.bigOrderSummary}
        </div>
      )}

      {/* SCAN ITEM BARCODE PANEL (Exact Hofherr Block) */}
      <form className={s.scanCard} onSubmit={applyScan}>
        <div className={s.scanCardHead}>
          <strong>🏷️ Scan Item Barcode</strong>
          <span>Scan a Hobart / CAS sticker or enter weight/price to weigh an item</span>
        </div>
        <div className={s.scanRow}>
          <select
            className={s.selectTarget}
            value={targetIdx}
            onChange={(e) => setTargetIdx(Number(e.target.value))}
            aria-label="Select cut to weigh"
          >
            {items.map((it, idx) => (
              <option key={`${it.id}-${idx}`} value={idx}>
                {it.name} ({fmt(it.qty, it.unit)})
              </option>
            ))}
          </select>
          <input
            className={s.barcodeInput}
            placeholder="Scan scale barcode sticker (12/13 digits) + Enter"
            value={barcode}
            onChange={(e) => setBarcode(e.target.value)}
          />
          <button
            type="button"
            className={s.modeBtn}
            data-active={labelMode === "price" || undefined}
            onClick={() => setLabelMode("price")}
          >
            $ Price Label
          </button>
          <button
            type="button"
            className={s.modeBtn}
            data-active={labelMode === "weight" || undefined}
            onClick={() => setLabelMode("weight")}
          >
            lb Weight Label
          </button>
          <button type="submit" className={s.modeBtn}>Apply Scan</button>
        </div>
        {scanMsg && <p className={s.scanMsg}>{scanMsg}</p>}
      </form>

      {/* EXPANDABLE "ADD BUTCHER SHOP ITEMS TO ORDER" BAR */}
      <div className={s.addItemsCard}>
        <button type="button" className={s.addToggle} onClick={() => setAddOpen((v) => !v)}>
          <div>
            <strong>🥩 ADD BUTCHER SHOP ITEMS TO ORDER {order.orderNumber}</strong>
            <span>Click to open the Thuringer Meats counter menu if the customer wants to add anything at pickup</span>
          </div>
          <span className={s.addPill}>{addOpen ? "▲ Hide Menu" : "▼ Add Items"}</span>
        </button>
        {addOpen && (
          <div className={s.addDrawer}>
            <input
              type="search"
              className={s.barcodeInput}
              placeholder="Search counter items to add…"
              value={addSearch}
              onChange={(e) => setAddSearch(e.target.value)}
            />
            <div className={s.addGrid}>
              {addCatalog.map((it) => (
                <button key={it.id} type="button" onClick={() => appendCounterItem(it)}>
                  <strong>{it.name}</strong>
                  <span>+ Add ({it.unit})</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* WEIGH & SETTLE LINES */}
      <div className={s.linesCard}>
        <div className={s.linesHead}>
          <div>
            <strong>Order {order.orderNumber} · Weigh at Pickup</strong>
            <span className={s.statusTag} data-tone={ORDER_STATUS_META[order.status].tone}>
              {ORDER_STATUS_META[order.status].label}
            </span>
          </div>
          <div className={s.totalsBox}>
            <span>
              {weighedSum > 0 ? "Weighed" : "Est."} ${subtotal.toFixed(2)} + Split Tax ${tax.toFixed(2)}
              {livePricing.deliveryFee > 0 ? ` + Deliv $${livePricing.deliveryFee.toFixed(2)}` : ""}
            </span>
            {depositCredit > 0 ? (
              <>
                <span className={s.creditDeduction}>
                  Gross ${grandTotal.toFixed(2)} − ${depositCredit.toFixed(2)} Deposit Credit
                </span>
                <strong>Balance Due ${balanceDue.toFixed(2)}</strong>
              </>
            ) : (
              <strong>Total ${grandTotal.toFixed(2)}</strong>
            )}
          </div>
        </div>

        <ul className={s.weighList}>
          {items.map((it, idx) => (
            <li key={`${it.id}-${idx}`} className={s.weighRow}>
              <div>
                <strong className={s.goldCut}>{it.name}</strong>
                <span>Ordered: {fmt(it.qty, it.unit)}{it.note ? ` · ${it.note}` : ""}</span>
              </div>
              <div className={s.weighInputs}>
                <label>
                  Weighed (lb)
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    value={it.actualWeightLb ?? ""}
                    onChange={(e) => {
                      const v = e.target.value === "" ? undefined : Number(e.target.value);
                      setItems((prev) => prev.map((x, i) => (i === idx ? { ...x, actualWeightLb: v } : x)));
                    }}
                  />
                </label>
                <label>
                  Final ($)
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    value={it.finalPrice ?? ""}
                    onChange={(e) => {
                      const v = e.target.value === "" ? undefined : Number(e.target.value);
                      setItems((prev) => prev.map((x, i) => (i === idx ? { ...x, finalPrice: v } : x)));
                    }}
                  />
                </label>
              </div>
            </li>
          ))}
        </ul>

        <div className={s.actionBar}>
          <button
            type="button"
            className={s.modeBtn}
            disabled={saving}
            onClick={() => void onPatch(order.id, { items }, `Saved weights for ${order.orderNumber}.`)}
          >
            💾 Save Weights
          </button>
          <button
            type="button"
            className={s.modeBtn}
            disabled={saving}
            onClick={() =>
              void onPatch(
                order.id,
                { items, status: "ready", customerNotified: true },
                `${order.orderNumber} marked Weighed & Ready.`,
              )
            }
          >
            ✓ Mark Ready &amp; Notify
          </button>
          <button
            type="button"
            className={s.settleBtn}
            disabled={saving}
            onClick={() =>
              void onPatch(
                order.id,
                { items, status: "completed", customerNotified: true },
                depositCredit > 0
                  ? `${order.orderNumber} settled ($${grandTotal.toFixed(2)} − $${depositCredit.toFixed(2)} credit = $${balanceDue.toFixed(2)} collected).`
                  : `${order.orderNumber} settled & picked up ($${grandTotal.toFixed(2)}).`,
              )
            }
          >
            {depositCredit > 0
              ? `💳 Collect Balance $${balanceDue.toFixed(2)} (after $${depositCredit.toFixed(2)} credit)`
              : `💳 Paid & Picked Up ($${grandTotal.toFixed(2)})`}
          </button>
        </div>
      </div>
    </div>
  );
}

