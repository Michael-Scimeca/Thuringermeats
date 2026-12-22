import type { OrderPricingSummary } from "./checkout";

export type OrderStatus = "new" | "cutting" | "ready" | "completed" | "cancelled";
export type FulfillmentMode = "pickup" | "delivery";

export type OrderLine = {
  id: string;
  name: string;
  option?: string;
  unit: "lb" | "each";
  qty: number;
  note: string;
  /** Filled in by the butcher at the scale when weighing the order. */
  actualWeightLb?: number;
  finalPrice?: number;
};

export type ShopOrder = {
  id: string;
  orderNumber: string;
  createdAt: string;
  status: OrderStatus;
  mode: FulfillmentMode;
  bigOrder: boolean;
  guestCount?: string;
  occasion?: string;
  bigOrderSummary?: string;
  scheduledDate: string;
  scheduledWindow: string;
  /** The pickup day as 2026-12-24, for counting how full a window is. Absent on older orders. */
  scheduledAtDate?: string;
  /** The account that placed it, when the customer was signed in. */
  customerId?: string;
  customer: {
    name: string;
    phone: string;
    email: string;
    reachBy: "call" | "email";
  };
  delivery?: {
    town: string;
    address: string;
    fee: string;
    driverNotes?: string;
  };
  butcherNote: string;
  staffNote: string;
  customerNotified: boolean;
  items: OrderLine[];
  /** Server-verified pricing, split IL tax, and flat order deposit credit. */
  pricing?: OrderPricingSummary;
};

export const ORDER_STATUS_META: Record<OrderStatus, { label: string; tone: "gold" | "blue" | "green" | "muted" | "red" }> = {
  new: { label: "New order", tone: "gold" },
  cutting: { label: "Being cut", tone: "blue" },
  ready: { label: "Weighed & ready", tone: "green" },
  completed: { label: "Completed", tone: "muted" },
  cancelled: { label: "Cancelled", tone: "red" },
};

export function calcTicketTotal(items: OrderLine[]): number {
  return items.reduce((sum, item) => sum + (Number(item.finalPrice) || 0), 0);
}

