import "server-only";
import { eq } from "drizzle-orm";
import { db, schema } from "./db";

/** Settings the owner can change later in the admin console, with their starting values (build spec 4.5 and 5.5). */
export const defaults = {
  depositTiers: [
    { underCents: 5_000, depositCents: 1_000 },
    { underCents: 10_000, depositCents: 2_000 },
    { underCents: 20_000, depositCents: 4_000 },
    { underCents: 40_000, depositCents: 7_500 },
    { underCents: Infinity, depositCents: 10_000 },
  ],
  weightBuffer: { percent: 5, capCents: 1_500 },
  holidayPreorders: { on: false, depositCents: 5_000 },
  kitchenThrottle: { paused: false, maxOrdersPerSlot: null as number | null },
  smsTemplates: {
    orderConfirmed: "Hi {name}, we got your order #{orderNumber}. Pickup {pickupTime} at {storeName}, {storeAddress}. {paymentNote}",
    orderReady: "Hi {name}, order #{orderNumber} is weighed and ready at {storeName}. Total {total}. {paymentNote}",
  },
};

export type Settings = typeof defaults;

/** A setting's saved value, or its starting value if the owner hasn't changed it. */
export async function getSetting<K extends keyof Settings>(key: K): Promise<Settings[K]> {
  const [row] = await (await db()).select().from(schema.settings).where(eq(schema.settings.key, key)).limit(1);
  if (!row) return defaults[key];
  // JSON can't store Infinity, so the open-ended deposit tier is saved as null.
  return JSON.parse(JSON.stringify(row.value), (_, v) => (v === null && _ === "underCents" ? Infinity : v));
}

export async function setSetting<K extends keyof Settings>(key: K, value: Settings[K]) {
  await (await db()).insert(schema.settings).values({ key, value, updatedAt: new Date() })
    .onConflictDoUpdate({ target: schema.settings.key, set: { value, updatedAt: new Date() } });
}

/** Fills {name}-style placeholders in an SMS template. Unknown placeholders are left out. */
export const fillTemplate = (template: string, values: Record<string, string>) =>
  template.replace(/\{(\w+)\}/g, (_, k: string) => values[k] ?? "").replace(/\s{2,}/g, " ").trim();
