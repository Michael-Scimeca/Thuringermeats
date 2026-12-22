import { calculateOrderPricing, type PaymentFlow } from "@/lib/checkout";
import { createDepositPaymentIntent, isStripeConfigured } from "@/lib/server/stripe";

/**
 * Preview or create a Stripe PaymentIntent for an Order Deposit.
 * Server always recomputes prices from the catalog (never trusts browser totals).
 */
export async function POST(request: Request) {
  const body = (await request.json()) as {
    orderNumber?: string;
    paymentFlow?: PaymentFlow;
    deliveryFeeLabel?: string;
    customerEmail?: string;
    customerName?: string;
    items?: { id: string; name?: string; qty: number }[];
  };

  const items = Array.isArray(body.items) ? body.items : [];
  const pricing = calculateOrderPricing(items, {
    deliveryFeeLabel: body.deliveryFeeLabel,
    paymentFlow: body.paymentFlow === "pay_at_counter" ? "pay_at_counter" : "flat_deposit",
  });

  const intent = await createDepositPaymentIntent({
    orderNumber: body.orderNumber || "DRAFT",
    depositAmount: pricing.depositAmount,
    customerEmail: body.customerEmail,
    customerName: body.customerName,
  });

  return Response.json({
    stripeLive: isStripeConfigured(),
    pricing: {
      ...pricing,
      depositStatus: intent.depositStatus,
      stripePaymentIntentId: intent.paymentIntentId || undefined,
    },
    intent,
  });
}

export async function GET() {
  return Response.json({
    stripeLive: isStripeConfigured(),
    publishableKeyConfigured: Boolean(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY),
    webhookSecretConfigured: Boolean(process.env.STRIPE_WEBHOOK_SECRET),
  });
}

