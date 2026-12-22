"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { account } from "@/lib/account";
import { fmt } from "@/lib/cart";
import { calculateOrderPricing } from "@/lib/checkout";
import { getItemPrice } from "@/lib/order";
import { calcTicketTotal, type OrderStatus, type ShopOrder } from "@/lib/orders";
import { shop } from "@/lib/site";
import s from "./success.module.css";

const STAGES: {
  key: OrderStatus;
  num: string;
  pill: string;
  short: string;
  title: string;
  etaLabel: string;
  etaValue: string;
  detail: string;
}[] = [
  {
    key: "new",
    num: "01",
    pill: "Received",
    short: "Ticket Logged",
    title: "Order Received · In Butcher Queue",
    etaLabel: "Scheduled Window",
    etaValue: "Queued at Counter",
    detail: "Your ticket is printed behind the counter and queued for cutting.",
  },
  {
    key: "cutting",
    num: "02",
    pill: "Cutting",
    short: "On the Block",
    title: "Hand-Cutting & Trimming Now",
    etaLabel: "Counter Status",
    etaValue: "On the Butcher Block",
    detail: "Our butchers are trimming your cuts and packing sausages to order.",
  },
  {
    key: "ready",
    num: "03",
    pill: "Ready",
    short: "Weighed & Ready",
    title: "Wrapped & Waiting in the Cold Case",
    etaLabel: "Pickup Status",
    etaValue: "Ready at Counter",
    detail: "Weighed on our certified scale, wrapped in butcher paper, ready for pickup.",
  },
  {
    key: "completed",
    num: "04",
    pill: "Completed",
    short: "Picked Up",
    title: "Order Complete · Thank You",
    etaLabel: "Status",
    etaValue: "Completed",
    detail: "Logged in your Thuringer Meats account for 1-click reorders anytime.",
  },
];

const FALLBACK_SAMPLE: ShopOrder = {
  id: "ord-sample",
  orderNumber: "TM-1043",
  createdAt: new Date().toISOString(),
  status: "new",
  mode: "pickup",
  bigOrder: false,
  scheduledDate: "Today",
  scheduledWindow: "2:30 PM",
  customer: {
    name: "Sarah Miller",
    phone: "(847) 555-0142",
    email: "sarah@example.com",
    reachBy: "call",
  },
  butcherNote: '1.5" thick on steaks, wrap sausages separately.',
  staffNote: "",
  customerNotified: false,
  items: [
    { id: "steaks-ribeye-delmonico-spencer", name: "Ribeye (Delmonico/Spencer)", unit: "each", qty: 2, note: '1.5" thick' },
    { id: "sausages-smoked-thuringer", name: "Smoked Thuringer", unit: "lb", qty: 2, note: "" },
    { id: "sausages-knackwurst", name: "Knackwurst", unit: "lb", qty: 1, note: "" },
    { id: "salads-german-potato-salad", name: "German Potato Salad", unit: "lb", qty: 1, note: "" },
  ],
};

function parseStageParam(val: string | null): OrderStatus | null {
  if (!val) return null;
  if (val === "new" || val === "placed") return "new";
  if (val === "cutting" || val === "processing") return "cutting";
  if (val === "ready") return "ready";
  if (val === "completed" || val === "done") return "completed";
  if (val === "cancelled") return "cancelled";
  return null;
}

