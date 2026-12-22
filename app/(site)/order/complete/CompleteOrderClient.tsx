"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { account, accountDialog } from "@/lib/account";
import { cart, changeQty, fmt, removeFromCart, selectedTown, step, updateLineNote } from "@/lib/cart";
import { calculateOrderPricing, DEPOSIT_TIERS, type PaymentFlow } from "@/lib/checkout";
import { addDays, allTowns, borderline, delivery, deliveryQuote, upcomingDeliveryDays } from "@/lib/delivery";
import { clock, hoursOn, minutes, shopDate, shopMinutes } from "@/lib/hours";
import { formatPrice, getItemPrice, PRICES_ARE_PROVISIONAL, PROVISIONAL_PRICE_NOTE } from "@/lib/order";
import { slotKey } from "@/lib/pickup";
import { shop } from "@/lib/site";
import s from "./complete.module.css";

type PickupDayOption = {
  date: string;
  dow: string;
  dayNum: string;
  shortLabel: string;
  longLabel: string;
  tag?: string;
  slots: string[];
};

type DeliveryDayOption = {
  date: string;
  dow: string;
  dayNum: string;
  shortLabel: string;
  longLabel: string;
  tag?: string;
};

const QUICK_NOTES = [
  '1" thick',
  '1.5" thick',
  '2" thick',
  "Trimmed",
  "Butterflied",
  "Tied for roasting",
  "Order by count",
  "Order by exact weight",
];

const noop = () => () => {};

function fmtClockUpper(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

function formatDayParts(date: string) {
  const d = new Date(`${date}T12:00:00Z`);
  return {
    dow: new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: "UTC" }).format(d).toUpperCase(),
    dayNum: String(+date.slice(8)),
    shortLabel: new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" }).format(d),
    longLabel: new Intl.DateTimeFormat("en-US", { weekday: "long", month: "short", day: "numeric", timeZone: "UTC" }).format(d),
  };
}

function buildSchedule(today: string, nowMin: number) {
  const todayHours = hoursOn(today);
  const todayClosed = todayHours === "Closed";
  const [todayOpen, todayClose] = todayClosed ? [NaN, NaN] : todayHours.split(" to ").map(minutes);
  const cutoffMin = todayClosed ? NaN : todayClose - 150; // 2-hour prep before the last pickup slot, 30 minutes before close
  const pastCutoff = !todayClosed && nowMin > cutoffMin;
  const openNow = !todayClosed && nowMin >= todayOpen && nowMin < todayClose;
  const todayDow = new Date(`${today}T12:00:00Z`).getUTCDay(); // 0=Sun..6=Sat

  // Up to 14 upcoming open pickup days
  const pickupDays: PickupDayOption[] = [];
  for (let i = 0; pickupDays.length < 14 && i < 30; i++) {
    const date = addDays(today, i);
    const h = hoursOn(date);
    if (h === "Closed") continue;
    const [from, to] = h.split(" to ").map(minutes);
    const earliest = i === 0 ? Math.ceil((nowMin + 120) / 30) * 30 : from;
    const slots: string[] = [];
    for (let m = Math.max(from, earliest); m <= to - 30; m += 30) {
      slots.push(fmtClockUpper(m));
    }
    if (!slots.length) continue;
    const parts = formatDayParts(date);
    const tag = i === 0 ? "TODAY" : pickupDays.length === 0 ? "NEXT BIZ" : undefined;
    pickupDays.push({ date, ...parts, tag, slots });
  }

  // Up to 14 upcoming open Mon-Thu delivery days (at least 1 day in advance)
  const beforeClose = !todayClosed && nowMin < todayClose;
  const earliestDelivery = addDays(today, beforeClose ? 1 : 2);
  const rawDeliv = upcomingDeliveryDays(today, earliestDelivery, 14);
  const deliveryDays: DeliveryDayOption[] = rawDeliv.map((d, idx) => ({
    date: d.date,
    ...formatDayParts(d.date),
    tag: idx === 0 ? "EARLIEST" : undefined,
  }));

  return {
    today,
    todayHours,
    todayClosed,
    todayDow,
    openNow,
    pastCutoff,
    todayCutoffLabel: Number.isFinite(cutoffMin) ? clock(cutoffMin).toUpperCase() : null,
    pickupDays,
    deliveryDays,
  };
}

const GUEST_RANGES = ["10–20 guests", "20–40 guests", "40–75 guests", "75+ guests"];
const OCCASIONS = ["Backyard BBQ / Cookout", "Holiday Dinner", "Graduation / Party", "Office / Catering", "Whole Pig / Custom Roast"];

const DEPOSITS_LIVE = Boolean(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY);

