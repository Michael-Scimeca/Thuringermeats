/**
 * Every table the accounts, ordering and back-office features use (build spec, section 1).
 *
 * Rules that apply to all of it:
 * - Money is stored in whole cents (integers), never floating dollars.
 * - Tokens, codes, PINs and passwords are stored only as hashes.
 * - No card data is ever stored: only the payment provider's IDs.
 */
import { sql } from "drizzle-orm";
import {
  boolean, check, index, integer, jsonb, numeric, pgTable, primaryKey, serial, text, timestamp, uniqueIndex,
} from "drizzle-orm/pg-core";

const id = () => text("id").primaryKey().$defaultFn(() => crypto.randomUUID());
const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const at = (name: string) => timestamp(name, { withTimezone: true });

/* ---------- People ---------- */

export const customers = pgTable("customers", {
  id: id(),
  createdAt: createdAt(),
  email: text("email").notNull(), // always lowercase
  passwordHash: text("password_hash"), // empty for social-only accounts
  name: text("name"),
  username: text("username"), // a-z 0-9 _ -, max 30
  phone: text("phone"),
  phoneNormalized: text("phone_normalized"), // 10 digits
  phoneVerifiedAt: at("phone_verified_at"), // only after a texted code
  address: text("address"),
  birthday: text("birthday"),
  preferredPickupTime: text("preferred_pickup_time"),
  bio: text("bio"),
  favoriteCut: text("favorite_cut"),
  avatar: text("avatar"),
  emailVerified: boolean("email_verified").notNull().default(false),
  verifyTokenHash: text("verify_token_hash"),
  verifyTokenExpiry: at("verify_token_expiry"), // 24 h
  resetTokenHash: text("reset_token_hash"),
  resetTokenExpiry: at("reset_token_expiry"), // 1 h
  autoSignInTokenHash: text("auto_sign_in_token_hash"),
  autoSignInExpiry: at("auto_sign_in_expiry"), // 2 min, single use
  sessionVersion: integer("session_version").notNull().default(0), // bump to sign out other sessions
  isAdmin: boolean("is_admin").notNull().default(false), // never settable by the customer
  newsletter: boolean("newsletter").notNull().default(false),
  newsletterAt: at("newsletter_at"),
  marketingEmailOptOut: boolean("marketing_email_opt_out").notNull().default(false),
  marketingEmailOptOutAt: at("marketing_email_opt_out_at"),
  smsMarketingOptIn: boolean("sms_marketing_opt_in").notNull().default(false),
  smsMarketingOptInAt: at("sms_marketing_opt_in_at"),
  stripeCustomerId: text("stripe_customer_id"),
  cart: jsonb("cart").$type<CartLine[]>(), // saved cart, so it follows them across devices
  cartUpdatedAt: at("cart_updated_at"),
  loyaltyStamps: integer("loyalty_stamps").notNull().default(0),
  loyaltyRewards: integer("loyalty_rewards").notNull().default(0),
  anonymizedAt: at("anonymized_at"),
}, (t) => [
  uniqueIndex("customers_email_key").on(t.email),
  uniqueIndex("customers_username_key").on(t.username),
  index("customers_phone_idx").on(t.phoneNormalized),
  check("customers_email_lowercase", sql`${t.email} = lower(${t.email})`),
]);

export const staffRoles = ["owner", "manager", "butcher", "cashier", "employee"] as const;
export type StaffRole = (typeof staffRoles)[number];

export const staff = pgTable("staff", {
  id: id(),
  createdAt: createdAt(),
  name: text("name").notNull(),
  username: text("username").notNull(),
  email: text("email"),
  phone: text("phone"),
  photo: text("photo"),
  role: text("role").$type<StaffRole>().notNull(),
  store: text("store"), // a store id, or null for all stores
  pinHash: text("pin_hash"),
  passwordHash: text("password_hash"), // owner and managers may also sign in by email
  active: boolean("active").notNull().default(true),
}, (t) => [
  uniqueIndex("staff_username_key").on(t.username),
  check("staff_role_valid", sql`${t.role} in ('owner', 'manager', 'butcher', 'cashier', 'employee')`),
]);

/* ---------- Catalogue and capacity ---------- */

export const products = pgTable("products", {
  id: text("id").primaryKey(), // the same ids the menu uses, such as "steaks-ribeye"
  createdAt: createdAt(),
  name: text("name").notNull(),
  category: text("category").notNull(),
  unit: text("unit").$type<"each" | "lb">().notNull(),
  priceCents: integer("price_cents"), // per unit or per lb; null until the shop sets it
  averageWeightLb: numeric("average_weight_lb", { precision: 8, scale: 3 }), // for "about $X" estimates
  stock: integer("stock"), // null means not tracked
  dailyResetQuantity: integer("daily_reset_quantity"),
  lowStockThreshold: integer("low_stock_threshold"),
  taxCategory: text("tax_category").$type<TaxCategory>().notNull().default("grocery"),
  stores: jsonb("stores").$type<string[]>(), // null means every store
  soldOut: boolean("sold_out").notNull().default(false),
  photo: text("photo"),
  active: boolean("active").notNull().default(true),
});

