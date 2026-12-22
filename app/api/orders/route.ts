import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { cookies } from "next/headers";
import { calculateOrderPricing, type OrderPricingSummary, type PaymentFlow } from "@/lib/checkout";
import { delivery as deliveryRules, deliveryQuote } from "@/lib/delivery";
import type { OrderLine, OrderStatus, ShopOrder } from "@/lib/orders";
import { SLOT_CAPACITY, slotKey, slotWeight } from "@/lib/pickup";
import { readInventoryDb } from "@/lib/inventory";
import { seal, unseal } from "@/lib/server/admin/core";
import { currentOperator, requireOperator } from "@/lib/server/admin/session";
import { cookieOptions, currentCustomer } from "@/lib/server/auth/session";
import { sendOrderConfirmation } from "@/lib/server/emails/order";
import { normalizePhone, prettyPhone } from "@/lib/server/phone";
import { hit } from "@/lib/server/rate-limit";
import { clientIp, forbidden, jsonBody, sameOrigin } from "@/lib/server/request";
import { createDepositPaymentIntent, isStripeConfigured } from "@/lib/server/stripe";

const DB_PATH = path.join(process.cwd(), "lib/orders-db.json");
const VALID_STATUSES: OrderStatus[] = ["new", "cutting", "ready", "completed", "cancelled"];

async function readOrders(): Promise<ShopOrder[]> {
  try {
    const raw = await readFile(DB_PATH, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ShopOrder[]) : [];
  } catch {
    return [];
  }
}

async function writeOrders(orders: ShopOrder[]) {
  await writeFile(DB_PATH, JSON.stringify(orders, null, 2) + "\n", "utf8");
}

/** Remembers, in a signed cookie, the orders placed from this browser, so a guest can see their own confirmation. */
const GUEST_ORDERS_COOKIE = "tm_orders";
const GUEST_ORDERS_SECONDS = 30 * 24 * 3600;
async function guestOrderNumbers(): Promise<string[]> {
  return unseal<{ n: string[] }>((await cookies()).get(GUEST_ORDERS_COOKIE)?.value)?.n ?? [];
}

const noStore = { "Cache-Control": "no-store" };
const text = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max);
const bad = (error: string, status = 400, code?: string) => Response.json({ error, code }, { status });

/**
 * Orders the caller may see. Staff at an unlocked counter see everything (and may filter by email or
 * order number). A signed-in customer sees the orders under their own account or confirmed email.
 * A guest sees only the orders placed from this browser. Nobody can look up someone else's orders.
 */
export async function GET(request: Request) {
  const orders = await readOrders();
  const { searchParams } = new URL(request.url);
  const orderNumber = searchParams.get("orderNumber")?.trim().toUpperCase();

  let visible: ShopOrder[];
  if (await currentOperator()) {
    const email = searchParams.get("email")?.trim().toLowerCase();
    visible = email ? orders.filter((o) => o.customer.email.toLowerCase() === email) : orders;
  } else {
    const me = await currentCustomer();
    const mine = new Set(await guestOrderNumbers());
    const myEmail = me?.emailVerified ? me.email.toLowerCase() : null;
    visible = orders.filter(
      (o) => mine.has(o.orderNumber) || (me && o.customerId === me.id) || (myEmail !== null && o.customer.email.toLowerCase() === myEmail),
    );
  }
  if (orderNumber) visible = visible.filter((o) => o.orderNumber.toUpperCase() === orderNumber);
  return Response.json(visible, { headers: noStore });
}

