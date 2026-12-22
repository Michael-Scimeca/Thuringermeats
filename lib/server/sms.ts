import "server-only";
import { eq } from "drizzle-orm";
import { config, providers } from "./config";
import { db, schema } from "./db";
import { e164, normalizePhone } from "./phone";
import type { SendResult } from "./email";

const STOP = ["STOP", "STOPALL", "UNSUBSCRIBE", "CANCEL", "END", "QUIT"];
const START = ["START", "UNSTOP", "YES"];
const FOOTER = "Reply STOP to opt out";

/** Hour of the day (0–23) at the shop right now. */
const shopHour = (now: Date) =>
  +new Intl.DateTimeFormat("en-US", { timeZone: config.timeZone, hour: "numeric", hourCycle: "h23" }).format(now);

/**
 * Sends one text (build spec 6.1). Refuses opted-out numbers, keeps marketing texts to 8 AM–9 PM shop time,
 * and ends every text with "Reply STOP to opt out". Without Twilio keys it is a dry run: recorded in the
 * message log only.
 */
export async function sendSms(phone: string, body: string, opts: { marketing?: boolean; now?: Date } = {}): Promise<SendResult> {
  const d = await db();
  const ten = normalizePhone(phone);
  const text = body.trimEnd().endsWith(FOOTER) ? body.trimEnd() : `${body.trimEnd()}\n${FOOTER}`;
  const log = (r: SendResult) =>
    d.insert(schema.messageLog).values({
      channel: "sms", to: ten ?? phone, body: text, provider: r.provider, status: r.status, detail: r.detail, marketing: Boolean(opts.marketing),
    }).then(() => r);

  if (!ten) return log({ ok: false, provider: "none", status: "blocked", detail: "not a valid US phone number" });
  const [optedOut] = await d.select().from(schema.smsOptOuts).where(eq(schema.smsOptOuts.phone, ten)).limit(1);
  if (optedOut) return log({ ok: false, provider: "none", status: "blocked", detail: `opted out (${optedOut.keyword})` });
  if (opts.marketing) {
    const h = shopHour(opts.now ?? new Date());
    if (h < 8 || h >= 21) return log({ ok: false, provider: "none", status: "blocked", detail: "quiet hours (marketing texts 8 AM to 9 PM only)" });
  }

  if (!providers.twilio) {
    if (process.env.NODE_ENV !== "test") console.info(`[sms dry run] to ${ten}: ${text.split("\n")[0]}`);
    return log({ ok: true, provider: "dry-run", status: "dry_run" });
  }
  try {
    const sid = process.env.TWILIO_ACCOUNT_SID!;
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${sid}:${process.env.TWILIO_AUTH_TOKEN}`).toString("base64")}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({ To: e164(ten), From: process.env.TWILIO_FROM!, Body: text }),
    });
    return log(res.ok
      ? { ok: true, provider: "twilio", status: "sent" }
      : { ok: false, provider: "twilio", status: "failed", detail: `${res.status} ${(await res.text()).slice(0, 300)}` });
  } catch (err) {
    return log({ ok: false, provider: "twilio", status: "failed", detail: String(err).slice(0, 300) });
  }
}

/**
 * Handles a text someone sent us (spec 3.4): STOP and friends opt out, START and friends opt back in,
 * HELP gets the shop's details. Returns the reply to send back, if any.
 */
export async function handleInboundSms(from: string, body: string): Promise<string | null> {
  const ten = normalizePhone(from);
  if (!ten) return null;
  const word = body.trim().toUpperCase().split(/\s+/)[0] ?? "";
  const d = await db();
  if (STOP.includes(word)) {
    await d.insert(schema.smsOptOuts).values({ phone: ten, keyword: word }).onConflictDoUpdate({
      target: schema.smsOptOuts.phone, set: { keyword: word, createdAt: new Date() },
    });
    await d.update(schema.customers).set({ smsMarketingOptIn: false, smsMarketingOptInAt: new Date() }).where(eq(schema.customers.phoneNormalized, ten));
    return null; // carriers send their own STOP confirmation
  }
  if (START.includes(word)) {
    await d.delete(schema.smsOptOuts).where(eq(schema.smsOptOuts.phone, ten));
    return `You're opted back in to texts from ${config.shopName}. ${FOOTER}.`;
  }
  if (word === "HELP") return `${config.shopName}, ${config.shopAddress}. Call ${config.shopPhone}. ${FOOTER}.`;
  return null;
}