export const pickupCapacity = pgTable("pickup_capacity", {
  id: serial("id").primaryKey(),
  store: text("store").notNull(),
  kind: text("kind").$type<"pickup" | "delivery">().notNull().default("pickup"),
  maxOrdersPerSlot: integer("max_orders_per_slot").notNull(),
  maxUnitsPerItemPerDay: jsonb("max_units_per_item_per_day").$type<Record<string, number>>(),
}, (t) => [uniqueIndex("pickup_capacity_store_kind_key").on(t.store, t.kind)]);

/* ---------- Orders ---------- */

export const orderStatuses = [
  "pending", "paid", "processing", "ready_paid", "ready_pending", "completed",
  "payment_failed", "no_show", "awaiting_payment", "cancelled",
] as const;
export type OrderStatus = (typeof orderStatuses)[number];
export type TaxCategory = "grocery" | "prepared" | "drink" | "merchandise";
export type CartLine = { productId: string; option?: string; qty: number; note?: string };
export type OrderItem = {
  productId: string;
  name: string;
  option?: string;
  unit: "each" | "lb";
  quantity: number; // pieces, or requested pounds
  estimatedPriceCents: number;
  weighedWeightLb?: number;
  finalPriceCents?: number;
  cutNotes?: string;
  taxCategory: TaxCategory;
};

export const orders = pgTable("orders", {
  id: id(),
  createdAt: createdAt(),
  orderNumber: text("order_number").notNull(),
  customerId: text("customer_id").references(() => customers.id, { onDelete: "set null" }),
  guestName: text("guest_name"),
  guestEmail: text("guest_email"),
  guestPhone: text("guest_phone"),
  phoneNormalized: text("phone_normalized"), // for claiming walk-in orders later
  store: text("store").notNull(),
  fulfillment: text("fulfillment").$type<"pickup" | "delivery">().notNull().default("pickup"),
  pickupDate: text("pickup_date"), // 2026-12-24, shop time
  pickupSlot: text("pickup_slot"), // "9:30am" or "11am to 1pm"
  curbside: boolean("curbside").notNull().default(false),
  deliveryAddress: text("delivery_address"),
  items: jsonb("items").$type<OrderItem[]>().notNull(),
  estimatedSubtotalCents: integer("estimated_subtotal_cents").notNull().default(0),
  estimatedTaxCents: integer("estimated_tax_cents").notNull().default(0),
  tipCents: integer("tip_cents").notNull().default(0),
  deliveryFeeCents: integer("delivery_fee_cents").notNull().default(0),
  promoCode: text("promo_code"),
  discountCents: integer("discount_cents").notNull().default(0),
  giftCardCode: text("gift_card_code"),
  giftCardAppliedCents: integer("gift_card_applied_cents").notNull().default(0),
  depositCents: integer("deposit_cents").notNull().default(0),
  depositPaymentId: text("deposit_payment_id"),
  depositStatus: text("deposit_status").$type<"none" | "pending" | "succeeded" | "failed" | "refunded">().notNull().default("none"),
  maxChargeCents: integer("max_charge_cents"),
  consentText: text("consent_text"), // word for word, as ticked
  consentAt: at("consent_at"),
  consentIp: text("consent_ip"),
  finalTotalCents: integer("final_total_cents"),
  finalTaxCents: integer("final_tax_cents"),
  balanceStatus: text("balance_status").$type<"succeeded" | "failed" | "refunded" | "counter" | "nothing_due" | "needs_counter">(),
  balancePaymentId: text("balance_payment_id"),
  refunds: jsonb("refunds").$type<{ amountCents: number; reason: string; staffId: string; staffName: string; at: string }[]>().notNull().default([]),
  status: text("status").$type<OrderStatus>().notNull().default("pending"),
  source: text("source").$type<"online" | "walk_in" | "phone" | "paper_ticket">().notNull().default("online"),
  notes: text("notes"),
  readyNotifiedAt: at("ready_notified_at"), // "order ready" goes out once, never twice
  readyAt: at("ready_at"),
  completedAt: at("completed_at"),
  cancelledAt: at("cancelled_at"),
}, (t) => [
  uniqueIndex("orders_number_key").on(t.orderNumber),
  uniqueIndex("orders_deposit_payment_key").on(t.depositPaymentId), // the lock that makes fulfillment run once
  index("orders_customer_idx").on(t.customerId),
  index("orders_pickup_idx").on(t.store, t.pickupDate, t.pickupSlot),
  index("orders_status_idx").on(t.status),
  index("orders_phone_idx").on(t.phoneNormalized),
]);