/** Create a new pickup, delivery, or big order from checkout, the delivery scheduler, or the counter. */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return forbidden();
  const operator = await currentOperator();
  if (!operator && !(await hit(`order:${clientIp(request)}`, 10, 3600)).allowed) {
    return bad("Too many orders from this connection. Please call the shop.", 429);
  }
  const me = operator ? null : await currentCustomer();
  if (me && !me.emailVerified) {
    return bad("Please confirm your email before placing an order. We sent you a link, and you can send it again from your account page.", 403, "email_unverified");
  }

  const body = (await jsonBody(request)) as Partial<ShopOrder> & { paymentFlow?: PaymentFlow };
  const orders = await readOrders();

  const cleanItems: OrderLine[] = Array.isArray(body.items)
    ? body.items.slice(0, 100).map((it) => ({
        id: text(it.id, 120),
        name: text(it.name, 120) || "Custom cut",
        option: it.option ? text(it.option, 120) : undefined,
        unit: it.unit === "lb" ? "lb" : "each",
        qty: Math.min(500, Math.max(0.25, Number(it.qty) || 1)),
        note: text(it.note, 500),
      }))
    : [];
  const mode = body.mode === "delivery" ? "delivery" : "pickup";
  const bigOrderSummary = text(body.bigOrderSummary, 2000);
  const name = text(body.customer?.name, 80);
  const phoneTen = normalizePhone(text(body.customer?.phone, 40));
  // A signed-in customer's order always goes under their own confirmed email.
  const email = (me ? me.email : text(body.customer?.email, 200)).toLowerCase();

  if (!cleanItems.length && !bigOrderSummary) return bad("Add at least one item to your order.");
  if (!operator) {
    if (!name) return bad("Please enter your name.");
    if (!phoneTen) return bad("Please enter a 10-digit phone number so we can reach you about your order.");
    if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return bad("That email address doesn't look right.");
  }

  // Deposits are only taken when card payments are switched on. Delivery is always paid by phone.
  const paymentFlow: PaymentFlow =
    body.paymentFlow === "flat_deposit" && mode === "pickup" && isStripeConfigured() ? "flat_deposit" : "pay_at_counter";

  // The delivery fee and minimum come from the town, never from the browser.
  const town = mode === "delivery" ? text(body.delivery?.town, 60) : "";
  const preTax = calculateOrderPricing(cleanItems, { paymentFlow: "pay_at_counter" }).subtotal;
  const quote = mode === "delivery" ? deliveryQuote(town, preTax) : null;
  if (mode === "delivery" && !operator) {
    if (!quote?.zone) return bad("Please choose your delivery town. If yours isn't listed, call the shop.");
    if (!text(body.delivery?.address, 200)) return bad("Please enter your street address.");
    if (cleanItems.length && preTax < quote.minimum) {
      return bad(`Delivery orders need at least $${quote.minimum} of products before tax. Yours is $${preTax.toFixed(2)}.`);
    }
  }

  // The browser read the out-of-stock list when the page loaded, which may have been a while ago.
  // Check it again here so a cut sold out in the shop can't be promised to someone online.
  if (!operator && cleanItems.length) {
    const inv = await readInventoryDb().catch(() => null);
    if (inv) {
      const soldOut = new Set(
        Object.values(inv.items)
          .filter((item) => item.stockQuantity <= 0)
          .map((item) => item.id),
      );
      const unavailable = cleanItems.filter((it) => soldOut.has(it.id)).map((it) => it.name);
      if (unavailable.length) {
        return bad(
          `${unavailable.join(", ")} ${unavailable.length === 1 ? "has" : "have"} just sold out. Please remove ${unavailable.length === 1 ? "it" : "them"} from your order, or call the shop and we'll see what we can do.`,
          409,
          "items_unavailable",
        );
      }
    }
  }

  // A pickup window can only hold so many orders. Counted here from the booked orders, because the
  // browser's own slot list can be stale by the time the customer presses the button.
  const scheduledAtDate = /^\d{4}-\d{2}-\d{2}$/.test(text(body.scheduledAtDate, 10)) ? text(body.scheduledAtDate, 10) : "";
  const scheduledWindow = text(body.scheduledWindow, 60);
  if (!operator && mode === "pickup" && scheduledAtDate && scheduledWindow) {
    const key = slotKey(scheduledAtDate, scheduledWindow);
    const booked = orders.reduce(
      (sum, o) =>
        o.mode === "pickup" && o.status !== "cancelled" && o.scheduledAtDate && slotKey(o.scheduledAtDate, o.scheduledWindow) === key
          ? sum + slotWeight(o.bigOrder)
          : sum,
      0,
    );
    if (booked + slotWeight(Boolean(body.bigOrder)) > SLOT_CAPACITY) {
      return bad("That pickup time just filled up. Please pick another time.", 409, "slot_full");
    }
  }

  const maxNum = orders.reduce((m, o) => {
    const n = parseInt(o.orderNumber.replace(/\D/g, ""), 10);
    return Number.isFinite(n) ? Math.max(m, n) : m;
  }, 1042);
  const nextNum = maxNum + 1;
  const orderNumber = `TM-${nextNum}`;

  // Authoritative server-side pricing & deposit calculation (never trust browser cart money)
  const fee = quote?.zone ? quote.fee : body.delivery?.fee ? text(body.delivery.fee, 40) : undefined;
  const computed = calculateOrderPricing(cleanItems, { deliveryFeeLabel: fee, paymentFlow });

  const depositIntent = await createDepositPaymentIntent({
    orderNumber,
    depositAmount: computed.depositAmount,
    customerEmail: email || undefined,
    customerName: name,
  });

  const pricing: OrderPricingSummary = {
    ...computed,
    depositStatus: depositIntent.depositStatus,
    stripePaymentIntentId: depositIntent.paymentIntentId || undefined,
  };

  const created: ShopOrder = {
    id: `ord-${nextNum}`,
    orderNumber,
    createdAt: new Date().toISOString(),
    status: "new",
    mode,
    bigOrder: Boolean(body.bigOrder),
    guestCount: body.guestCount ? text(body.guestCount, 40) : undefined,
    occasion: body.occasion ? text(body.occasion, 80) : undefined,
    bigOrderSummary: bigOrderSummary || undefined,
    scheduledDate: text(body.scheduledDate, 60) || "Next business day",
    scheduledAtDate: scheduledAtDate || undefined,
    scheduledWindow: text(body.scheduledWindow, 60) || (mode === "delivery" ? deliveryRules.windows[0] : "Counter pickup"),
    customerId: me?.id,
    customer: {
      name: name || "Guest",
      phone: phoneTen ? prettyPhone(phoneTen) : text(body.customer?.phone, 40),
      email,
      reachBy: body.customer?.reachBy === "email" && email ? "email" : "call",
    },
    delivery:
      mode === "delivery"
        ? {
            town,
            address: text(body.delivery?.address, 200),
            fee: fee ?? "",
            driverNotes: body.delivery?.driverNotes ? text(body.delivery.driverNotes, 500) : undefined,
          }
        : undefined,
    butcherNote: text(body.butcherNote, 2000),
    staffNote: "",
    customerNotified: false,
    items: cleanItems,
    pricing,
  };

  // Walk-in sales rung up by staff don't need a confirmation; every online order gets one.
  if (!operator) {
    const sent = await sendOrderConfirmation(created);
    created.customerNotified = sent.email === "sent" || sent.sms === "sent";
  }
  orders.unshift(created);
  await writeOrders(orders);

  if (!operator) {
    const mine = [orderNumber, ...(await guestOrderNumbers())].slice(0, 20);
    (await cookies()).set(GUEST_ORDERS_COOKIE, seal({ n: mine }, GUEST_ORDERS_SECONDS), cookieOptions(GUEST_ORDERS_SECONDS));
  }
  return Response.json(created, { status: 201, headers: noStore });
}

