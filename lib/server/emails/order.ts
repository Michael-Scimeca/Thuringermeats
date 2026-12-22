import "server-only";
import type { ShopOrder } from "@/lib/orders";
import { config } from "../config";
import { layout, sendEmail, type Block } from "../email";
import { sendSms } from "../sms";

const first = (name: string) => name.trim().split(/\s+/)[0] || "there";
const money = (n: number) => `$${n.toFixed(2)}`;

/**
 * Order confirmation, sent the moment an order is placed: an email when we have an address,
 * and a text to the phone number the customer gave for order updates. Never throws, so a mail
 * problem can't lose an order.
 */
export async function sendOrderConfirmation(order: ShopOrder) {
  const delivery = order.mode === "delivery";
  const when = `${order.scheduledDate}, ${order.scheduledWindow}`;
  const p = order.pricing;
  const rows: [string, string][] = order.items.map((i) => [
    `${i.name}${i.option ? ` (${i.option})` : ""}`,
    i.unit === "lb" ? `${i.qty} lb` : `× ${i.qty}`,
  ]);
  if (p) {
    rows.push(["Estimated total", money(p.estTotal)]);
    if (p.depositAmount > 0 && p.depositStatus === "paid") rows.push(["Deposit paid", `−${money(p.depositAmount)}`]);
  }

  const blocks: Block[] = [
    { p: `Hi ${first(order.customer.name)}, we have your order ${order.orderNumber}.` },
    { rows: [[delivery ? "Delivery" : "Pickup", when], [delivery ? "Deliver to" : "Pick up at", delivery ? `${order.delivery?.address ?? ""}, ${order.delivery?.town ?? ""}` : config.shopAddress]] },
    ...(rows.length ? [{ rows }] : []),
    ...(order.bigOrderSummary ? [{ p: `Your request: ${order.bigOrderSummary}` }] : []),
    { p: delivery
        ? "We'll call to confirm your order and take payment before it goes out. Nothing has been charged online."
        : "Everything is weighed and priced at the counter, so the final total can differ a little. You pay when you pick up." },
    { button: { label: "Follow your order", url: `${config.siteUrl}/account` } },
    { note: `Need to change something? Call us at ${config.shopPhone}.` },
  ];

  const out: { email?: string; sms?: string } = {};
  try {
    if (order.customer.email) {
      out.email = (await sendEmail({
        to: order.customer.email,
        subject: `Order ${order.orderNumber} received — ${config.shopName}`,
        ...layout({ title: "We have your order", preheader: `${delivery ? "Delivery" : "Pickup"}: ${when}`, blocks }),
      })).status;
    }
  } catch (e) {
    out.email = `failed: ${e instanceof Error ? e.message : e}`;
  }
  try {
    if (order.customer.phone) {
      out.sms = (await sendSms(
        order.customer.phone,
        `${config.shopName}: we have your order ${order.orderNumber}. ${delivery ? "Delivery" : "Pickup"} ${when}. Questions? ${config.shopPhone}`,
      )).status;
    }
  } catch (e) {
    out.sms = `failed: ${e instanceof Error ? e.message : e}`;
  }
  return out;
}
