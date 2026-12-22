"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDeferredValue, useMemo, useState, useSyncExternalStore } from "react";
import { account } from "@/lib/account";
import { addToCart, cart, changeQty, fmt, removeFromCart, selectedTown, step, updateLineNote } from "@/lib/cart";
import { flyToCart } from "@/lib/fly-to-cart";
import {
  addDays,
  allTowns,
  blackout,
  borderline,
  dayState,
  delivery,
  deliveryQuote,
  type DayState,
} from "@/lib/delivery";
import { hoursOn, minutes, shopDate, shopMinutes } from "@/lib/hours";
import { formatPrice, getItemPrice, menu } from "@/lib/order";
import { shop } from "@/lib/site";
import d from "./delivery.module.css";

const GUEST_RANGES = ["10–20 guests", "20–40 guests", "40–75 guests", "75+ guests"] as const;

const OCCASIONS = [
  "Backyard BBQ / Cookout",
  "Holiday Dinner",
  "Graduation / Party",
  "Office / Catering",
  "Whole Pig / Custom Roast",
] as const;

const legend: { state: DayState; label: string }[] = [
  { state: "open", label: "Available" },
  { state: "soon", label: "Needs 1 day notice" },
  { state: "holiday", label: "Holiday week" },
  { state: "closed", label: "No delivery" },
];
const why: Record<DayState, string> = {
  open: "available",
  past: "past",
  closed: "no delivery this day",
  holiday: "holiday week, no deliveries",
  soon: "too soon, we need a day to prepare",
};
const long = (date: string) =>
  new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });
const monthLabel = (y: number, m: number) =>
  new Date(Date.UTC(y, m, 1)).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
const noop = () => () => {};

/** Today at the shop, the first day we can prepare for (tomorrow if you order before we close), and the first open day. */
function useDates() {
  const today = useSyncExternalStore(noop, () => shopDate(), () => "");
  if (!today) return null;
  const close = hoursOn(today).split(" to ")[1];
  const beforeClose = Boolean(close) && shopMinutes() < minutes(close);
  const earliest = addDays(today, beforeClose ? 1 : 2);
  let first = earliest;
  for (let i = 0; i < 90 && dayState(first, today, earliest) !== "open"; i++) first = addDays(first, 1);
  return { today, earliest, first };
}

