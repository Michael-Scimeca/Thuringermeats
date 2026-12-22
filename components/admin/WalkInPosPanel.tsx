"use client";

import Image from "next/image";
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { CategoryIconMedallion } from "@/components/CategoryIconMedallion";
import { menu } from "@/lib/order";
import { counterName, getCategoryColor } from "@/lib/products";
import type { ShopOrder } from "@/lib/orders";
import { DELIVERY_TOWNS } from "@/lib/seo-settings";
import { shop } from "@/lib/site";
import s from "./WalkInPosPanel.module.css";

interface PosLine {
  key: string;
  id: string;
  name: string;
  category: string;
  unit: "lb" | "each";
  qty: number;
  weightLb: number;
  unitPrice: number;
  note: string;
}

interface MatchedCustomer {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  favoriteCut: string;
  loyaltyStamps: number;
  orderCount: number;
}

interface UsualCut {
  id: string;
  name: string;
  count: number;
  unit: "lb" | "each";
}

interface CompletedReceipt {
  orderNumber: string;
  channel: "walkin" | "phone_pickup" | "delivery";
  tender: "card" | "cash" | "pay_later";
  customerName: string;
  subtotalCents: number;
  taxCents: number;
  totalCents: number;
  changeCents: number;
  lines: PosLine[];
}

const GROCERY_TAX_RATE = 0.0225;
const AREA_CODES = ["847", "224", "630", "312"] as const;
const QUICK_WEIGHTS = [0.5, 1.0, 1.25, 1.5, 2.0, 3.0] as const;
const WINDOWS = ["9:00 AM – 11:00 AM", "11:00 AM – 2:00 PM", "2:00 PM – 5:00 PM"];

const MOST_COMMON_NAMES = [
  "Ribeye (Delmonico/Spencer)",
  "NY Strip (Kansas City/Shell)",
  "Filet Mignon (Beef Tenderloin)",
  "Bone-In Ribeye (Cowboy Cut)",
  "Smoked Thuringer",
  "Knackwurst",
  "Black Forest Bratwurst",
  "Triple Play Burger",
  "Smoked Pork Chops (Kassler Chops)",
  "German Potato Salad",
  "Cooked Sauerkraut",
  "Rouladen",
];

const CHANGE_DENOMS = [
  { label: "$20", cents: 2000 },
  { label: "$10", cents: 1000 },
  { label: "$5", cents: 500 },
  { label: "$1", cents: 100 },
  { label: "25¢", cents: 25 },
  { label: "10¢", cents: 10 },
  { label: "5¢", cents: 5 },
  { label: "1¢", cents: 1 },
] as const;

function breakdownChange(totalCents: number) {
  let rem = Math.max(0, Math.round(totalCents));
  const out: { label: string; count: number }[] = [];
  for (const d of CHANGE_DENOMS) {
    const count = Math.floor(rem / d.cents);
    if (count > 0) {
      out.push({ label: d.label, count });
      rem -= count * d.cents;
    }
  }
  return out;
}

const fmtMoney = (cents: number) => `$${(cents / 100).toFixed(2)}`;

function formatPhone(raw: string) {
  const d = raw.replace(/\D/g, "").slice(0, 10);
  if (d.length <= 3) return d;
  if (d.length <= 6) return `(${d.slice(0, 3)}) ${d.slice(3)}`;
  return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
}

function lineCents(l: PosLine) {
  return Math.round((l.unit === "lb" ? l.weightLb : l.qty) * l.unitPrice * 100);
}

function parseScaleCode(raw: string, mode: "price" | "weight"): { plu: string; val: number } | null {
  const digits = raw.replace(/\D/g, "");
  if ((digits.length === 12 || digits.length === 13) && digits.startsWith("2")) {
    const plu = digits.slice(1, 6);
    const num = Number(digits.slice(6, 11));
    if (Number.isFinite(num) && num > 0) {
      return { plu, val: mode === "weight" ? num / 1000 : num / 100 };
    }
  }
  return null;
}