export function CompleteOrderClient({ initialBigOrder = false }: { initialBigOrder?: boolean }) {
  const router = useRouter();
  const lines = cart.use();
  const me = account.use();
  const town = selectedTown.use();

  const clockKey = useSyncExternalStore(
    noop,
    () => `${shopDate()}|${Math.floor(shopMinutes() / 5) * 5}`,
    () => "",
  );

  const schedule = useMemo(() => {
    if (!clockKey) return null;
    const [today, minStr] = clockKey.split("|");
    return buildSchedule(today, Number(minStr));
  }, [clockKey]);

  useEffect(() => {
    let live = true;
    fetch("/api/pickup-slots", { cache: "no-store" })
      .then((res) => (res.ok ? (res.json() as Promise<{ full?: string[] }>) : null))
      .then((data) => {
        if (live && Array.isArray(data?.full)) setSoldOutSlots(data.full);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);

  const [bigOrder, setBigOrder] = useState(initialBigOrder);
  const [guestCount, setGuestCount] = useState(GUEST_RANGES[1]);
  const [occasion, setOccasion] = useState("");
  const [bigOrderItems, setBigOrderItems] = useState("");
  const [mode, setMode] = useState<"pickup" | "delivery">("pickup");
  const [paymentFlow, setPaymentFlow] = useState<PaymentFlow>(DEPOSITS_LIVE ? "flat_deposit" : "pay_at_counter");
  const [pickedPickupDay, setPickedPickupDay] = useState("");
  const [pickedPickupSlot, setPickedPickupSlot] = useState("");
  /** Pickup windows the counter has already filled, as "2026-12-24|10:00 AM" keys. */
  const [soldOutSlots, setSoldOutSlots] = useState<string[]>([]);
  const [pickedDelivDay, setPickedDelivDay] = useState("");
  const [pickedDelivWin, setPickedDelivWin] = useState(delivery.windows[0]);
  const [butcherNote, setButcherNote] = useState("");
  const [reachOverride, setReachOverride] = useState<"call" | "email" | null>(null);
  const [nameInput, setNameInput] = useState<string | null>(null);
  const [phoneInput, setPhoneInput] = useState<string | null>(null);
  const [emailInput, setEmailInput] = useState<string | null>(null);
  const [address, setAddress] = useState("");
  const [driverNotes, setDriverNotes] = useState("");
  const [sentOrderNum, setSentOrderNum] = useState<string | null>(null);
  const [orderError, setOrderError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const reachBy = reachOverride ?? me?.reachBy ?? "call";
  const name = nameInput ?? me?.name ?? "";
  const phone = phoneInput ?? me?.phone ?? "";
  const email = emailInput ?? me?.email ?? "";

  function selectReachBy(next: "call" | "email") {
    setReachOverride(next);
    if (me) {
      account.set({ ...me, reachBy: next });
    }
    setSent(false);
  }

  if (!schedule) {
    return (
      <div className={s.page} aria-busy="true">
        <Link href="/order" className={s.backLink}>← Back to Counter</Link>
        <h1 className={`display-xl ${s.heading}`}>Complete your order</h1>
      </div>
    );
  }

  const activePickupDay =
    schedule.pickupDays.find((d) => d.date === pickedPickupDay) ?? schedule.pickupDays[0];
  const isSoldOut = (date: string | undefined, slot: string) =>
    Boolean(date) && soldOutSlots.includes(slotKey(date as string, slot));
  const openPickupSlots = (activePickupDay?.slots ?? []).filter((sl) => !isSoldOut(activePickupDay?.date, sl));
  const activePickupSlot =
    activePickupDay && openPickupSlots.includes(pickedPickupSlot)
      ? pickedPickupSlot
      : openPickupSlots[0] ?? "";

  const activeDelivDay =
    schedule.deliveryDays.find((d) => d.date === pickedDelivDay) ?? schedule.deliveryDays[0];
  const quote = deliveryQuote(town);

  const firstPickup = schedule.pickupDays[0];
  const isTodayPickupAvailable = firstPickup?.tag === "TODAY";
  const statusKind: "open" | "buffer" | "closed" = schedule.todayClosed
    ? "closed"
    : isTodayPickupAvailable
      ? "open"
      : "buffer";

  const appendQuickNote = (chip: string) => {
    setButcherNote((prev) => {
      const trimmed = prev.trim();
      if (!trimmed) return chip;
      if (trimmed.toLowerCase().includes(chip.toLowerCase())) return prev;
      return `${trimmed}, ${chip}`;
    });
    setSent(false);
  };

  const hoursCards = [
    {
      label: "Mon – Fri",
      hours: "9:00 AM – 5:00 PM",
      sub: "Same-day cutoff 2:30 PM",
      isToday: schedule.todayDow >= 1 && schedule.todayDow <= 5,
      closed: false,
    },
    {
      label: "Saturday",
      hours: "9:00 AM – 4:00 PM",
      sub: "Same-day cutoff 1:30 PM",
      isToday: schedule.todayDow === 6,
      closed: false,
    },
    {
      label: "Sunday",
      hours: "Closed",
      sub: firstPickup ? `Ready ${firstPickup.shortLabel}` : "Closed",
      isToday: schedule.todayDow === 0,
      closed: true,
    },
  ];

  const hasOrderItems = lines.length > 0 || (bigOrder && bigOrderItems.trim().length > 0);
  const pricing = calculateOrderPricing(
    lines.map((l) => ({ id: l.id, name: l.name, qty: l.qty })),
    { deliveryFeeLabel: mode === "delivery" ? quote.fee : undefined, paymentFlow: mode === "pickup" ? paymentFlow : "pay_at_counter" },
  );
  const {
    subtotal,
    groceryTax,
    generalTax,
    deliveryFee: delivFeeNum,
    estTotal,
    maxCouldPay,
    depositTierId,
    depositAmount,
    estBalanceDue: estBalanceAfterDeposit,
  } = pricing;
  const canSubmit =
    hasOrderItems &&
    name.trim().length > 0 &&
    phone.trim().length > 0 &&
    (reachBy !== "email" || email.trim().length > 0) &&
    (mode === "pickup"
      ? Boolean(activePickupDay && activePickupSlot)
      : Boolean(town && town !== "other" && activeDelivDay && pickedDelivWin && address.trim().length > 0));

  const setSent = (v: boolean) => { if (!v) setSentOrderNum(null); };

  async function submitOrder(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!canSubmit || submitting) return;
    setSubmitting(true);
    setOrderError("");
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          paymentFlow: mode === "pickup" ? paymentFlow : "pay_at_counter",
          bigOrder,
          guestCount: bigOrder ? guestCount : undefined,
          occasion: bigOrder && occasion ? occasion : undefined,
          bigOrderSummary: bigOrder && bigOrderItems.trim() ? bigOrderItems.trim() : undefined,
          scheduledDate: mode === "pickup" ? activePickupDay?.shortLabel : activeDelivDay?.shortLabel,
          scheduledWindow: mode === "pickup" ? activePickupSlot : pickedDelivWin,
          scheduledAtDate: mode === "pickup" ? activePickupDay?.date : undefined,
          customer: {
            name: name.trim(),
            phone: phone.trim(),
            email: email.trim() || me?.email || "",
            reachBy,
          },
          delivery:
            mode === "delivery"
              ? {
                  town,
                  address: address.trim(),
                  fee: quote.fee,
                  driverNotes: driverNotes.trim() || undefined,
                }
              : undefined,
          butcherNote: butcherNote.trim(),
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
        const data = (await res.json().catch(() => ({}))) as { error?: string; code?: string };
        // Someone else took the last place in this window while the order was being filled in.
        // Refresh the sold-out list so the picker shows it immediately.
        if (data.code === "slot_full") {
          await fetch("/api/pickup-slots", { cache: "no-store" })
            .then((r) => (r.ok ? (r.json() as Promise<{ full?: string[] }>) : null))
            .then((d) => { if (Array.isArray(d?.full)) setSoldOutSlots(d.full); })
            .catch(() => {});
        }
        setOrderError(data.error ?? "We couldn't place your order. Please try again, or call (847) 253-4111.");
        return;
      }
      const created = (await res.json()) as { orderNumber: string };
      setSentOrderNum(created.orderNumber);
      cart.set([]);
      router.push(`/order/success?orderNumber=${encodeURIComponent(created.orderNumber)}&mode=${mode}`);
    } catch {
      setOrderError("We couldn't reach the shop's website. Check your connection and try again, or call (847) 253-4111.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className={s.page}>
      <div className={s.topBar}>
        <Link href="/order" className={s.backLink}>← Back to Counter</Link>
        <button
          type="button"
          className={s.bigToggle}
          data-active={bigOrder || undefined}
          onClick={() => { setBigOrder((v) => !v); setSent(false); }}
        >
          {bigOrder ? "★ Big order mode · switch to standard" : "Planning a big order or party?"}
        </button>
      </div>

      <div className={s.layout}>
        {/* Left column: Fulfillment, Hours, Day & Time, Butcher Notes, Contact */}
        <form
          id="complete-order-form"
          className={s.mainCol}
          onSubmit={submitOrder}
        >
          <div className={s.headingWrap}>
            {bigOrder && <span className={s.bigBadge}>Big Order · Party &amp; Event</span>}
            <h1 className={`display-xl ${s.heading}`}>
              {bigOrder ? "Complete your big order" : "Complete your order"}
            </h1>
          </div>

          {bigOrder && (
            <div className={s.bigBanner}>
              <strong>Feeding a crowd, hosting a holiday, or ordering bulk cuts?</strong>{" "}
              Tell us how many guests you&apos;re feeding and what you&apos;re looking for below (or add cuts from the counter). We recommend at least 48 hours&apos; notice on large orders — our butchers will call to confirm exact quantities, custom cutting, and pricing.
            </div>
          )}

          {/* Location + Pickup / Delivery toggle banner */}
          <div className={s.storeBanner}>
            <div className={s.storeLocation}>
              <PinIcon />
              <span>
                {mode === "pickup"
                  ? `Pickup at: ${shop.name} (${shop.street}, Arlington Heights)`
                  : "Local delivery: Northwest suburbs · Monday to Thursday"}
              </span>
            </div>
            <div className={s.modeSwitch} role="group" aria-label="Pickup or delivery">
              <button
                type="button"
                aria-pressed={mode === "pickup"}
                onClick={() => { setMode("pickup"); setSent(false); }}
              >
                Pickup
              </button>
              <button
                type="button"
                aria-pressed={mode === "delivery"}
                onClick={() => { setMode("delivery"); setSent(false); }}
              >
                Delivery
              </button>
            </div>
          </div>

          {/* Store Hours & Cutoff Status Card */}
          <div className={s.hoursCard} data-status={statusKind}>
            <div className={s.hoursTop}>
              <span className={s.statusBadge} data-status={statusKind}>
                {mode === "delivery"
                  ? "LOCAL DELIVERY · MON–THU"
                  : statusKind === "open"
                    ? "STORE OPEN TODAY · SAME-DAY PICKUP"
                    : statusKind === "buffer"
                      ? "2-HOUR CUTOFF PASSED · NEXT BUSINESS DAY PICKUP"
                      : "STORE CLOSED TODAY · NEXT BUSINESS DAY PICKUP"}
              </span>
              <span className={s.todayTag}>
                Today: <strong>{schedule.todayHours}</strong>
              </span>
            </div>

            <p className={s.hoursHeadline}>
              {mode === "delivery"
                ? `Deliveries run Monday through Thursday — earliest delivery is ${activeDelivDay ? activeDelivDay.longLabel : "next delivery day"} (1 day advance notice required).`
                : statusKind === "open" && firstPickup
                  ? `Order now for pickup today starting at ${firstPickup.slots[0]} (2-hour butcher prep time).`
                  : firstPickup
                    ? `${schedule.todayClosed ? "We're closed today" : "Today's same-day pickup cutoff has passed"} — your order will be ready next business day (${firstPickup.longLabel} starting at ${firstPickup.slots[0]}).`
                    : "Choose your preferred pickup window below."}
            </p>

            <div className={s.hoursGrid}>
              {hoursCards.map((c) => (
                <div key={c.label} className={s.hourBox} data-today={c.isToday || undefined}>
                  <div className={s.hourBoxDay}>
                    <span>{c.label}</span>
                    {c.isToday && <span className={s.todayPill}>Today</span>}
                  </div>
                  <span className={c.closed ? s.hourBoxClosed : s.hourBoxTime}>{c.hours}</span>
                  <span className={s.hourBoxSub}>{c.sub}</span>
                </div>
              ))}
            </div>

            <p className={s.instructions}>
              {mode === "pickup" ? (
                <>
                  <strong>Pickup Instructions ({shop.street}):</strong> Park right out front and give your name or phone number at the counter — or call <a href={shop.tel}>{shop.phone}</a> with questions.
                </>
              ) : (
                <>
                  <strong>Delivery Instructions:</strong> Order at least 1 day in advance (Mon–Thu, no same-day delivery). We call to confirm your order and take payment by phone — nothing is charged online.
                </>
              )}
            </p>
          </div>

          {/* Day & Time Selection */}
          <section className={s.section} aria-labelledby="when-heading">
            <p id="when-heading" className={s.sectionKicker}>
              {mode === "pickup" ? "Select pickup day & time" : "Select delivery town, day & time"}
            </p>

            {mode === "pickup" && !isTodayPickupAvailable && firstPickup && (
              <div className={s.noticeBanner}>
                <strong>Scheduled for Next Business Day:</strong> Because today&apos;s same-day cutoff has passed (or the shop is closed), your earliest pickup is {firstPickup.longLabel} starting at {firstPickup.slots[0]}.
              </div>
            )}

            {mode === "delivery" && (
              <div className={s.noticeBanner}>
                <strong>Order at least 1 day in advance:</strong> Local deliveries run Monday–Thursday only (no Friday–Sunday or holiday weeks). <Link href="/delivery">View full delivery map &amp; calendar →</Link>
              </div>
            )}

            <div className={s.liveStrip}>
              <span className={s.liveDot} aria-hidden="true" />
              <span>
                {mode === "pickup"
                  ? "Pickup Open · 2h prep lead time · Book up to 14 open days ahead"
                  : `Local Delivery · Mon–Thu windows · $${delivery.minimum} minimum before tax`}
              </span>
            </div>

            {mode === "delivery" && (
              <div className={s.stepBlock}>
                <div className={s.stepHeader}>
                  <span className={s.stepNum}>0</span>
                  <span className={s.stepTitle}>Delivery town &amp; address</span>
                </div>
                <div className={s.deliveryFields}>
                  <label className={s.field}>
                    Town
                    <select
                      required
                      value={town}
                      onChange={(e) => { selectedTown.set(e.target.value); setSent(false); }}
                    >
                      <option value="">Choose your town</option>
                      {allTowns.map((t) => <option key={t.town} value={t.town}>{t.town}</option>)}
                      <option value="other">Somewhere else</option>
                    </select>
                  </label>
                  <label className={s.field}>
                    Street address
                    <input
                      required
                      autoComplete="street-address"
                      placeholder="123 Main St"
                      value={address}
                      onChange={(e) => { setAddress(e.target.value); setSent(false); }}
                    />
                  </label>
                </div>
                <p className={s.zoneHint}>
                  {quote.zone ? (
                    <>
                      <strong>{quote.zone.miles}: {quote.zone.fee === "Call us" ? "special fee — call us" : `${quote.fee} delivery`}</strong>
                      {quote.zone.note ? ` · ${quote.zone.note}` : ""} · ${quote.minimum} min before tax.
                      {borderline.includes(town) ? " Parts of this town are near a zone line, so your exact address decides the fee." : ""}
                    </>
                  ) : town === "other" ? (
                    <>Call <a href={shop.tel}>{shop.phone}</a> and we&apos;ll tell you if our van reaches your address.</>
                  ) : (
                    "Select your town to see your delivery zone and fee."
                  )}
                </p>
              </div>
            )}

            {/* Step 1: Choose a Day */}
            <div className={s.stepBlock}>
              <div className={s.stepRow}>
                <div className={s.stepHeader}>
                  <span className={s.stepNum}>1</span>
                  <span className={s.stepTitle}>{mode === "pickup" ? "Choose a pickup day" : "Choose a delivery day"}</span>
                </div>
                <span className={s.stepPicked}>
                  ✓ {mode === "pickup" ? activePickupDay?.shortLabel : activeDelivDay?.shortLabel}
                </span>
              </div>

              <div className={s.dayScroller} role="radiogroup" aria-label={mode === "pickup" ? "Pickup day" : "Delivery day"}>
                {mode === "pickup"
                  ? schedule.pickupDays.map((d) => {
                      const active = activePickupDay?.date === d.date;
                      return (
                        <button
                          key={d.date}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          className={s.dayTile}
                          data-active={active || undefined}
                          onClick={() => {
                            setPickedPickupDay(d.date);
                            setPickedPickupSlot(d.slots[0] ?? "");
                            setSent(false);
                          }}
                        >
                          <span className={s.dayDow}>{d.dow}</span>
                          <span className={s.dayNum}>{d.dayNum}</span>
                          {d.tag && <span className={s.dayTag}>{d.tag}</span>}
                        </button>
                      );
                    })
                  : schedule.deliveryDays.map((d) => {
                      const active = activeDelivDay?.date === d.date;
                      return (
                        <button
                          key={d.date}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          className={s.dayTile}
                          data-active={active || undefined}
                          onClick={() => {
                            setPickedDelivDay(d.date);
                            setSent(false);
                          }}
                        >
                          <span className={s.dayDow}>{d.dow}</span>
                          <span className={s.dayNum}>{d.dayNum}</span>
                          {d.tag && <span className={s.dayTag}>{d.tag}</span>}
                        </button>
                      );
                    })}
              </div>
            </div>

            {/* Step 2: Choose a Time Window */}
            <div className={s.stepBlock}>
              <div className={s.stepRow}>
                <div className={s.stepHeader}>
                  <span className={s.stepNum}>2</span>
                  <span className={s.stepTitle}>{mode === "pickup" ? "Choose a pickup time window" : "Choose a delivery time window"}</span>
                </div>
                <span className={s.stepHint}>Tap an available time below</span>
              </div>

              {mode === "pickup" ? (
                <div className={s.timeGrid} role="radiogroup" aria-label="Pickup time">
                  {(activePickupDay?.slots ?? []).map((slot) => {
                    const full = isSoldOut(activePickupDay?.date, slot);
                    const active = !full && activePickupSlot === slot;
                    return (
                      <button
                        key={slot}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        aria-disabled={full || undefined}
                        disabled={full}
                        className={s.timeBtn}
                        data-active={active || undefined}
                        data-full={full || undefined}
                        title={full ? "This pickup time is fully booked" : undefined}
                        onClick={() => {
                          if (full) return;
                          setPickedPickupSlot(slot);
                          setSent(false);
                        }}
                      >
                        {slot}
                        {full ? <span className={s.timeBtnFull}>Full</span> : null}
                      </button>
                    );
                  })}
                  {activePickupDay && !openPickupSlots.length ? (
                    <p className={s.allFull} role="status">
                      Every pickup time on {activePickupDay.longLabel} is booked. Pick another day above, or{" "}
                      <a href={shop.tel}>call {shop.phone}</a> and we&apos;ll fit you in.
                    </p>
                  ) : null}
                </div>
              ) : (
                <div className={s.windowGrid} role="radiogroup" aria-label="Delivery window">
                  {delivery.windows.map((w) => {
                    const active = pickedDelivWin === w;
                    return (
                      <button
                        key={w}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        className={s.timeBtn}
                        data-active={active || undefined}
                        onClick={() => {
                          setPickedDelivWin(w);
                          setSent(false);
                        }}
                      >
                        {w}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* Big Order Crowd & Bulk List */}
          {bigOrder && (
            <section className={s.section} aria-labelledby="big-order-heading">
              <div className={s.stepHeader}>
                <span className={s.stepNum}>★</span>
                <span id="big-order-heading" className={s.stepTitle}>Big order details</span>
              </div>

              <div className={s.guestGrid} role="radiogroup" aria-label="Estimated group size">
                {GUEST_RANGES.map((g) => (
                  <button
                    key={g}
                    type="button"
                    role="radio"
                    aria-checked={guestCount === g}
                    className={s.timeBtn}
                    data-active={guestCount === g || undefined}
                    onClick={() => { setGuestCount(g); setSent(false); }}
                  >
                    {g}
                  </button>
                ))}
              </div>

              <div className={s.chips}>
                {OCCASIONS.map((occ) => (
                  <button
                    key={occ}
                    type="button"
                    className={s.chip}
                    data-active={occasion === occ || undefined}
                    onClick={() => { setOccasion((prev) => (prev === occ ? "" : occ)); setSent(false); }}
                  >
                    {occ}
                  </button>
                ))}
              </div>

              <label className={s.field}>
                What cuts or quantities do you need? {lines.length > 0 ? "(optional — you already have items in your order)" : ""}
                <textarea
                  className={s.textarea}
                  rows={3}
                  required={lines.length === 0}
                  placeholder="e.g. 25 lb Sheboygan brats, 20 ribeyes cut 1.5 in thick, 2 bone-in prime rib roasts, homemade potato salad…"
                  value={bigOrderItems}
                  onChange={(e) => { setBigOrderItems(e.target.value); setSent(false); }}
                />
              </label>
            </section>
          )}

          {/* Step 3: Cut Thickness & Butcher Notes */}
          <section className={s.section} aria-labelledby="notes-heading">
            <h2 id="notes-heading" className={s.notesHeading}>Cut Thickness, Count vs. Weight &amp; Butcher Notes</h2>
            <div className={s.chips}>
              {QUICK_NOTES.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  className={s.chip}
                  onClick={() => appendQuickNote(chip)}
                >
                  + {chip}
                </button>
              ))}
            </div>
            <textarea
              className={s.textarea}
              rows={3}
              aria-label="Butcher notes"
              placeholder="Add overall cutting notes, packaging requests, or allergy info…"
              value={butcherNote}
              onChange={(e) => { setButcherNote(e.target.value); setSent(false); }}
            />
            {mode === "delivery" && (
              <label className={s.field} style={{ marginTop: 12 }}>
                Notes for the driver (optional)
                <textarea
                  className={s.textarea}
                  rows={2}
                  placeholder="Gate code, side door, call on arrival…"
                  value={driverNotes}
                  onChange={(e) => { setDriverNotes(e.target.value); setSent(false); }}
                />
              </label>
            )}
          </section>

          {/* Step 4: Contact Details & Submit */}
          <section className={s.section} aria-labelledby="contact-heading">
            <div className={s.stepRow}>
              <div className={s.stepHeader}>
                <span className={s.stepNum}>3</span>
                <span id="contact-heading" className={s.stepTitle}>Your contact details</span>
              </div>
              {!me && (
                <button type="button" className={s.linkBtn} onClick={() => accountDialog.set("signin")}>
                  Sign in to auto-fill
                </button>
              )}
            </div>

            <div className={s.contactFields}>
              <label className={s.field}>
                Full name
                <input
                  required
                  autoComplete="name"
                  placeholder="Your name"
                  value={name}
                  onChange={(e) => { setNameInput(e.target.value); setSent(false); }}
                />
              </label>
              <label className={s.field}>
                Phone number
                <input
                  required
                  type="tel"
                  autoComplete="tel"
                  placeholder="(847) 555-0199"
                  value={phone}
                  onChange={(e) => { setPhoneInput(e.target.value); setSent(false); }}
                />
              </label>
              <label className={`${s.field} ${s.fieldFull}`}>
                {reachBy === "email" ? "Email address" : "Email for your confirmation (optional)"}
                <input
                  type="email"
                  required={reachBy === "email"}
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  readOnly={Boolean(me)}
                  onChange={(e) => { setEmailInput(e.target.value); setSent(false); }}
                />
              </label>
            </div>

            {sentOrderNum ? (
              <div className={s.sentCard} role="status">
                <p className="label-l">Order saved · {sentOrderNum}</p>
                <p>
                  Your {bigOrder ? "big " : ""}{mode} order has been logged in the butcher queue for{" "}
                  <strong>{mode === "pickup" ? `${activePickupDay?.shortLabel} at ${activePickupSlot}` : `${activeDelivDay?.shortLabel} (${pickedDelivWin})`}</strong>.
                  Track it in <Link href="/account">My Account</Link> or manage it in <Link href="/admin">Shop Admin</Link>.
                </p>
              </div>
            ) : (
              <div className={s.submitRow}>
                {orderError && <p className="tm-auth-error" role="alert">{orderError}</p>}
                <button className="tm-btn tm-btn-primary" type="submit" disabled={!canSubmit || submitting}>
                  {submitting
                    ? "Sending order…"
                    : mode === "pickup" && paymentFlow === "flat_deposit" && depositAmount > 0
                      ? `Place order · Apply $${depositAmount.toFixed(2)} deposit`
                      : bigOrder
                        ? mode === "pickup"
                          ? "Submit big pickup order"
                          : "Submit big delivery request"
                        : mode === "pickup"
                          ? "Complete pickup order ($0 today)"
                          : "Request delivery order"}
                </button>
                <p className={s.submitFine}>
                  {mode === "pickup"
                    ? `Everything is weighed and priced at pickup.${PRICES_ARE_PROVISIONAL ? ` ${PROVISIONAL_PRICE_NOTE}` : ""} Food allergy? Call ${shop.phone} before ordering.`
                    : `We call to confirm your order and take payment by phone. Nothing is charged online.`}
                </p>
              </div>
            )}
          </section>
        </form>

        {/* Right column: Sticky Order Summary */}
        <aside className={s.summaryCol} aria-label="Order summary">
          <div className={s.summaryCard}>
            <div className={s.summaryHead}>
              <h2 className="display-m">Order summary</h2>
              {lines.length > 0 && <span className={s.countBadge}>{lines.length}</span>}
            </div>

            {lines.length === 0 ? (
              <div className={s.emptyCart}>
                <p>
                  {bigOrder
                    ? "No individual counter cuts added yet — list your bulk order on the left, or browse the counter to add specific cuts."
                    : "Your order is currently empty."}
                </p>
                <Link href="/order" className="tm-btn tm-btn-outline">Browse the counter →</Link>
              </div>
            ) : (
              <ul className={s.summaryLines}>
                {lines.map((l) => {
                  const unitPrice = getItemPrice(l.id);
                  const lineTotal = unitPrice * l.qty;
                  return (
                    <li key={l.key} className={s.summaryLine}>
                      <div className={s.summaryLineTop}>
                        <div className={s.productInfo}>
                          <p className={s.productName}>{l.name}</p>
                          <p className={s.productMeta}>
                            {formatPrice(unitPrice, l.unit)}
                            {l.option ? ` · ${l.option}` : ""}
                          </p>
                        </div>
                        <div className={s.linePriceCol}>
                          <strong className={s.lineTotal}>${lineTotal.toFixed(2)}</strong>
                          <div className={s.miniControls}>
                            <div className={s.miniStepper}>
                              <button type="button" aria-label={`Less ${l.name}`} onClick={() => changeQty(l.key, -step(l.unit))}>−</button>
                              <span>{fmt(l.qty, l.unit)}</span>
                              <button type="button" aria-label={`More ${l.name}`} onClick={() => changeQty(l.key, step(l.unit))}>+</button>
                            </div>
                            <button type="button" className={s.miniRemove} aria-label={`Remove ${l.name}`} onClick={() => removeFromCart(l.key)}>×</button>
                          </div>
                        </div>
                      </div>
                      <input
                        className={s.lineNote}
                        placeholder="Cut note: thickness, trimming…"
                        value={l.note}
                        onChange={(e) => updateLineNote(l.key, e.target.value)}
                      />
                    </li>
                  );
                })}
              </ul>
            )}

            {lines.length > 0 && (
              <div className={s.priceBreakdown}>
                {DEPOSITS_LIVE && mode === "pickup" && <div className={s.payModeSwitch} role="group" aria-label="Payment method">
                  <button
                    type="button"
                    aria-pressed={paymentFlow === "flat_deposit"}
                    data-active={paymentFlow === "flat_deposit" || undefined}
                    onClick={() => setPaymentFlow("flat_deposit")}
                  >
                    Flat Deposit Credit
                  </button>
                  <button
                    type="button"
                    aria-pressed={paymentFlow === "pay_at_counter"}
                    data-active={paymentFlow === "pay_at_counter" || undefined}
                    onClick={() => setPaymentFlow("pay_at_counter")}
                  >
                    Pay at Counter ($0)
                  </button>
                </div>}

                <div className={s.priceRow}>
                  <span>Subtotal</span>
                  <strong>${subtotal.toFixed(2)}</strong>
                </div>
                {groceryTax > 0 && (
                  <div className={s.priceRow}>
                    <span>Est. sales tax · groceries (2.25%)</span>
                    <strong>${groceryTax.toFixed(2)}</strong>
                  </div>
                )}
                {generalTax > 0 && (
                  <div className={s.priceRow}>
                    <span>Est. sales tax · rubs/prepared (10.00%)</span>
                    <strong>${generalTax.toFixed(2)}</strong>
                  </div>
                )}
                {mode === "delivery" && delivFeeNum > 0 && (
                  <div className={s.priceRow}>
                    <span>Local delivery ({town})</span>
                    <strong>${delivFeeNum.toFixed(2)}</strong>
                  </div>
                )}

                <div className={s.estTotalRow}>
                  <span>Est. Total</span>
                  <strong>${estTotal.toFixed(2)}</strong>
                </div>
                <div className={s.maxCapRow}>
                  <span>Most you could pay (+5% cap, max +$15)</span>
                  <strong>${maxCouldPay.toFixed(2)}</strong>
                </div>

                {DEPOSITS_LIVE && mode === "pickup" && paymentFlow === "flat_deposit" ? (
                  <>
                    <ul className={s.depositTiers} aria-label="Order deposit tiers">
                      {DEPOSIT_TIERS.map((tier) => {
                        const isActive = tier.id === depositTierId;
                        return (
                          <li key={tier.id} data-active={isActive || undefined}>
                            <span>{tier.label}</span>
                            <strong>${tier.deposit} deposit</strong>
                          </li>
                        );
                      })}
                    </ul>

                    <div className={s.depositBox}>
                      <div className={s.depositBoxTop}>
                        <div>
                          <strong>Order Deposit (Applied to Order)</strong>
                          <p>100% applied as counter credit · remaining weighed balance settled at {mode === "pickup" ? "pickup" : "delivery"}</p>
                        </div>
                        <span className={s.depositAmt}>${depositAmount.toFixed(2)}</span>
                      </div>
                      <div className={s.depositBoxBal}>
                        <span>Est. balance after deposit &amp; weighing</span>
                        <strong>${estBalanceAfterDeposit.toFixed(2)}</strong>
                      </div>
                    </div>

                    <p className={s.depositFine}>
                      *Order deposit is 100% applied to your order · refundable until cutting begins.{" "}
                      <Link href="/checkout-details#deposit" className={s.detailsLink}>How deposits &amp; tax work →</Link>
                    </p>
                  </>
                ) : (
                  <div className={s.pricingCallout}>
                    <div className={s.pricingTop}>
                      <span>Due online today</span>
                      <strong>$0.00</strong>
                    </div>
                    <p>
                      {mode === "pickup"
                        ? `Pay the full scale-weighed total (about $${estTotal.toFixed(2)}) at the counter when you pick up.`
                        : `We call to confirm and take payment (about $${estTotal.toFixed(2)}) by phone before your order goes out.`}{" "}
                      <Link href="/checkout-details#deposit" className={s.detailsLink}>How pricing &amp; tax work →</Link>
                    </p>
                  </div>
                )}
              </div>
            )}

            <dl className={s.metaList}>
              {bigOrder && (
                <>
                  <div>
                    <dt>Order type</dt>
                    <dd className={s.goldVal}>Big order · {guestCount}</dd>
                  </div>
                  {occasion && (
                    <div>
                      <dt>Occasion</dt>
                      <dd>{occasion}</dd>
                    </div>
                  )}
                </>
              )}
              <div>
                <dt>Fulfillment</dt>
                <dd>{mode === "pickup" ? "Counter pickup" : town && town !== "other" ? `Delivery · ${town}` : "Local delivery"}</dd>
              </div>
              <div>
                <dt>Day</dt>
                <dd>{mode === "pickup" ? activePickupDay?.shortLabel ?? "—" : activeDelivDay?.shortLabel ?? "—"}</dd>
              </div>
              <div>
                <dt>Time</dt>
                <dd>{mode === "pickup" ? activePickupSlot || "—" : pickedDelivWin}</dd>
              </div>
              {mode === "delivery" && (
                <div>
                  <dt>Delivery fee</dt>
                  <dd className={s.goldVal}>{quote.fee}</dd>
                </div>
              )}
            </dl>

            {lines.length === 0 && (
              <div className={s.pricingCallout}>
                <div className={s.pricingTop}>
                  <span>Due online today</span>
                  <strong>$0.00</strong>
                </div>
                <p>
                  {mode === "pickup"
                    ? "Every cut is trimmed and weighed fresh at the counter — add cuts to see your live estimate."
                    : `Minimum $${quote.minimum} before tax. We call to confirm weight and take payment before dispatch.`}
                </p>
              </div>
            )}

            {/* Account & Preferred Contact Box */}
            <div className={s.accountBox}>
              <p className={s.accountKicker}>{me ? "Signed in account" : "Customer account"}</p>
              {me ? (
                <div className={s.accountInfo}>
                  <strong>{me.name}</strong>
                  <span>{me.email}{me.phone ? ` · ${me.phone}` : ""}</span>
                </div>
              ) : (
                <div className={s.accountGuest}>
                  <span>Sign in to save your info for faster orders.</span>
                  <button type="button" className={s.linkBtn} onClick={() => accountDialog.set("signin")}>Sign in / Sign up</button>
                </div>
              )}

              <p className={s.reachKicker}>How should we reach you?</p>
              <div className={s.reachRow} role="group" aria-label="Preferred contact method">
                <button
                  type="button"
                  className={s.reachBtn}
                  aria-pressed={reachBy === "call"}
                  data-active={reachBy === "call" || undefined}
                  onClick={() => selectReachBy("call")}
                >
                  <PhoneIcon /> Call Me
                </button>
                <button
                  type="button"
                  className={s.reachBtn}
                  aria-pressed={reachBy === "email"}
                  data-active={reachBy === "email" || undefined}
                  onClick={() => selectReachBy("email")}
                >
                  <MailIcon /> Email Me
                </button>
              </div>
              {reachBy === "call" ? (
                <input
                  type="tel"
                  className={s.reachInput}
                  aria-label="Phone number for order updates"
                  placeholder="(847) 555-0199"
                  value={phone}
                  onChange={(e) => { setPhoneInput(e.target.value); setSent(false); }}
                />
              ) : (
                <input
                  type="email"
                  className={s.reachInput}
                  aria-label="Email address for order updates"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => { setEmailInput(e.target.value); setSent(false); }}
                />
              )}
              <p className={s.reachHint}>
                {reachBy === "call"
                  ? `We'll call ${phone || "your number"} with any questions or order updates.`
                  : `We'll email ${email || "your address"} with order updates.`}
              </p>
            </div>

            {/* Butcher trust card */}
            <div className={s.butcherTrust}>
              <Image src="/photos/butcher.jpg" alt="" width={40} height={40} className={s.butcherAvatar} />
              <div>
                <strong>Cut fresh by our butchers since 1973.</strong>
                <span>{shop.name} · {shop.street}</span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

const PinIcon = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 22s7-5.7 7-12a7 7 0 1 0-14 0c0 6.3 7 12 7 12Z" />
    <circle cx="12" cy="10" r="2.5" />
  </svg>
);

const PhoneIcon = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
    <path d="M6.6 10.8a15.2 15.2 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.24c1.12.37 2.33.57 3.6.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1C10.6 21 3 13.4 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.27.2 2.48.57 3.6a1 1 0 0 1-.25 1l-2.22 2.2Z" />
  </svg>
);

const MailIcon = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <path d="m3 7 9 6 9-6" />
  </svg>
);
