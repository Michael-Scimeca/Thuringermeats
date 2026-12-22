/**
 * Phase 1 checks: the database, every table, and the email and text senders, against a throwaway
 * database in a temp folder. Run with `npm run test:phase1`. Nothing is sent: no provider keys are used.
 */
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const dir = mkdtempSync(path.join(tmpdir(), "thuringer-test-"));
process.env.PGLITE_DIR = dir;
for (const k of ["DATABASE_URL", "RESEND_API_KEY", "SENDGRID_API_KEY", "TWILIO_ACCOUNT_SID"]) delete process.env[k];

const results: [string, boolean, string?][] = [];
async function check(name: string, fn: () => Promise<void> | void) {
  try { await fn(); results.push([name, true]); } catch (e) { results.push([name, false, String(e instanceof Error ? e.message : e)]); }
}

async function main() {
  const { db, schema } = await import("../lib/server/db");
  const { sendEmail, layout, unsubscribeUrl } = await import("../lib/server/email");
  const { sendSms, handleInboundSms } = await import("../lib/server/sms");
  const { checkUnsubscribeToken, hashToken, newToken } = await import("../lib/server/crypto");
  const { hit } = await import("../lib/server/rate-limit");
  const { getSetting, setSetting, fillTemplate, defaults } = await import("../lib/server/settings");
  const { normalizePhone } = await import("../lib/server/phone");
  const { desc, eq } = await import("drizzle-orm");
  const d = await db();
  const lastMessage = async () => (await d.select().from(schema.messageLog).orderBy(desc(schema.messageLog.id)).limit(1))[0];

  await check("database opens and every table exists", async () => {
    const tables = ["customers", "staff", "products", "pickup_capacity", "orders", "pending_checkouts", "promo_codes", "gift_cards",
      "restock_requests", "newsletter_subscribers", "sms_opt_outs", "verification_codes", "audit_log", "settings",
      "processed_webhook_events", "rate_limits", "message_log"];
    for (const t of tables) await d.execute(`select 1 from ${t} limit 1`);
  });

  await check("emails must be lowercase and unique", async () => {
    await d.insert(schema.customers).values({ email: "pat@example.test", passwordHash: "x" });
    await assert.rejects(d.insert(schema.customers).values({ email: "Pat@Example.test" }));
    await assert.rejects(d.insert(schema.customers).values({ email: "pat@example.test" }));
  });

  await check("new customers are not admins and not verified", async () => {
    const [c] = await d.select().from(schema.customers).where(eq(schema.customers.email, "pat@example.test"));
    assert.equal(c.isAdmin, false);
    assert.equal(c.emailVerified, false);
  });

  await check("tokens are stored only as hashes", () => {
    const t = newToken();
    assert.notEqual(hashToken(t), t);
    assert.equal(hashToken(t).length, 64);
  });

  await check("staff roles are limited to owner, manager, butcher, cashier", async () => {
    await d.insert(schema.staff).values({ name: "Sam", username: "sam", role: "butcher" });
    // @ts-expect-error: a role that doesn't exist
    await assert.rejects(d.insert(schema.staff).values({ name: "X", username: "x", role: "boss" }));
  });

  await check("one order per deposit payment (the fulfillment lock)", async () => {
    const order = { orderNumber: "T-1001", store: "arlington", items: [], depositPaymentId: "pi_test_1" };
    await d.insert(schema.orders).values(order);
    await assert.rejects(d.insert(schema.orders).values({ ...order, orderNumber: "T-1002" }));
  });

  await check("gift card balance can't go below zero", async () => {
    await assert.rejects(d.insert(schema.giftCards).values({ code: "GC1", initialCents: 1000, balanceCents: -1 }));
  });

  await check("email dry run is logged with HTML and plain text, footer and escaping", async () => {
    const { html, text } = layout({ title: "Hello <b>Pat</b>", blocks: [{ p: "Line one" }, { rows: [["Total", "$10.00"]] }, { button: { label: "Open", url: "https://example.test/a?b=1&c=2" } }] });
    const r = await sendEmail({ to: "Pat@Example.test", subject: "Test", html, text });
    assert.equal(r.status, "dry_run");
    const m = await lastMessage();
    assert.equal(m.channel, "email");
    assert.equal(m.to, "pat@example.test");
    assert.ok(m.html?.includes("Hello &lt;b&gt;Pat&lt;/b&gt;"), "name is escaped");
    assert.ok(m.html?.includes("624 Arthur Ave") && m.body.includes("(847) 253-4111"), "footer has address and phone");
    assert.ok(m.body.includes("Open: https://example.test/a?b=1&c=2"), "plain text has the link");
    assert.equal(m.marketing, false);
  });

  await check("marketing email carries a signed unsubscribe link that can't be forged", async () => {
    const url = new URL(unsubscribeUrl("pat@example.test"));
    const token = url.searchParams.get("token")!;
    assert.ok(checkUnsubscribeToken("pat@example.test", token));
    assert.ok(checkUnsubscribeToken("PAT@example.test", token), "case doesn't matter");
    assert.ok(!checkUnsubscribeToken("someone@example.test", token), "another address fails");
    assert.ok(!checkUnsubscribeToken("pat@example.test", token.slice(0, -1) + "x"), "a changed token fails");
    const { html, text } = layout({ title: "Specials", blocks: [{ p: "Hi" }], unsubscribeUrl: url.toString() });
    await sendEmail({ to: "pat@example.test", subject: "Specials", html, text, unsubscribeUrl: url.toString() });
    assert.equal((await lastMessage()).marketing, true);
  });

  await check("every text ends with Reply STOP to opt out", async () => {
    const r = await sendSms("(847) 555-0100", "Your order is ready");
    assert.equal(r.status, "dry_run");
    const m = await lastMessage();
    assert.equal(m.to, "8475550100");
    assert.ok(m.body.endsWith("Reply STOP to opt out"));
  });

  await check("after STOP no text goes out until START", async () => {
    assert.equal(await handleInboundSms("+18475550100", "stop"), null);
    assert.equal((await sendSms("847-555-0100", "Hello")).status, "blocked");
    assert.match((await handleInboundSms("+18475550100", "START")) ?? "", /opted back in/);
    assert.equal((await sendSms("847-555-0100", "Hello")).status, "dry_run");
  });

  await check("HELP replies with the shop's details", async () => {
    assert.match((await handleInboundSms("8475550100", "help")) ?? "", /Thuringer Meats.*847\) 253-4111/);
  });

  await check("marketing texts only 8 AM to 9 PM shop time", async () => {
    const night = new Date("2026-12-21T04:30:00Z"); // 10:30 PM in Chicago
    const day = new Date("2026-12-21T16:00:00Z"); // 10 AM in Chicago
    assert.equal((await sendSms("8475550100", "Sale", { marketing: true, now: night })).status, "blocked");
    assert.equal((await sendSms("8475550100", "Sale", { marketing: true, now: day })).status, "dry_run");
    assert.equal((await sendSms("8475550100", "Order ready", { now: night })).status, "dry_run", "order texts aren't held");
  });

  await check("invalid phone numbers are refused", async () => {
    assert.equal((await sendSms("123", "Hi")).status, "blocked");
    assert.equal(normalizePhone("+1 (847) 253-4111"), "8472534111");
    assert.equal(normalizePhone("555-0100"), null);
  });

  await check("rate limit is shared through the database (5 per minute)", async () => {
    const tries = [];
    for (let i = 0; i < 6; i++) tries.push((await hit("signup:203.0.113.7", 5, 60)).allowed);
    assert.deepEqual(tries, [true, true, true, true, true, false]);
    assert.equal((await hit("signup:198.51.100.2", 5, 60)).allowed, true, "another address has its own count");
  });

  await check("settings fall back to defaults and save", async () => {
    assert.deepEqual(await getSetting("weightBuffer"), defaults.weightBuffer);
    await setSetting("depositTiers", defaults.depositTiers);
    assert.equal((await getSetting("depositTiers")).at(-1)!.underCents, Infinity);
    assert.equal(fillTemplate(defaults.smsTemplates.orderReady, { name: "Pat", orderNumber: "1001", storeName: "Thuringer Meats", total: "$42.10" }),
      "Hi Pat, order #1001 is weighed and ready at Thuringer Meats. Total $42.10.");
  });

  for (const [name, ok, err] of results) console.log(`${ok ? "✓" : "✗"} ${name}${err ? `\n    ${err}` : ""}`);
  const failed = results.filter((r) => !r[1]).length;
  console.log(`\n${results.length - failed} passed, ${failed} failed`);
  rmSync(dir, { recursive: true, force: true });
  process.exit(failed ? 1 : 0);
}

main().catch((e) => { console.error(e); rmSync(dir, { recursive: true, force: true }); process.exit(1); });