export function OrderSuccessClient() {
  const params = useSearchParams();
  const me = account.use();

  const orderNumberParam = params.get("orderNumber")?.trim() || "";
  const stageOverride = parseStageParam(params.get("stage"));
  const modeParam = params.get("mode");

  const [order, setOrder] = useState<ShopOrder | null>(null);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const fetchKey = orderNumberParam || "__latest__";

  useEffect(() => {
    let active = true;
    const url = orderNumberParam
      ? `/api/orders?orderNumber=${encodeURIComponent(orderNumberParam)}`
      : "/api/orders";

    const load = () => {
      fetch(url, { cache: "no-store" })
        .then((res) => (res.ok ? (res.json() as Promise<ShopOrder[]>) : []))
        .then((list) => {
          if (!active) return;
          if (list.length > 0) {
            setOrder(list[0]);
          } else {
            setOrder({
              ...FALLBACK_SAMPLE,
              orderNumber: orderNumberParam || FALLBACK_SAMPLE.orderNumber,
              mode: modeParam === "delivery" ? "delivery" : "pickup",
            });
          }
          setLoadedKey(fetchKey);
        })
        .catch(() => {
          if (!active) return;
          setOrder({
            ...FALLBACK_SAMPLE,
            orderNumber: orderNumberParam || FALLBACK_SAMPLE.orderNumber,
          });
          setLoadedKey(fetchKey);
        });
    };

    load();
    if (stageOverride) return () => { active = false; };
    const id = window.setInterval(load, 10_000);
    return () => {
      active = false;
      window.clearInterval(id);
    };
  }, [orderNumberParam, modeParam, fetchKey, stageOverride]);

  const loading = loadedKey !== fetchKey && !order;
  const activeOrder = order ?? FALLBACK_SAMPLE;
  const liveStatus: OrderStatus = stageOverride ?? activeOrder.status;
  const isCancelled = liveStatus === "cancelled";
  const stageIdx = isCancelled
    ? -1
    : Math.max(0, STAGES.findIndex((st) => st.key === liveStatus));
  const currentStage = STAGES[Math.max(0, stageIdx)] ?? STAGES[0];
  const isDelivery = activeOrder.mode === "delivery" || modeParam === "delivery";

  const weighedTotal = calcTicketTotal(activeOrder.items);
  const pricing =
    activeOrder.pricing ??
    calculateOrderPricing(activeOrder.items, {
      deliveryFeeLabel: activeOrder.delivery?.fee,
      paymentFlow: "pay_at_counter",
      useFinalPrices: weighedTotal > 0,
    });
  const displayTotal = pricing.estTotal;
  // A deposit only counts once a card was really charged.
  const depositCredit = pricing.depositStatus === "paid" ? pricing.depositAmount : 0;
  const remainingBalance = Math.max(0, Number((displayTotal - depositCredit).toFixed(2)));

  const qrTarget = `https://thuringermeats.com/admin?tab=counter&order=${encodeURIComponent(activeOrder.orderNumber)}`;
  const qrSrc = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&margin=6&bgcolor=ffffff&color=141926&data=${encodeURIComponent(qrTarget)}`;

  if (loading) {
    return (
      <div className={s.page}>
        <div className={s.loadingBox}>
          <div className={s.spinner} />
          <p>Loading your Thuringer Meats counter ticket…</p>
        </div>
      </div>
    );
  }

  return (
    <div className={s.page}>
      <div className={s.splitLayout}>
        {/* Left: Ticket, Pickup QR, Live Tracker, Scale Receipt, Info Cards */}
        <div className={s.ticketCol}>
          <div className={s.ticketCard}>
            <div className={s.topMeta}>
              <span className={s.crimsonRibbon}>
                ★ BESTELLUNG BESTÄTIGT · {isDelivery ? "LOCAL DELIVERY" : depositCredit > 0 ? "COUNTER PICKUP · DEPOSIT PAID" : "COUNTER PICKUP · PAY AT COUNTER"}
              </span>
              <span className={s.ticketNum}>TICKET #{activeOrder.orderNumber}</span>
            </div>

            <div className={s.headlineBlock}>
              <h1 className={s.headline}>
                Order <em>Received!</em>
              </h1>
              <p className={s.sub}>
                Thank you, <strong>{activeOrder.customer.name}</strong> — our Arlington Heights butchers have your
                ticket and will hand-cut and wrap your order in kraft butcher paper.{" "}
{activeOrder.customer.email ? (
                  <>
                    We sent a confirmation to <strong>{activeOrder.customer.email}</strong>.
                  </>
                ) : (
                  <>We&apos;ll call or text <strong>{activeOrder.customer.phone}</strong> with any questions.</>
                )}
              </p>
            </div>

            {/* Fast Counter Pickup QR Pass */}
            <div className={s.qrPass}>
              <div className={s.qrImgBox}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={qrSrc}
                  alt={`Pickup QR pass for order ${activeOrder.orderNumber}`}
                  width={104}
                  height={104}
                />
              </div>
              <div className={s.qrMeta}>
                <span className={s.qrKicker}>
                  {isDelivery ? "DELIVERY DISPATCH PASS" : "FAST COUNTER PICKUP PASS"}
                </span>
                <strong className={s.qrOrderNum}>Order #{activeOrder.orderNumber}</strong>
                <p className={s.qrHint}>
                  {isDelivery
                    ? "Our butcher team will call to confirm your order and total before the refrigerated van heads out."
                    : "Show this QR code or give your name at the Arthur Ave counter so our team can pull up your ticket instantly."}
                </p>
              </div>
            </div>

            {/* Live 4-Stage Counter Progress Tracker */}
            <section className={s.trackerBox} aria-label="Live order status">
              <div className={s.trackerHead}>
                <div>
                  <span className={s.trackerKicker}>
                    {isCancelled
                      ? "LIVE COUNTER TRACKER · CANCELLED"
                      : `LIVE COUNTER TRACKER · STEP ${stageIdx + 1} OF ${STAGES.length}`}
                  </span>
                  <h2 className={s.trackerTitle}>
                    {isCancelled ? "Order Cancelled" : currentStage.title}
                  </h2>
                </div>
                <div className={s.etaBox}>
                  <span>{isCancelled ? "Status" : currentStage.etaLabel}</span>
                  <strong>
                    {isCancelled
                      ? "Cancelled"
                      : stageIdx === 0
                        ? `${activeOrder.scheduledDate} · ${activeOrder.scheduledWindow}`
                        : currentStage.etaValue}
                  </strong>
                </div>
              </div>

              <ol className={s.segBar}>
                {STAGES.map((st, idx) => {
                  const finished = !isCancelled && stageIdx === STAGES.length - 1;
                  const done = !isCancelled && (idx < stageIdx || finished);
                  const active = !isCancelled && idx === stageIdx && !finished;
                  return (
                    <li
                      key={st.key}
                      className={s.seg}
                      data-state={finished ? "complete" : done ? "done" : active ? "active" : "todo"}
                    >
                      <span className={s.segNum}>{done ? "✓" : st.num}</span>
                      <span className={s.segLabel}>{st.pill}</span>
                    </li>
                  );
                })}
              </ol>

              <div className={s.stepCards}>
                {STAGES.map((st, idx) => {
                  const finished = !isCancelled && stageIdx === STAGES.length - 1;
                  const done = !isCancelled && (idx < stageIdx || finished);
                  const active = !isCancelled && idx === stageIdx && !finished;
                  return (
                    <div
                      key={st.key}
                      className={s.stepCard}
                      data-state={done ? "done" : active ? "active" : "todo"}
                    >
                      <div className={s.stepCardTop}>
                        <span>STEP {st.num}</span>
                        <small>{isCancelled ? "Cancelled" : done ? "✓ Done" : active ? "● Active" : "Pending"}</small>
                      </div>
                      <strong>{isDelivery && st.key === "completed" ? "Delivered" : st.short}</strong>
                      <p>
                        {isDelivery && st.key === "ready"
                          ? "Weighed on our certified scale, wrapped in butcher paper, and loaded for delivery."
                          : isDelivery && st.key === "new"
                            ? "Your ticket is printed behind the counter. We call to confirm and take payment."
                            : st.detail}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Kraft Butcher Scale Ticket */}
            <section className={s.scaleTicket} aria-label="Scale ticket breakdown">
              <div className={s.scaleInner}>
                <div className={s.scaleHeader}>
                  <span>THURINGER MEATS · SCALE TICKET</span>
                  <span>ARLINGTON HEIGHTS · EST. 1973</span>
                </div>

                {activeOrder.bigOrder && activeOrder.bigOrderSummary && (
                  <div className={s.bigOrderNote}>
                    <strong>Big Order ({activeOrder.guestCount || "Event"}):</strong> {activeOrder.bigOrderSummary}
                  </div>
                )}

                <div className={s.scaleItems}>
                  {activeOrder.items.map((it, i) => {
                    const lineEst =
                      typeof it.finalPrice === "number" && it.finalPrice > 0
                        ? it.finalPrice
                        : getItemPrice(it.id) * it.qty;
                    return (
                      <div key={`${it.id}-${i}`} className={s.scaleRow}>
                        <div>
                          <strong>{it.name}</strong>
                          {it.option && <span className={s.scaleOpt}> · {it.option}</span>}
                          {it.note && <p className={s.scaleNote}>Cut note: {it.note}</p>}
                        </div>
                        <div className={s.scaleRight}>
                          <span>{fmt(it.qty, it.unit)}</span>
                          <strong>${lineEst.toFixed(2)}</strong>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className={s.scaleTotals}>
                  <div className={s.scaleSubRow}>
                    <span>Subtotal</span>
                    <span>${pricing.subtotal.toFixed(2)}</span>
                  </div>
                  {pricing.groceryTax > 0 && (
                    <div className={s.scaleSubRow}>
                      <span>Est. Illinois Grocery Tax (2.25%)</span>
                      <span>${pricing.groceryTax.toFixed(2)}</span>
                    </div>
                  )}
                  {pricing.generalTax > 0 && (
                    <div className={s.scaleSubRow}>
                      <span>Est. Prepared / Rubs Tax (10.00%)</span>
                      <span>${pricing.generalTax.toFixed(2)}</span>
                    </div>
                  )}
                  {isDelivery && activeOrder.delivery?.fee && (
                    <div className={s.scaleSubRow}>
                      <span>Local Delivery ({activeOrder.delivery.town})</span>
                      <span>{activeOrder.delivery.fee}</span>
                    </div>
                  )}
                  <div className={s.scaleGrandRow}>
                    <span>{weighedTotal > 0 ? "Final Weighed Total" : "Estimated Counter Total"}</span>
                    <strong>${displayTotal.toFixed(2)}</strong>
                  </div>

                  {depositCredit > 0 ? (
                    <div className={s.creditBanner}>
                      <div className={s.creditBannerTop}>
                        <span>Butcher Counter Credit Loaded (Flat Deposit)</span>
                        <strong>−${depositCredit.toFixed(2)}</strong>
                      </div>
                      <div className={s.creditBannerBal}>
                        <span>Est. remaining balance due at {isDelivery ? "delivery" : "pickup"}</span>
                        <strong>${remainingBalance.toFixed(2)}</strong>
                      </div>
                      <p>
                        100% applied to your ticket — grab extra sausages, steaks, or German potato salad at pickup and
                        we&apos;ll add them right to your tab.{" "}
                      </p>
                    </div>
                  ) : (
                    <div className={s.payNotice}>
                      <strong>$0.00 Charged Online · Pay at {isDelivery ? "Phone Confirmation" : "Counter"}</strong>
                      <p>
                        Per-pound cuts are weighed live on our certified Hobart scale for exact final pricing.
                      </p>
                    </div>
                  )}
                </div>

                {activeOrder.butcherNote && (
                  <p className={s.ticketButcherNote}>
                    <strong>Butcher Note:</strong> {activeOrder.butcherNote}
                  </p>
                )}

                <div className={s.scaleFooter}>
                  <span>WRAPPED IN BUTCHER PAPER · HAND-CUT TO ORDER</span>
                  <span>624 ARTHUR AVE · (847) 253-4111</span>
                </div>
              </div>
            </section>

            {/* 4 Logistics Cards */}
            <div className={s.infoGrid}>
              <div className={s.infoCard}>
                <span className={s.infoLabel}>{isDelivery ? "Delivery Address" : "Pickup Location"}</span>
                {isDelivery && activeOrder.delivery ? (
                  <strong>
                    {activeOrder.delivery.address}
                    <br />
                    {activeOrder.delivery.town}, IL
                  </strong>
                ) : (
                  <a href={shop.map} target="_blank" rel="noopener noreferrer">
                    {shop.name}
                    <br />
                    {shop.street}, {shop.city}
                  </a>
                )}
              </div>

              <div className={s.infoCard} data-highlight="gold">
                <span className={s.infoLabel}>{isDelivery ? "Delivery Window" : "Pickup Window"}</span>
                <strong>
                  {activeOrder.scheduledDate}
                  <br />
                  {activeOrder.scheduledWindow}
                </strong>
              </div>

              <div className={s.infoCard}>
                <span className={s.infoLabel}>Butcher Counter</span>
                <a href={shop.tel}>
                  {shop.phone}
                  <br />
                  Mon–Fri 9–5 · Sat 9–4
                </a>
              </div>

              <div className={s.infoCard}>
                <span className={s.infoLabel}>Customer Contact</span>
                <strong>
                  {activeOrder.customer.phone || "On file"}
                  <br />
                  {activeOrder.customer.email || "Confirmed by phone"}
                </strong>
              </div>
            </div>

            {/* Actions */}
            <div className={s.actions}>
              <Link href="/order" className="tm-btn tm-btn-primary">
                Continue Shopping
              </Link>
              <Link href="/account" className="tm-btn tm-btn-outline">
                My Account · Orders
              </Link>
              {me?.role === "admin" && (
                <Link href="/admin?tab=counter" className={s.adminBtn}>
                  Open in Pickup Counter (Admin) →
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Right: Sticky Butcher Counter Visual */}
        <aside className={s.visualCol} aria-label="Thuringer Meats counter">
          <div className={s.visualSticky}>
            <Image
              src="/identity/board-03-full-packaging-suite.jpg"
              alt="Thuringer Meats engraved butcher paper parcel, kraft carryout bag, department seals, and hand-cut ribeye steaks"
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 44vw"
              className={s.visualImg}
            />
            <div className={s.visualOverlay}>
              <span className={s.visualBadge}>THÜRINGEN METZGEREI · EST. 1973</span>
              <h2>
                Hand-cut.
                <br />
                Wrapped in butcher paper.
                {liveStatus === "ready" && (
                  <>
                    <br />
                    <em>Ready at the counter.</em>
                  </>
                )}
              </h2>
              <p>
                {shop.street} · {shop.city} · {shop.phone}
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