/** Staff only. Update order status, weighed lb/price per item, staff notes, deposit settlement, or notified state. */
export async function PATCH(request: Request) {
  if (!sameOrigin(request)) return forbidden();
  const gate = await requireOperator("workQueue");
  if ("response" in gate) return gate.response;

  const body = (await jsonBody(request)) as {
    id?: string;
    status?: OrderStatus;
    staffNote?: string;
    customerNotified?: boolean;
    items?: OrderLine[];
    pricing?: Partial<OrderPricingSummary>;
  };

  if (!body.id) return Response.json({ error: "Missing order id" }, { status: 400 });

  const orders = await readOrders();
  const idx = orders.findIndex((o) => o.id === body.id);
  if (idx === -1) return Response.json({ error: "Order not found" }, { status: 404 });

  const current = orders[idx];
  const nextItems = Array.isArray(body.items) ? body.items : current.items;
  const hasWeighed = nextItems.some((it) => typeof it.finalPrice === "number" && it.finalPrice > 0);
  const recomputed = calculateOrderPricing(nextItems, {
    deliveryFeeLabel: current.delivery?.fee,
    paymentFlow: current.pricing?.paymentFlow ?? "pay_at_counter",
    useFinalPrices: hasWeighed,
  });

  const existingDeposit = current.pricing?.depositAmount ?? 0;
  const mergedPricing: OrderPricingSummary = {
    ...recomputed,
    ...(current.pricing ?? {}),
    subtotal: recomputed.subtotal,
    groceryBase: recomputed.groceryBase,
    generalBase: recomputed.generalBase,
    exemptBase: recomputed.exemptBase,
    groceryTax: recomputed.groceryTax,
    generalTax: recomputed.generalTax,
    taxTotal: recomputed.taxTotal,
    estTotal: recomputed.estTotal,
    depositAmount: body.pricing?.depositAmount ?? existingDeposit,
    estBalanceDue: Math.max(0, Number((recomputed.estTotal - (body.pricing?.depositAmount ?? existingDeposit)).toFixed(2))),
    ...(body.pricing ?? {}),
    ...(body.status === "completed" && !current.pricing?.settledAt ? { settledAt: new Date().toISOString() } : {}),
  };

  const updated: ShopOrder = {
    ...current,
    status: body.status && VALID_STATUSES.includes(body.status) ? body.status : current.status,
    staffNote: typeof body.staffNote === "string" ? body.staffNote : current.staffNote,
    customerNotified:
      typeof body.customerNotified === "boolean" ? body.customerNotified : current.customerNotified,
    items: nextItems,
    pricing: mergedPricing,
  };

  orders[idx] = updated;
  await writeOrders(orders);
  return Response.json(updated);
}