/** Pick products, a town, a day and a time window, then send a delivery request. */
export function Scheduler() {
  const router = useRouter();
  const dates = useDates();
  const lines = cart.use();
  const me = account.use();
  const town = selectedTown.use();

  const [amount, setAmount] = useState("");
  const [date, setDate] = useState("");
  const [win, setWin] = useState("");
  const [view, setView] = useState<[number, number] | null>(null);
  const [sentOrderNum, setSentOrderNum] = useState<string | null>(null);
  const [orderError, setOrderError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Big order details state (matches /order/complete)
  const [bigOrder, setBigOrder] = useState(false);
  const [guestCount, setGuestCount] = useState<string>("20–40 guests");
  const [occasion, setOccasion] = useState("");
  const [bigOrderItems, setBigOrderItems] = useState("");

  // Inline product picker state
  const [catId, setCatId] = useState(menu[0]?.id ?? "steaks");
  const [search, setSearch] = useState("");
  const [pickedOpt, setPickedOpt] = useState<Record<string, string>>({});
  const [extraNote, setExtraNote] = useState("");
  const q = useDeferredValue(search.trim().toLowerCase());
  const setSent = (v: boolean) => { if (!v) setSentOrderNum(null); };

  const pickerItems = useMemo(() => {
    const source = q ? menu : menu.filter((c) => c.id === catId);
    return source.flatMap((c) =>
      c.items
        .filter((i) => !q || `${i.name} ${(i.options ?? []).join(" ")} ${c.name}`.toLowerCase().includes(q))
        .map((i) => ({ ...i, unit: c.unit, categoryName: c.name, photo: i.photo ?? c.photo })),
    );
  }, [catId, q]);

  if (!dates) return <div className={d.sched} aria-busy="true" />;

  const [y, m] = view ?? [+dates.first.slice(0, 4), +dates.first.slice(5, 7) - 1];
  const lead = new Date(Date.UTC(y, m, 1)).getUTCDay();
  const count = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const cells: (string | null)[] = [
    ...Array<null>(lead).fill(null),
    ...Array.from({ length: count }, (_, i) => `${y}-${String(m + 1).padStart(2, "0")}-${String(i + 1).padStart(2, "0")}`),
  ];
  const atStart = `${y}-${String(m + 1).padStart(2, "0")}` <= dates.today.slice(0, 7);
  const go = (n: number) => {
    const t = new Date(Date.UTC(y, m + n, 1));
    setView([t.getUTCFullYear(), t.getUTCMonth()]);
  };

  const cartSubtotal = lines.reduce((sum, l) => sum + getItemPrice(l.id) * l.qty, 0);
  const estGroceryTax = cartSubtotal * 0.0225;
  const value = parseFloat(amount) || cartSubtotal;
  const { zone, minimum, fee, short } = deliveryQuote(town, value);
  const numericFeeMatch = fee.match(/\$(\d+(?:\.\d+)?)/);
  const numericFee = numericFeeMatch ? parseFloat(numericFeeMatch[1]) : 0;
  const estDeliveryTotal = cartSubtotal + estGroceryTax + numericFee;
  const holiday = cells.map((c) => (c && dayState(c, dates.today, dates.earliest) === "holiday" ? blackout(c) : undefined)).find(Boolean);
  const hasOrder = lines.length > 0 || extraNote.trim().length > 0 || bigOrderItems.trim().length > 0;
  const ready = Boolean(zone && date && win && !short && hasOrder && !submitting);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!ready) return;
    const fd = new FormData(e.currentTarget);
    const custName = String(fd.get("name") ?? "").trim();
    const custEmail = String(fd.get("email") ?? "").trim() || (me?.email ?? "");
    const custPhone = String(fd.get("phone") ?? "").trim();
    const custAddress = String(fd.get("address") ?? "").trim();
    const driverNotes = String(fd.get("notes") ?? "").trim();
    setSubmitting(true);
    setOrderError("");
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "delivery",
          bigOrder: bigOrder || Boolean(occasion || bigOrderItems.trim()),
          guestCount: bigOrder || occasion || bigOrderItems.trim() ? guestCount : undefined,
          occasion: occasion || undefined,
          bigOrderSummary: bigOrderItems.trim() || undefined,
          scheduledDate: long(date),
          scheduledWindow: win,
          customer: {
            name: custName,
            phone: custPhone,
            email: custEmail,
            reachBy: "call",
          },
          delivery: {
            town,
            fee,
            address: custAddress,
            driverNotes: driverNotes || undefined,
          },
          butcherNote: extraNote.trim(),
          items: lines.map((l) => ({
            id: l.id,
            name: l.name,
            option: l.option,
            unit: l.unit,
            qty: l.qty,
            note: l.note,
          })),
        }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setOrderError(data.error ?? "We couldn't send your delivery request. Please try again, or call the shop.");
        return;
      }
      const created = (await res.json()) as { orderNumber: string };
      setSentOrderNum(created.orderNumber);
      cart.set([]);
      router.push(`/order/success?orderNumber=${encodeURIComponent(created.orderNumber)}&mode=delivery`);
    } catch {
      setOrderError("We couldn't reach the shop's website. Check your connection and try again, or call the shop.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className={d.sched} onSubmit={handleSubmit}>
      {/* 1. What you'd like */}
      <div className={d.schedCol} role="group" aria-labelledby="s1">
        <p id="s1" className={d.stepHead}><span>1</span> Your order</p>

        {/* Inline product picker */}
        <div className={d.pickerBox}>
          <div className={d.pickerHead}>
            <span className={d.pickerTitle}>Pick items from the counter</span>
            <Link href="/order" className={d.pickerLink}>Browse full counter →</Link>
          </div>
          <div className={d.pickerControls}>
            <input
              type="search"
              placeholder="Search steaks, sausages, deli…"
              aria-label="Search counter items"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {!q && (
              <select aria-label="Counter section" value={catId} onChange={(e) => setCatId(e.target.value)}>
                {menu.map((c) => (
                  <option key={c.id} value={c.id}>{c.name} ({c.items.length})</option>
                ))}
              </select>
            )}
          </div>
          <ul className={d.pickerList}>
            {pickerItems.length === 0 ? (
              <li className={d.pickerEmpty}>Nothing matches &ldquo;{search}&rdquo;. Add it in the special request box below.</li>
            ) : (
              pickerItems.slice(0, 30).map((item) => {
                const option = item.options ? pickedOpt[item.id] ?? item.options[0] : undefined;
                const inOrder = lines.filter((l) => l.id === item.id).reduce((n, l) => n + l.qty, 0);
                return (
                  <li key={item.id} className={d.pickerRow}>
                    <div className={d.pickerInfo}>
                      <span className={d.pickerName}>{item.name}</span>
                      <span className={d.pickerMeta}>{q ? `${item.categoryName} · ` : ""}{formatPrice(item.price, item.unit)}</span>
                      {item.options && (
                        <select
                          aria-label={`${item.name} choice`}
                          className={d.pickerOpt}
                          value={option}
                          onChange={(e) => setPickedOpt((p) => ({ ...p, [item.id]: e.target.value }))}
                        >
                          {item.options.map((op) => <option key={op}>{op}</option>)}
                        </select>
                      )}
                    </div>
                    <button
                      type="button"
                      className={d.pickerAdd}
                      data-in={inOrder > 0}
                      onClick={(e) => {
                        const isNew = addToCart({ id: item.id, name: item.name, option, unit: item.unit });
                        flyToCart({
                          sourceEl: e.currentTarget,
                          imageSrc: item.photo,
                          arrivingLines: isNew ? 1 : 0,
                        });
                        setSent(false);
                      }}
                    >
                      {inOrder > 0 ? `+ (${fmt(inOrder, item.unit)})` : "+ Add"}
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>

        {/* Live editable cart items */}
        {lines.length > 0 && (
          <div className={d.cartNote}>
            <div className={d.cartNoteHead}>
              <b>Your delivery items ({lines.length})</b>
            </div>
            <ul className={d.cartLines}>
              {lines.map((l) => (
                <li key={l.key}>
                  <div className={d.cartLineTop}>
                    <div>
                      <span className={d.cartLineName}>{l.name}</span>
                      {l.option && <small className={d.cartLineOpt}>{l.option}</small>}
                    </div>
                    <div className={d.miniStep}>
                      <button type="button" aria-label={`Less ${l.name}`} onClick={() => changeQty(l.key, -step(l.unit))}>−</button>
                      <span>{fmt(l.qty, l.unit)}</span>
                      <button type="button" aria-label={`More ${l.name}`} onClick={() => changeQty(l.key, step(l.unit))}>+</button>
                    </div>
                    <button type="button" className={d.miniRemove} aria-label={`Remove ${l.name}`} onClick={() => removeFromCart(l.key)}>×</button>
                  </div>
                  <input
                    className={d.miniNote}
                    placeholder="Cut note: thickness, trimming…"
                    value={l.note}
                    onChange={(e) => updateLineNote(l.key, e.target.value)}
                  />
                </li>
              ))}
            </ul>
          </div>
        )}

        <label className={d.field}>
          {lines.length > 0 ? "Anything else or special cuts? (optional)" : "Or type what you'd like"}
          <textarea
            name="items"
            rows={2}
            value={extraNote}
            onChange={(e) => { setExtraNote(e.target.value); setSent(false); }}
            placeholder="e.g. 4 ribeyes cut 1¼ in thick, 2 lb bratwurst"
          />
        </label>

        <label className={d.field}>
          About how much is your order? (optional)
          <span className={d.money}>
            <span aria-hidden="true">$</span>
            <input inputMode="decimal" placeholder="75" value={amount} aria-describedby="min-note"
              onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))} />
          </span>
        </label>
        <p id="min-note" className={short ? d.hintWarn : d.hint}>
          Minimum ${minimum} of products, before tax.{zone?.id === "z2" ? ` Free delivery over $${delivery.freeOver}.` : ""}
        </p>
      </div>

      {/* 2. When */}
      <div className={d.schedCol} role="group" aria-labelledby="s2">
        <p id="s2" className={d.stepHead}><span>2</span> Pick a day</p>
        <p className={d.hint}><b>Order at least 1 day in advance</b> (Mon–Thu only, no same-day delivery). Changes accepted until close the day before.</p>
        <div className={d.calHead}>
          <button type="button" onClick={() => go(-1)} disabled={atStart} aria-label="Previous month">‹</button>
          <b aria-live="polite">{monthLabel(y, m)}</b>
          <button type="button" onClick={() => go(1)} aria-label="Next month">›</button>
        </div>
        <div className={d.cal}>
          {["S", "M", "T", "W", "T", "F", "S"].map((w, i) => <span key={i} className={d.calDow} aria-hidden="true">{w}</span>)}
          {cells.map((c, i) => {
            if (!c) return <span key={`b${i}`} />;
            const s = dayState(c, dates.today, dates.earliest);
            return (
              <button key={c} type="button" className={d.calDay} data-state={s} aria-pressed={date === c} disabled={s !== "open"}
                aria-label={`${long(c)}, ${why[s]}`} onClick={() => { setDate(c); setWin(""); setSent(false); }}>
                {+c.slice(8)}
              </button>
            );
          })}
        </div>
        <ul className={d.legend}>
          {legend.map((l) => <li key={l.state} data-state={l.state}>{l.label}</li>)}
        </ul>
        {holiday && <p className={d.hint}>No deliveries in the week before {holiday.name}.</p>}

        <p className={d.stepHead}><span>3</span> Pick a time</p>
        <div className={d.windows} role="radiogroup" aria-label="Delivery window">
          {delivery.windows.map((w) => (
            <button key={w} type="button" role="radio" aria-checked={win === w} disabled={!date} onClick={() => { setWin(w); setSent(false); }}>
              {w}
            </button>
          ))}
        </div>
        {!date && <p className={d.hint}>Pick a day first. The earliest is {long(dates.first)}.</p>}
      </div>

      {/* 3. Summary and contact */}
      <div className={`${d.schedCol} ${d.summary}`}>
        <p className={d.stepHead}><span>4</span> Your details</p>
        <dl className={d.sumList}>
          <div>
            <dt>Items</dt>
            <dd>
              {lines.length > 0
                ? `${lines.length} ${lines.length === 1 ? "item" : "items"} selected`
                : extraNote.trim() || bigOrderItems.trim()
                  ? "Custom list entered"
                  : "Pick items in step 1"}
            </dd>
          </div>
          {(bigOrder || occasion || bigOrderItems.trim()) && (
            <div>
              <dt>Big order</dt>
              <dd>{guestCount}{occasion ? ` · ${occasion}` : ""}</dd>
            </div>
          )}
          <div><dt>Day</dt><dd>{date ? long(date) : "Pick on the calendar"}</dd></div>
          <div><dt>Time</dt><dd>{win || "Pick a window"}</dd></div>
          {lines.length > 0 && (
            <>
              <div><dt>Est. subtotal</dt><dd>${cartSubtotal.toFixed(2)}</dd></div>
              <div><dt>Est. tax (2.25%)</dt><dd>${estGroceryTax.toFixed(2)}</dd></div>
            </>
          )}
          <div><dt>Delivery fee</dt><dd>{fee}</dd></div>
          {lines.length > 0 && (
            <div><dt>Est. total</dt><dd>${estDeliveryTotal.toFixed(2)}</dd></div>
          )}
        </dl>

        <label className={d.field}>
          Where should we deliver?
          <select required value={town} onChange={(e) => { selectedTown.set(e.target.value); setSent(false); }}>
            <option value="">Choose your town</option>
            {allTowns.map((t) => <option key={t.town}>{t.town}</option>)}
            <option value="other">Somewhere else</option>
          </select>
        </label>
        <p className={d.zoneNotice} aria-live="polite">
          {zone ? (
            <>
              <b>{zone.miles}: {zone.fee === "Call us" ? "special fee, call us" : `${fee} delivery`}.</b>{" "}
              {zone.note && `${zone.note}. `}
              {borderline.includes(town) && "Parts of this town are near a zone line, so your exact address decides the fee."}
            </>
          ) : town === "other" ? (
            <>Call <a href={shop.tel}>{shop.phone}</a> and we&apos;ll tell you if we can get there.</>
          ) : (
            "Choose your town to see your delivery zone and fee."
          )}
        </p>

        <label className={d.field}>Name<input name="name" required autoComplete="name" defaultValue={me?.name} key={`n${me?.name ?? ""}`} /></label>
        <label className={d.field}>Email<input name="email" type="email" required autoComplete="email" placeholder="you@example.com" defaultValue={me?.email} key={`e${me?.email ?? ""}`} /></label>
        <label className={d.field}>Phone<input name="phone" type="tel" required autoComplete="tel" defaultValue={me?.phone} key={`p${me?.phone ?? ""}`} /></label>
        <label className={d.field}>Street address<input name="address" required autoComplete="street-address" /></label>
        <label className={d.field}>Notes for the driver<textarea name="notes" rows={3} placeholder="Gate code, side door…" /></label>
        {orderError && <p className="tm-auth-error" role="alert">{orderError}</p>}
        <button className="tm-btn tm-btn-primary" type="submit" disabled={!ready}>
          {submitting ? "Sending request…" : "Request delivery"}
        </button>
        {!hasOrder && (
          <p className={d.hint}>Pick at least one item (or type a request) in step 1 to enable booking.</p>
        )}
        {sentOrderNum ? (
          <p className={d.sentNote} role="status">
            <b>Delivery request {sentOrderNum} received!</b> We&apos;ll call you to confirm your order and exact weight before delivery. Need changes? Call {shop.phone}.
          </p>
        ) : (
          <p className={d.hint}>We call to confirm your order and take payment. Nothing is charged online.</p>
        )}
      </div>

      {/* Big Order Details (full-width section) */}
      <div className={d.bigOrderSection} role="group" aria-labelledby="delivery-big-order">
        <div className={d.bigHeaderRow}>
          <div className={d.bigHeader}>
            <span className={d.bigStar} aria-hidden="true">★</span>
            <span id="delivery-big-order" className={d.bigTitle}>Big order details</span>
          </div>
          <button
            type="button"
            className={d.bigModeBtn}
            data-active={bigOrder || undefined}
            onClick={() => { setBigOrder((v) => !v); setSent(false); }}
          >
            {bigOrder ? "✓ Included on delivery ticket" : "Optional · Planning for a crowd?"}
          </button>
        </div>

        <div className={d.guestGrid} role="radiogroup" aria-label="Estimated group size">
          {GUEST_RANGES.map((g) => (
            <button
              key={g}
              type="button"
              role="radio"
              aria-checked={bigOrder && guestCount === g}
              className={d.guestBtn}
              data-active={bigOrder && guestCount === g ? true : undefined}
              onClick={() => {
                setBigOrder(true);
                setGuestCount(g);
                setSent(false);
              }}
            >
              {g}
            </button>
          ))}
        </div>

        <div className={d.occasionChips}>
          {OCCASIONS.map((occ) => (
            <button
              key={occ}
              type="button"
              className={d.occasionChip}
              data-active={occasion === occ || undefined}
              onClick={() => {
                setBigOrder(true);
                setOccasion((prev) => (prev === occ ? "" : occ));
                setSent(false);
              }}
            >
              {occ}
            </button>
          ))}
        </div>

        <label className={d.field}>
          What cuts or quantities do you need? {lines.length > 0 ? "(optional — you already have items in your order)" : "(optional)"}
          <textarea
            rows={3}
            placeholder="e.g. 25 lb Sheboygan brats, 20 ribeyes cut 1.5 in thick, 2 bone-in prime rib roasts, homemade potato salad…"
            value={bigOrderItems}
            onChange={(e) => {
              setBigOrderItems(e.target.value);
              if (e.target.value.trim()) setBigOrder(true);
              setSent(false);
            }}
          />
        </label>
      </div>
    </form>
  );
}
