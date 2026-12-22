import "server-only";
import { shop } from "@/lib/site";

/**
 * The settings the app needs (build spec 0.4). Shop facts come from lib/site.ts; anything secret or
 * account-specific comes from environment variables (.env.local locally, the host's settings in production).
 */
export const config = {
  shopName: shop.name,
  shopPhone: shop.phone,
  shopAddress: `${shop.street}, ${shop.city}`,
  timeZone: "America/Chicago",
  siteUrl: process.env.SITE_URL ?? "http://localhost:3001",
  fromEmail: process.env.FROM_EMAIL ?? `${shop.name} <orders@mail.thuringermeats.com>`,
  authFromEmail: process.env.AUTH_FROM_EMAIL ?? `${shop.name} <noreply@mail.thuringermeats.com>`,
  marketingFromEmail: process.env.MARKETING_FROM_EMAIL ?? `${shop.name} <dispatch@news.thuringermeats.com>`,
  replyToEmail: process.env.REPLY_TO_EMAIL ?? "orders@thuringermeats.com",
  ownerEmail: process.env.OWNER_EMAIL ?? "owner@thuringermeats.com",
  ownerAlertPhone: process.env.OWNER_ALERT_PHONE ?? "",
  stores: [
    { id: "arlington", name: shop.name, address: `${shop.street}, ${shop.city}`, phone: shop.phone },
  ],
};

/** Which outside services have keys. Anything missing runs in safe test mode. */
export const providers = {
  stripe: Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_SECRET_KEY.startsWith("sk_")),
  resend: Boolean(process.env.RESEND_API_KEY),
  sendgrid: Boolean(process.env.SENDGRID_API_KEY),
  twilio: Boolean(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_FROM),
  database: Boolean(process.env.DATABASE_URL),
};

/** A secret from the environment. In development a fixed stand-in is used so the site runs without setup. */
export function secret(name: "AUTH_SECRET" | "UNSUBSCRIBE_SECRET" | "PIN_SALT" | "CRON_SECRET") {
  const value = process.env[name];
  if (value) return value;
  if (process.env.NODE_ENV === "production") throw new Error(`${name} is not set`);
  return `dev-only-${name.toLowerCase()}`;
}
