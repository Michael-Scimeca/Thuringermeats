import "server-only";
import { randomBytes } from "node:crypto";
import type { DepositStatus } from "@/lib/checkout";

export type StripeDepositResult = {
  mode: "stripe_live" | "stripe_preview";
  paymentIntentId: string;
  clientSecret: string | null;
  depositStatus: DepositStatus;
  amountCents: number;
  note: string;
};

export function isStripeConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_SECRET_KEY.startsWith("sk_"));
}

/**
 * Creates a Stripe PaymentIntent for the Flat Order Deposit (with setup_future_usage=off_session
 * so the weighed pickup balance can be settled smoothly at the counter).
 *
 * When STRIPE_SECRET_KEY is not set yet, runs in safe preview mode so the entire deposit ->
 * Order Success -> Counter Pickup credit subtraction flow works immediately without API keys.
 */
export async function createDepositPaymentIntent(opts: {
  orderNumber: string;
  depositAmount: number;
  customerEmail?: string;
  customerName?: string;
}): Promise<StripeDepositResult> {
  const amountCents = Math.max(0, Math.round(opts.depositAmount * 100));

  if (amountCents === 0) {
    return {
      mode: isStripeConfigured() ? "stripe_live" : "stripe_preview",
      paymentIntentId: "",
      clientSecret: null,
      depositStatus: "none",
      amountCents: 0,
      note: "No deposit collected ($0 online).",
    };
  }

  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey || !secretKey.startsWith("sk_")) {
    const suffix = randomBytes(6).toString("hex");
    return {
      mode: "stripe_preview",
      paymentIntentId: `pi_preview_${suffix}`,
      clientSecret: null,
      depositStatus: "preview_applied",
      amountCents,
      note: "Stripe preview mode — add STRIPE_SECRET_KEY in .env.local to charge live cards.",
    };
  }

  const body = new URLSearchParams({
    amount: String(amountCents),
    currency: "usd",
    setup_future_usage: "off_session",
    "automatic_payment_methods[enabled]": "true",
    description: `Thuringer Meats Order Deposit — ${opts.orderNumber}`,
    "metadata[orderNumber]": opts.orderNumber,
    "metadata[shop]": "Thuringer Meats (Arlington Heights)",
  });
  if (opts.customerEmail) body.set("receipt_email", opts.customerEmail);
  if (opts.customerName) body.set("metadata[customerName]", opts.customerName);

  const res = await fetch("https://api.stripe.com/v1/payment_intents", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secretKey}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: body.toString(),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Stripe PaymentIntent failed (${res.status}): ${errText.slice(0, 200)}`);
  }

  const pi = (await res.json()) as { id: string; client_secret?: string };
  return {
    mode: "stripe_live",
    paymentIntentId: pi.id,
    clientSecret: pi.client_secret ?? null,
    depositStatus: "paid",
    amountCents,
    note: "Live Stripe PaymentIntent created (card saved for weighed pickup balance).",
  };
}