export function WalkInPosPanel({ onCreated }: { onCreated: (order: ShopOrder) => void }) {
  const [channel, setChannel] = useState<"walkin" | "phone_pickup" | "delivery">("walkin");
  const [tender, setTender] = useState<"card" | "cash" | "pay_later">("card");
  const [reader, setReader] = useState("Counter Reader · 624 Arthur Ave (online)");

  // Customer lookup
  const [phone, setPhone] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [email, setEmail] = useState("");
  const [matched, setMatched] = useState<MatchedCustomer | null>(null);
  const [suggestions, setSuggestions] = useState<{ id: string; name: string; email: string; phone: string }[]>([]);
  const [usualItems, setUsualItems] = useState<UsualCut[]>([]);

  // Phone / Delivery schedule
  const [scheduledDate, setScheduledDate] = useState("Today");
  const [scheduledWindow, setScheduledWindow] = useState(WINDOWS[1]);
  const [town, setTown] = useState<string>(DELIVERY_TOWNS[0]);
  const [address, setAddress] = useState("");
  const [orderNote, setOrderNote] = useState("");

  // Barcode / Scale / Category rail
  const [activeGroup, setActiveGroup] = useState<string>("popular");
  const [scanInput, setScanInput] = useState("");
  const [barcodeMode, setBarcodeMode] = useState<"price" | "weight">("price");
  const [scaleStatus, setScaleStatus] = useState<string>("");
  const [cameraHint, setCameraHint] = useState(false);

  // Ticket & Tender
  const [lines, setLines] = useState<PosLine[]>([]);
  const [expandedKey, setExpandedKey] = useState<string | null>(null);
  const [cashTendered, setCashTendered] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState<CompletedReceipt | null>(null);

  const digits = phone.replace(/\D/g, "");
  useEffect(() => {
    const byPhone = digits.length >= 10;
    const byName = !byPhone && customerName.trim().length >= 2;
    if (!byPhone && !byName) return;

    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      const qs = byPhone
        ? `phone=${encodeURIComponent(digits)}`
        : `name=${encodeURIComponent(customerName.trim())}`;
      fetch(`/api/admin/walkin?${qs}`, { signal: controller.signal, cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((data: {
          customer?: MatchedCustomer | null;
          suggestions?: { id: string; name: string; email: string; phone: string }[];
          usualItems?: UsualCut[];
        } | null) => {
          if (controller.signal.aborted || !data) return;
          setMatched(data.customer ?? null);
          setSuggestions(data.suggestions ?? []);
          setUsualItems(data.usualItems ?? []);
          if (data.customer) {
            if (!customerName.trim()) setCustomerName(data.customer.name);
            if (!email.trim() && data.customer.email) setEmail(data.customer.email);
            if (!address.trim() && data.customer.address) setAddress(data.customer.address);
          }
        })
        .catch(() => {});
    }, byPhone ? 60 : 220);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [digits, customerName, email, address]);

  const allFlatItems = useMemo(
    () =>
      menu.flatMap((c) =>
        c.items.map((it) => ({
          id: it.id,
          name: it.name,
          categoryId: c.id,
          categoryName: c.name,
          unit: c.unit,
          photo: it.photo ?? c.photo,
          defaultPrice: it.price,
        })),
      ),
    [],
  );

  const visibleItems = useMemo(() => {
    const q = scanInput.trim().toLowerCase();
    if (q && /[a-z]/i.test(q)) {
      return allFlatItems.filter((it) => `${it.name} ${it.categoryName}`.toLowerCase().includes(q));
    }
    if (activeGroup === "popular") {
      const picks = MOST_COMMON_NAMES.map((name) =>
        allFlatItems.find((it) => it.name.toLowerCase() === name.toLowerCase()),
      ).filter((x): x is NonNullable<typeof x> => Boolean(x));
      return picks.length ? picks : allFlatItems.slice(0, 12);
    }
    if (activeGroup === "all") return allFlatItems;
    return allFlatItems.filter((it) => it.categoryId === activeGroup);
  }, [allFlatItems, activeGroup, scanInput]);

  function addCatalogItem(item: {
    id: string;
    name: string;
    categoryName: string;
    unit: "lb" | "each";
    defaultPrice: number;
  }) {
    setError("");
    setReceipt(null);
    setLines((prev) => {
      const existingIdx = prev.findIndex((l) => l.id === item.id && l.unit === "each");
      if (existingIdx >= 0) {
        return prev.map((l, i) => (i === existingIdx ? { ...l, qty: l.qty + 1 } : l));
      }
      const key = `${item.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      if (item.unit === "lb") setExpandedKey(key);
      return [
        {
          key,
          id: item.id,
          name: item.name,
          category: item.categoryName,
          unit: item.unit,
          qty: 1,
          weightLb: 1.0,
          unitPrice: item.defaultPrice,
          note: "",
        },
        ...prev,
      ];
    });
  }

  function handleApplyScan(e?: React.FormEvent) {
    e?.preventDefault();
    const parsed = parseScaleCode(scanInput, barcodeMode);
    if (parsed) {
      const key = `scan-${Date.now()}`;
      setLines((prev) => [
        {
          key,
          id: `plu-${parsed.plu}`,
          name: `Scale Label PLU #${parsed.plu}`,
          category: "Counter Scale",
          unit: barcodeMode === "weight" ? "lb" : "each",
          qty: 1,
          weightLb: barcodeMode === "weight" ? parsed.val : 1,
          unitPrice: barcodeMode === "weight" ? 19.99 : parsed.val,
          note: `Scanned ${barcodeMode} label ${scanInput.trim()}`,
        },
        ...prev,
      ]);
      setScanInput("");
      return;
    }
    if (visibleItems.length === 1) {
      addCatalogItem(visibleItems[0]);
      setScanInput("");
    }
  }

  function handleConnectScale() {
    const hasSerial = typeof navigator !== "undefined" && "serial" in navigator;
    setScaleStatus(
      hasSerial
        ? "USB Scale ready — plug in Hobart / CAS serial scale in Chrome/Edge, or type weights directly."
        : "USB Scale requires desktop Chrome/Edge. Type exact weights or scan Hobart/CAS labels directly.",
    );
  }

  const subtotalCents = useMemo(() => lines.reduce((sum, l) => sum + lineCents(l), 0), [lines]);
  const taxCents = Math.round(subtotalCents * GROCERY_TAX_RATE);
  const totalCents = subtotalCents + taxCents;
  const cashInCents = Math.round((Number(cashTendered) || 0) * 100);
  const changeCents = tender === "cash" ? Math.max(0, cashInCents - totalCents) : 0;
  const changeChips = useMemo(() => breakdownChange(changeCents), [changeCents]);

  async function completeSale() {
    if (lines.length === 0) {
      setError("Tap a cut or scan a label to start this counter ticket.");
      return;
    }
    if (channel !== "walkin" && (!customerName.trim() || !phone.trim())) {
      setError("Phone pickup & delivery orders need customer name and phone.");
      return;
    }
    if (tender === "cash" && cashInCents > 0 && cashInCents < totalCents) {
      setError(`Cash tendered (${fmtMoney(cashInCents)}) is less than total due (${fmtMoney(totalCents)}).`);
      return;
    }

    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: channel === "delivery" ? "delivery" : "pickup",
          scheduledDate: channel === "walkin" ? "Walk-In (In-Store)" : scheduledDate,
          scheduledWindow: channel === "walkin" ? "Counter POS" : scheduledWindow,
          customer: {
            name: customerName.trim() || "Walk-In Customer",
            phone: phone.trim() || shop.phone,
            email: email.trim(),
            reachBy: "call",
          },
          delivery:
            channel === "delivery"
              ? { town, fee: "$5", address: address.trim(), driverNotes: orderNote.trim() }
              : undefined,
          butcherNote: [
            channel === "walkin" ? `Walk-In POS (${tender.toUpperCase()})` : "Phone / Counter Ticket",
            orderNote.trim(),
          ]
            .filter(Boolean)
            .join(" · "),
          items: lines.map((l) => ({
            id: l.id,
            name: l.name,
            unit: l.unit,
            qty: l.unit === "lb" ? l.weightLb : l.qty,
            note: l.note,
            actualWeightLb: l.unit === "lb" ? l.weightLb : undefined,
            finalPrice: Number((lineCents(l) / 100).toFixed(2)),
          })),
        }),
      });
      if (!res.ok) throw new Error();
      const created = (await res.json()) as ShopOrder;

      let finalOrder = created;
      if (channel === "walkin" && tender !== "pay_later") {
        const patchRes = await fetch("/api/orders", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: created.id,
            status: "completed",
            staffNote: `Paid ${fmtMoney(totalCents)} via ${tender.toUpperCase()} on ${reader}.`,
          }),
        });
        if (patchRes.ok) finalOrder = (await patchRes.json()) as ShopOrder;
      }

      onCreated(finalOrder);
      setReceipt({
        orderNumber: finalOrder.orderNumber,
        channel,
        tender,
        customerName: finalOrder.customer.name,
        subtotalCents,
        taxCents,
        totalCents,
        changeCents,
        lines: [...lines],
      });
      setLines([]);
      setCashTendered("");
      setOrderNote("");
    } catch {
      setError("Could not complete sale. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={s.posCard}>
      {/* HEADER BAR (Hofherr "NEW WALK-IN SALE") */}
      <div className={s.posHead}>
        <div className={s.posTitleRow}>
          <span className={s.crestDot}>🥩</span>
          <h2>NEW WALK-IN SALE</h2>
          <p>Tap any item to add, weigh live on the scale or scan a barcode, then take card or cash. Tax is calculated automatically.</p>
        </div>
        <div className={s.channelPills} role="group" aria-label="Order channel">
          <button type="button" data-active={channel === "walkin" || undefined} onClick={() => { setChannel("walkin"); setTender("card"); }}>
            Walk-In
          </button>
          <button type="button" data-active={channel === "phone_pickup" || undefined} onClick={() => { setChannel("phone_pickup"); setTender("pay_later"); }}>
            Phone Pickup
          </button>
          <button type="button" data-active={channel === "delivery" || undefined} onClick={() => { setChannel("delivery"); setTender("pay_later"); }}>
            Van Delivery
          </button>
        </div>
      </div>

      {/* CUSTOMER PHONE & NAME ROW */}
      <div className={s.customerRow}>
        <span className={s.storeBadge}>
          <span>🥩</span> Thuringer Meats
        </span>

        <div className={s.custField}>
          <div className={s.custLabelRow}>
            <label htmlFor="wk-phone">📞 CUSTOMER PHONE <em>(optional)</em></label>
            <span className={s.areaChips}>
              {AREA_CODES.map((c) => (
                <button key={c} type="button" onClick={() => setPhone(`(${c}) `)}>{c}</button>
              ))}
            </span>
          </div>
          <input
            id="wk-phone"
            type="tel"
            className={s.custInput}
            placeholder="(847) 555-1234"
            value={phone}
            onChange={(e) => {
              const next = formatPhone(e.target.value);
              setPhone(next);
              if (next.replace(/\D/g, "").length < 7) {
                setMatched(null);
                setUsualItems([]);
              }
            }}
          />
        </div>

        <div className={s.custField}>
          <div className={s.custLabelRow}>
            <label htmlFor="wk-name">👤 CUSTOMER NAME <em>(optional)</em></label>
            {matched && <span className={s.matchedPill}>✓ {matched.orderCount} orders · {matched.loyaltyStamps} stamps</span>}
          </div>
          <input
            id="wk-name"
            type="text"
            className={s.custInput}
            placeholder="First & last name"
            value={customerName}
            onChange={(e) => {
              setCustomerName(e.target.value);
              if (e.target.value.trim().length < 2) {
                setMatched(null);
                setSuggestions([]);
                setUsualItems([]);
              }
            }}
          />
          {suggestions.length > 1 && !matched && (
            <div className={s.suggestRow}>
              {suggestions.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setCustomerName(c.name);
                    setPhone(formatPhone(c.phone));
                    setEmail(c.email);
                    setSuggestions([]);
                  }}
                >
                  {c.name} ({c.phone || c.email})
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* SPOKEN NOTICE + FOREST GREEN TAX BANNER */}
      <p className={s.spokenCue}>
        Say: &ldquo;Name and number are optional. We save them with the order so we can find it later and text you when it&apos;s ready. No marketing texts unless you sign up for them.&rdquo;
      </p>

      <div className={s.taxBanner}>
        Selling at <strong>{shop.name} · {shop.street}, {shop.city}</strong>. Tax: 2.25% on groceries (raw meat, deli, cold prepared foods) and 10.00% on hot/prepared food &amp; catering. Card sales go to this counter&apos;s reader.
      </div>

      {/* RETURNING CUSTOMER USUALS */}
      {(matched?.favoriteCut || usualItems.length > 0) && (
        <div className={s.usualBar}>
          <span>⚡ {matched?.name}&apos;s Usual Cuts:</span>
          {usualItems.map((u) => {
            const found = allFlatItems.find((f) => f.id === u.id);
            return (
              <button
                key={u.id}
                type="button"
                onClick={() =>
                  addCatalogItem(
                    found ?? { id: u.id, name: u.name, categoryName: "Usual", unit: u.unit, defaultPrice: 14.99 },
                  )
                }
              >
                + {u.name} ({u.count}×)
              </button>
            );
          })}
          {matched?.favoriteCut && <em>Fav: {matched.favoriteCut}</em>}
        </div>
      )}

      {/* EXTRA SCHEDULE ROW FOR PHONE PICKUP / DELIVERY */}
      {channel !== "walkin" && (
        <div className={s.schedRow}>
          <label className={s.miniField}>
            <span>Scheduled Day</span>
            <input className={s.input} value={scheduledDate} onChange={(e) => setScheduledDate(e.target.value)} />
          </label>
          <label className={s.miniField}>
            <span>Window</span>
            <select className={s.input} value={scheduledWindow} onChange={(e) => setScheduledWindow(e.target.value)}>
              {WINDOWS.map((w) => <option key={w}>{w}</option>)}
            </select>
          </label>
          {channel === "delivery" && (
            <>
              <label className={s.miniField}>
                <span>Town</span>
                <select className={s.input} value={town} onChange={(e) => setTown(e.target.value)}>
                  {DELIVERY_TOWNS.map((t) => <option key={t}>{t}</option>)}
                </select>
              </label>
              <label className={s.miniField}>
                <span>Street Address</span>
                <input className={s.input} value={address} onChange={(e) => setAddress(e.target.value)} placeholder="123 N Vail Ave" />
              </label>
            </>
          )}
        </div>
      )}

      {/* BARCODE & SCALE ACTION BAR (Exact Hofherr Toolbar) */}
      <form className={s.scanToolbar} onSubmit={handleApplyScan}>
        <input
          type="search"
          className={s.scanInput}
          placeholder={`Search ${allFlatItems.length} items or scan scale barcode (12/13 digits)`}
          value={scanInput}
          onChange={(e) => setScanInput(e.target.value)}
        />
        <button
          type="button"
          className={s.toolBtn}
          data-active={barcodeMode === "price" || undefined}
          onClick={() => setBarcodeMode("price")}
        >
          $ Price Label
        </button>
        <button
          type="button"
          className={s.toolBtn}
          data-active={barcodeMode === "weight" || undefined}
          onClick={() => setBarcodeMode("weight")}
        >
          lb Weight Label
        </button>
        <button type="submit" className={s.toolBtn}>Apply Scan</button>
        <button type="button" className={s.toolBtn} onClick={() => setCameraHint((v) => !v)}>
          📷 Camera Scan
        </button>
        <button type="button" className={s.toolBtn} onClick={handleConnectScale}>
          ⚖️ Connect USB Scale
        </button>
      </form>

      {(scaleStatus || cameraHint) && (
        <div className={s.helperStrip}>
          {scaleStatus || "Point a USB/Bluetooth barcode scanner at a Hobart/CAS label — or enter the 12-digit barcode above and press Apply Scan."}
        </div>
      )}

      {/* 3-COLUMN HOFHERR POS WORKSPACE: LEFT RAIL | CENTER CUT TILES | RIGHT CHECKOUT */}
      <div className={s.threeColPos}>
        {/* 1. LEFT VERTICAL CATEGORY RAIL */}
        <nav className={s.catRail} aria-label="Walk-in categories">
          <button
            type="button"
            className={s.railBtn}
            data-active={activeGroup === "popular" || undefined}
            onClick={() => { setActiveGroup("popular"); setScanInput(""); }}
          >
            <span className={s.railIcon}>★</span>
            <span>Most Common</span>
          </button>
          <button
            type="button"
            className={s.railBtn}
            data-active={activeGroup === "all" || undefined}
            onClick={() => { setActiveGroup("all"); setScanInput(""); }}
          >
            <span className={s.railIcon}>🥩</span>
            <span>All Items ({allFlatItems.length})</span>
          </button>
          {menu.map((c) => (
            <button
              key={c.id}
              type="button"
              className={s.railBtn}
              data-active={activeGroup === c.id || undefined}
              onClick={() => { setActiveGroup(c.id); setScanInput(""); }}
            >
              <CategoryIconMedallion categoryId={c.id} fallbackPhoto={c.photo} active={activeGroup === c.id} compact />
              <span>{c.name}</span>
            </button>
          ))}
        </nav>

        {/* 2. CENTER COUNTER TILES — auto-fill columns, 54px rows */}
        <section className={s.tileGrid} aria-label="Counter products">
          {visibleItems.map((it) => {
            const { short, alias } = counterName(it.name);
            return (
              <button
                key={it.id}
                type="button"
                className={s.cutTile}
                style={{ "--cat": getCategoryColor(it.categoryId) } as CSSProperties}
                onClick={() => addCatalogItem(it)}
              >
                {/* alt is empty on purpose: the name sits right beside it, so the photo is decorative */}
                <span className={s.tileMedia}>
                  <Image src={it.photo} alt="" fill sizes="56px" />
                </span>
                <span className={s.tileBody}>
                  <strong className={alias ? s.tileName : `${s.tileName} ${s.tileNameWrap}`}>{short}</strong>
                  {alias ? <span className={s.tileAlias}>{alias}</span> : null}
                </span>
                <span className={s.tileRight}>
                  <span className={s.tilePrice}>
                    ${it.defaultPrice.toFixed(2)}{it.unit === "lb" ? "/lb" : ""}
                  </span>
                  {/* Only the exception is badged. Nearly everything at this counter is weighed,
                      so a SCALE badge on almost every tile carried no information. */}
                  {it.unit !== "lb" ? <span className={s.tileTag}>1-TAP</span> : null}
                </span>
              </button>
            );
          })}
        </section>

        {/* 3. RIGHT CHECKOUT & CARD READER PANE */}
        <aside className={s.checkoutCol} aria-label="Counter checkout">
          {receipt ? (
            <div className={s.receiptBox}>
              <span className={s.paidPill}>✓ SALE RECORDED</span>
              <h3>Order {receipt.orderNumber}</h3>
              <p className={s.muted}>{receipt.customerName} · {receipt.tender.toUpperCase()}</p>
              <ul className={s.receiptList}>
                {receipt.lines.map((l) => (
                  <li key={l.key}>
                    <span>{l.name} ({l.unit === "lb" ? `${l.weightLb.toFixed(2)} lb` : `${l.qty}×`})</span>
                    <strong>{fmtMoney(lineCents(l))}</strong>
                  </li>
                ))}
              </ul>
              <dl className={s.totals}>
                <div><dt>Subtotal</dt><dd>{fmtMoney(receipt.subtotalCents)}</dd></div>
                <div><dt>IL Grocery Tax (2.25%)</dt><dd>{fmtMoney(receipt.taxCents)}</dd></div>
                <div className={s.totalStrong}><dt>Total</dt><dd>{fmtMoney(receipt.totalCents)}</dd></div>
                {receipt.changeCents > 0 && (
                  <div className={s.changeStrong}><dt>Change Given</dt><dd>{fmtMoney(receipt.changeCents)}</dd></div>
                )}
              </dl>
              <div className={s.receiptActions}>
                <button type="button" className={s.toolBtn} onClick={() => window.print()}>Print</button>
                <button type="button" className={s.chargePrimary} onClick={() => setReceipt(null)}>New Sale</button>
              </div>
            </div>
          ) : (
            <>
              {lines.length === 0 ? (
                <div className={s.emptyTicket}>
                  <span className={s.emptyCrest}>🥩</span>
                  <p>Tap a cut or scan a label to start this counter ticket.</p>
                </div>
              ) : (
                <div className={s.ticketListWrap}>
                  <div className={s.ticketHead}>
                    <strong>Counter Ticket ({lines.length})</strong>
                    <button type="button" className={s.clearLink} onClick={() => setLines([])}>Clear</button>
                  </div>
                  <ul className={s.ticketLines}>
                    {lines.map((l) => {
                      const open = expandedKey === l.key;
                      return (
                        <li key={l.key} className={s.ticketLine}>
                          <div className={s.ticketLineTop}>
                            <button
                              type="button"
                              className={s.ticketLineBtn}
                              onClick={() => setExpandedKey(open ? null : l.key)}
                            >
                              <strong>{l.name}</strong>
                              <span>
                                {l.unit === "lb"
                                  ? `${l.weightLb.toFixed(2)} lb @ $${l.unitPrice.toFixed(2)}/lb`
                                  : `${l.qty} × $${l.unitPrice.toFixed(2)}`}
                              </span>
                            </button>
                            <div className={s.ticketLineEnd}>
                              <strong>{fmtMoney(lineCents(l))}</strong>
                              <button
                                type="button"
                                className={s.xBtn}
                                onClick={() => setLines((p) => p.filter((x) => x.key !== l.key))}
                                aria-label={`Remove ${l.name}`}
                              >
                                ✕
                              </button>
                            </div>
                          </div>

                          {open && (
                            <div className={s.wtPanel}>
                              {l.unit === "lb" && (
                                <div className={s.wtChips}>
                                  {QUICK_WEIGHTS.map((w) => (
                                    <button
                                      key={w}
                                      type="button"
                                      data-active={l.weightLb === w || undefined}
                                      onClick={() => setLines((p) => p.map((x) => (x.key === l.key ? { ...x, weightLb: w } : x)))}
                                    >
                                      {w} lb
                                    </button>
                                  ))}
                                </div>
                              )}
                              <div className={s.wtFields}>
                                <label>
                                  {l.unit === "lb" ? "Weight (lb)" : "Qty"}
                                  <input
                                    type="number"
                                    step={l.unit === "lb" ? "0.01" : "1"}
                                    min={l.unit === "lb" ? "0.05" : "1"}
                                    value={l.unit === "lb" ? l.weightLb : l.qty}
                                    onChange={(e) => {
                                      const v = Number(e.target.value) || 0.05;
                                      setLines((p) =>
                                        p.map((x) =>
                                          x.key === l.key
                                            ? l.unit === "lb"
                                              ? { ...x, weightLb: Math.max(0.05, v) }
                                              : { ...x, qty: Math.max(1, Math.round(v)) }
                                            : x,
                                        ),
                                      );
                                    }}
                                  />
                                </label>
                                <label>
                                  $/{l.unit}
                                  <input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    value={l.unitPrice}
                                    onChange={(e) => {
                                      const v = Math.max(0, Number(e.target.value) || 0);
                                      setLines((p) => p.map((x) => (x.key === l.key ? { ...x, unitPrice: v } : x)));
                                    }}
                                  />
                                </label>
                              </div>
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>

                  <dl className={s.totals}>
                    <div><dt>Subtotal</dt><dd>{fmtMoney(subtotalCents)}</dd></div>
                    <div><dt>IL Grocery Tax (2.25%)</dt><dd>{fmtMoney(taxCents)}</dd></div>
                    <div className={s.totalStrong}><dt>Total</dt><dd>{fmtMoney(totalCents)}</dd></div>
                  </dl>
                </div>
              )}

              {/* CARD / CASH TOGGLE (Hofherr Style) */}
              <div className={s.tenderPair}>
                <button
                  type="button"
                  data-active={tender === "card" || undefined}
                  onClick={() => setTender("card")}
                >
                  💳 Card / Tap
                </button>
                <button
                  type="button"
                  data-active={tender === "cash" || undefined}
                  onClick={() => setTender("cash")}
                >
                  💵 Cash
                </button>
              </div>

              {tender === "card" && (
                <select
                  className={s.readerSelect}
                  aria-label="Card reader"
                  value={reader}
                  onChange={(e) => setReader(e.target.value)}
                >
                  <option>Counter Reader · 624 Arthur Ave (online)</option>
                  <option>Test reader (online)</option>
                </select>
              )}

              {tender === "cash" && totalCents > 0 && (
                <div className={s.cashBox}>
                  <div className={s.cashQuick}>
                    <button type="button" onClick={() => setCashTendered((totalCents / 100).toFixed(2))}>Exact</button>
                    {[20, 40, 50, 100].map((b) => (
                      <button key={b} type="button" onClick={() => setCashTendered(String(b))}>${b}</button>
                    ))}
                  </div>
                  <input
                    type="number"
                    step="0.01"
                    className={s.input}
                    placeholder={`Cash received (${fmtMoney(totalCents)})`}
                    value={cashTendered}
                    onChange={(e) => setCashTendered(e.target.value)}
                  />
                  {cashInCents >= totalCents && changeCents > 0 && (
                    <div className={s.changeBox}>
                      <div><span>Change Due</span><strong>{fmtMoney(changeCents)}</strong></div>
                      <div className={s.changeChips}>
                        {changeChips.map((ch) => (
                          <span key={ch.label}>{ch.count}× {ch.label}</span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {error && <p className={s.errMsg}>{error}</p>}

              <button
                type="button"
                className={s.chargePrimary}
                disabled={busy || lines.length === 0}
                onClick={() => void completeSale()}
              >
                {busy
                  ? "PROCESSING…"
                  : channel !== "walkin"
                    ? `SEND TO QUEUE${totalCents ? ` · ${fmtMoney(totalCents)}` : ""}`
                    : tender === "cash"
                      ? `COMPLETE CASH SALE${totalCents ? ` · ${fmtMoney(totalCents)}` : ""}`
                      : `CHARGE ON READER${totalCents ? ` · ${fmtMoney(totalCents)}` : ""}`}
              </button>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