/** Large carts: the full item list, keyed by payment ID, because payment metadata is size-limited. */
export const pendingCheckouts = pgTable("pending_checkouts", {
  paymentId: text("payment_id").primaryKey(),
  createdAt: createdAt(),
  payload: jsonb("payload").notNull(),
});

/* ---------- Promotions, gift cards, requests ---------- */

export const promoCodes = pgTable("promo_codes", {
  code: text("code").primaryKey(), // uppercase
  createdAt: createdAt(),
  percentOff: integer("percent_off"),
  amountOffCents: integer("amount_off_cents"),
  minSubtotalCents: integer("min_subtotal_cents"),
  startsAt: at("starts_at"),
  endsAt: at("ends_at"),
  maxUses: integer("max_uses"),
  uses: integer("uses").notNull().default(0),
  active: boolean("active").notNull().default(true),
});

export const giftCards = pgTable("gift_cards", {
  code: text("code").primaryKey(),
  createdAt: createdAt(),
  initialCents: integer("initial_cents").notNull(),
  balanceCents: integer("balance_cents").notNull(),
  paid: boolean("paid").notNull().default(true), // paid gift cards never expire
  expiresAt: at("expires_at"), // only for promotional (unpaid) cards
  purchaserCustomerId: text("purchaser_customer_id").references(() => customers.id, { onDelete: "set null" }),
  ledger: jsonb("ledger").$type<{ deltaCents: number; orderId?: string; note: string; at: string }[]>().notNull().default([]),
}, (t) => [check("gift_cards_balance_nonnegative", sql`${t.balanceCents} >= 0`)]);

export const restockRequests = pgTable("restock_requests", {
  id: id(),
  createdAt: createdAt(),
  customerId: text("customer_id").references(() => customers.id, { onDelete: "cascade" }),
  email: text("email"),
  productId: text("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  status: text("status").$type<"pending" | "filled">().notNull().default("pending"),
  filledAt: at("filled_at"),
}, (t) => [index("restock_product_idx").on(t.productId, t.status)]);

export const newsletterSubscribers = pgTable("newsletter_subscribers", {
  email: text("email").primaryKey(),
  createdAt: createdAt(),
  source: text("source"),
  unsubscribedAt: at("unsubscribed_at"),
});

export const smsOptOuts = pgTable("sms_opt_outs", {
  phone: text("phone").primaryKey(), // 10 digits
  createdAt: createdAt(),
  keyword: text("keyword").notNull(),
});

export const verificationCodes = pgTable("verification_codes", {
  id: id(),
  createdAt: createdAt(),
  purpose: text("purpose").$type<"claim_orders" | "privacy" | "staff_signup">().notNull(),
  target: text("target").notNull(), // phone (10 digits) or lowercase email
  codeHash: text("code_hash").notNull(),
  attempts: integer("attempts").notNull().default(0),
  sends: integer("sends").notNull().default(1),
  expiresAt: at("expires_at").notNull(),
  usedAt: at("used_at"),
}, (t) => [index("verification_target_idx").on(t.purpose, t.target)]);

/* ---------- Safety and settings ---------- */

export const auditLog = pgTable("audit_log", {
  id: serial("id").primaryKey(),
  createdAt: createdAt(),
  staffId: text("staff_id"),
  staffName: text("staff_name").notNull(),
  role: text("role").notNull(),
  action: text("action").notNull(),
  target: text("target"),
  details: jsonb("details"),
}, (t) => [index("audit_created_idx").on(t.createdAt)]);

/** Key/value settings: SMS templates, holiday pre-orders and deposit, kitchen throttle, deposit tiers. */
export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: at("updated_at").notNull().defaultNow(),
});

export const processedWebhookEvents = pgTable("processed_webhook_events", {
  eventId: text("event_id").primaryKey(),
  provider: text("provider").notNull(),
  createdAt: createdAt(),
});

/** Rate limits and PIN lockouts live here, shared by every server, never in memory. */
export const rateLimits = pgTable("rate_limits", {
  bucket: text("bucket").notNull(), // such as "signup:203.0.113.7"
  windowStart: at("window_start").notNull(),
  count: integer("count").notNull().default(0),
  lockedUntil: at("locked_until"),
}, (t) => [primaryKey({ columns: [t.bucket] })]);

/** Every email and text, so the admin Emails tab and tests can see what went out. */
export const messageLog = pgTable("message_log", {
  id: serial("id").primaryKey(),
  createdAt: createdAt(),
  channel: text("channel").$type<"email" | "sms">().notNull(),
  to: text("to").notNull(),
  subject: text("subject"),
  body: text("body").notNull(),
  html: text("html"),
  provider: text("provider").notNull(), // "resend", "sendgrid", "twilio", or "dry-run"
  status: text("status").$type<"sent" | "dry_run" | "blocked" | "failed">().notNull(),
  detail: text("detail"),
  marketing: boolean("marketing").notNull().default(false),
}, (t) => [index("message_log_created_idx").on(t.createdAt)]);
