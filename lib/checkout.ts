import { getItemPrice } from "@/lib/order";

export type TaxBucket = "grocery" | "general" | "exempt";
export type PaymentFlow = "flat_deposit" | "pay_at_counter";
export type DepositStatus = "none" | "preview_applied" | "paid" | "refunded";

/** Arlington Heights / Cook County Illinois split sales tax rates. */
export const IL_TAX_RATES = {
  /** Raw meat, sausages, poultry, seafood, deli by the lb, cold salads & sides. */
  grocery: 0.0225,
  /** Hot prepared food, rubs/sauces, catering trays & merchandise. */
  general: 0.1,
  /** Gift certificates are non-taxable in Illinois until redeemed. */
  exempt: 0,
} as const;

export const DEPOSIT_TIERS = [
  {
    id: "under50",
    label: "Under $50 subtotal",
    range: "Under $50",
    min: 0,
    max: 50,
    deposit: 10,
    note: "$10 deposit (or full estimate if under $10) applied 100% to your ticket.",
  },
  {
    id: "50-100",
    label: "$50–$100 subtotal",
    range: "$50 – $99.99",
    min: 50,
    max: 100,
    deposit: 20,
    note: "$20 flat counter credit applied to your weighed total at pickup.",
  },
  {
    id: "100-200",
    label: "$100–$200 subtotal",
    range: "$100 – $199.99",
    min: 100,
    max: 200,
    deposit: 40,
    note: "$40 flat counter credit — zero odd cents to subtract at the register.",
  },
  {
    id: "200-400",
    label: "$200–$400 subtotal",
    range: "$200 – $399.99",
    min: 200,
    max: 400,
    deposit: 75,
    note: "$75 flat counter credit for roasts, party packs & big family orders.",
  },
  {
    id: "over400",
    label: "Over $400 subtotal",
    range: "$400+",
    min: 400,
    max: Infinity,
    deposit: 100,
    note: "$100 flat counter credit for holiday roasts, pig roasts & catering orders.",
  },
] as const;

export type DepositTier = (typeof DEPOSIT_TIERS)[number];

export type PricedItemInput = {
  id: string;
  name?: string;
  qty: number;
  /** Optional counter-weighed final price override (used when settling at the scale). */
  finalPrice?: number;
};

export type OrderPricingSummary = {
  subtotal: number;
  groceryBase: number;
  generalBase: number;
  exemptBase: number;
  groceryTax: number;
  generalTax: number;
  taxTotal: number;
  deliveryFee: number;
  estTotal: number;
  varianceCap: number;
  maxCouldPay: number;
  depositTierId: DepositTier["id"];
  depositAmount: number;
  estBalanceDue: number;
  paymentFlow: PaymentFlow;
  depositStatus: DepositStatus;
  stripePaymentIntentId?: string;
  settledAt?: string;
  finalBalancePaid?: number;
};

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

/** Classify a product into Illinois Grocery (2.25%), General/Prepared (10.00%), or Exempt (0%). */
export function classifyTaxBucket(id: string, name = ""): TaxBucket {
  const text = `${id} ${name}`.toLowerCase();
  if (/gift\s*cert|gift\s*card/.test(text)) return "exempt";
  if (
    id.startsWith("rubs-") ||
    /rub|seasoning|sauce|marinade|bbq\s*sauce|merch|hat|shirt|apron|charcoal|catering|hot\s+sandwich|heated/.test(text)
  ) {
    return "general";
  }
  return "grocery";
}

export function getDepositTier(subtotal: number): DepositTier {
  return DEPOSIT_TIERS.find((t) => subtotal >= t.min && subtotal < t.max) ?? DEPOSIT_TIERS[0];
}

export function parseDeliveryFee(feeLabel?: string): number {
  if (!feeLabel) return 0;
  const m = feeLabel.match(/\$(\d+(?:\.\d+)?)/);
  return m ? parseFloat(m[1]) : 0;
}

/** Authoritative pricing calculation shared by client preview, server POST /api/orders, and Counter settle. */
export function calculateOrderPricing(
  items: PricedItemInput[],
  opts?: {
    deliveryFeeLabel?: string;
    paymentFlow?: PaymentFlow;
    useFinalPrices?: boolean;
  },
): OrderPricingSummary {
  let groceryBase = 0;
  let generalBase = 0;
  let exemptBase = 0;

  for (const item of items) {
    const lineAmount =
      opts?.useFinalPrices && typeof item.finalPrice === "number" && item.finalPrice > 0
        ? item.finalPrice
        : getItemPrice(item.id) * (Number(item.qty) || 1);
    const bucket = classifyTaxBucket(item.id, item.name);
    if (bucket === "exempt") exemptBase += lineAmount;
    else if (bucket === "general") generalBase += lineAmount;
    else groceryBase += lineAmount;
  }

  groceryBase = round2(groceryBase);
  generalBase = round2(generalBase);
  exemptBase = round2(exemptBase);
  const subtotal = round2(groceryBase + generalBase + exemptBase);

  const groceryTax = round2(groceryBase * IL_TAX_RATES.grocery);
  const generalTax = round2(generalBase * IL_TAX_RATES.general);
  const taxTotal = round2(groceryTax + generalTax);
  const deliveryFee = round2(parseDeliveryFee(opts?.deliveryFeeLabel));
  const estTotal = round2(subtotal + taxTotal + deliveryFee);

  const varianceCap = round2(Math.min(15, subtotal * 0.05));
  const maxCouldPay = round2(estTotal + varianceCap);

  const tier = getDepositTier(subtotal);
  const paymentFlow: PaymentFlow = opts?.paymentFlow ?? "flat_deposit";
  const rawDeposit = items.length > 0 && subtotal > 0 ? Math.min(tier.deposit, estTotal) : 0;
  const depositAmount = paymentFlow === "flat_deposit" ? round2(rawDeposit) : 0;
  const estBalanceDue = round2(Math.max(0, estTotal - depositAmount));

  return {
    subtotal,
    groceryBase,
    generalBase,
    exemptBase,
    groceryTax,
    generalTax,
    taxTotal,
    deliveryFee,
    estTotal,
    varianceCap,
    maxCouldPay,
    depositTierId: tier.id,
    depositAmount,
    estBalanceDue,
    paymentFlow,
    depositStatus: depositAmount > 0 ? "preview_applied" : "none",
  };
}

