/**
 * Phase 2 checks: customer accounts (spec section 2), against a throwaway database in a temp folder.
 * Run with `npm run test:phase2`. Nothing is sent: no provider keys are used.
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
  const acct = await import("../lib/server/auth/accounts");
  const { hashPassword, verifyPassword } = await import("../lib/server/auth/password");
  const { sessionToken, readSessionToken } = await import("../lib/server/auth/session");
  const { hashToken } = await import("../lib/server/crypto");
  const { desc, eq } = await import("drizzle-orm");
  const d = await db();

  const messages = async (to: string) => d.select().from(schema.messageLog).where(eq(schema.messageLog.to, to)).orderBy(desc(schema.messageLog.id));
  const linkToken = (body: string, pathPart: string) => new RegExp(pathPart.replace(/[/?-]/g, "\\$&") + "\\?token=([A-Za-z0-9_-]+)").exec(body)?.[1] ?? "";
  const customer = async (email: string) => (await d.select().from(schema.customers).where(eq(schema.customers.email, email)))[0];
  const good = { email: "Pat.Smith@Example.test", password: "Sausage123", phone: "(847) 555-0101", name: "Pat Smith" };

  await check("passwords are hashed with a salt and verify correctly", async () => {
    const h1 = await hashPassword("Sausage123"), h2 = await hashPassword("Sausage123");
    assert.notEqual(h1, h2);
    assert.ok(!h1.includes("Sausage123"));
    assert.equal(await verifyPassword("Sausage123", h1), true);
    assert.equal(await verifyPassword("sausage123", h1), false);
    assert.equal(await verifyPassword("anything", null), false);
  });

  await check("sign up rejects weak passwords, bad emails and bad phones", async () => {
    for (const pw of ["short1A", "alllowercase1", "ALLUPPERCASE1", "NoNumbersHere"]) {
      const r = await acct.signUp({ ...good, password: pw }, "10.0.0.1");
      assert.equal(r.ok, false, pw);
    }
    assert.equal((await acct.signUp({ ...good, email: "not-an-email" }, "10.0.0.2")).ok, false);
    assert.equal((await acct.signUp({ ...good, phone: "555-0101" }, "10.0.0.2")).ok, false);
    assert.equal(await customer("pat.smith@example.test"), undefined);
  });

  let verifyToken = "";
  await check("sign up creates an unverified customer, stores only hashes, and sends the verify email", async () => {
    const r = await acct.signUp({ ...good, username: "PatS", isAdmin: true, emailVerified: true } as never, "10.0.0.3");
    assert.ok(r.ok);
    const c = await customer("pat.smith@example.test");
    assert.equal(c.emailVerified, false);
    assert.equal(c.isAdmin, false, "sign up must never create an admin");
    assert.equal(c.username, "pats");
    assert.equal(c.phoneNormalized, "8475550101");
    assert.equal(c.phoneVerifiedAt, null, "a typed phone number is not a verified one");
    assert.ok(c.avatar?.startsWith("default:"));
    assert.ok(c.passwordHash && !c.passwordHash.includes(good.password));
    const [mail] = await messages("pat.smith@example.test");
    assert.match(mail.subject ?? "", /Confirm your email/);
    verifyToken = linkToken(mail.body, "/api/auth/verify");
    assert.ok(verifyToken.length > 30);
    assert.equal(c.verifyTokenHash, hashToken(verifyToken));
    assert.notEqual(c.verifyTokenHash, verifyToken);
    const hours = (c.verifyTokenExpiry!.getTime() - Date.now()) / 3_600_000;
    assert.ok(hours > 23.9 && hours <= 24);
  });

  await check("duplicate email and taken username are refused with a clear message", async () => {
    const dup = await acct.signUp({ ...good, email: "PAT.SMITH@example.test" }, "10.0.0.4");
    assert.ok(!dup.ok && dup.status === 409 && /already an account/.test(dup.error));
    const user = await acct.signUp({ ...good, email: "other@example.test", username: "pats" }, "10.0.0.4");
    assert.ok(!user.ok && /username is taken/.test(user.error));
  });

  await check("sign-ups are limited to 5 a minute per IP", async () => {
    const out = [];
    for (let i = 0; i < 6; i++) out.push(await acct.signUp({ ...good, email: `limit${i}@example.test` }, "10.9.9.9"));
    assert.deepEqual(out.map((r) => r.ok), [true, true, true, true, true, false]);
    const last = out[5];
    assert.ok(!last.ok && last.status === 429);
  });

  await check("sign in gives one generic error, and works before the email is confirmed", async () => {
    const wrongPw = await acct.signIn("pat.smith@example.test", "Wrong12345", "10.0.1.1");
    const noUser = await acct.signIn("nobody@example.test", "Wrong12345", "10.0.1.1");
    assert.ok(!wrongPw.ok && !noUser.ok);
    assert.equal(wrongPw.error, noUser.error);
    assert.equal(wrongPw.error, "Email or password is incorrect.");
    const ok = await acct.signIn("  PAT.smith@Example.test ", good.password, "10.0.1.1");
    assert.ok(ok.ok && ok.customer.emailVerified === false);
  });

  await check("repeated wrong passwords are slowed down", async () => {
    let blocked = false;
    for (let i = 0; i < 12; i++) {
      const r = await acct.signIn("limit0@example.test", "Wrong12345", "10.0.1.2");
      if (!r.ok && r.status === 429) blocked = true;
    }
    assert.ok(blocked);
  });

  await check("invalid verify link is refused", async () => {
    assert.equal((await acct.verifyEmail("nope")).outcome, "invalid");
    assert.equal((await acct.verifyEmail("")).outcome, "invalid");
  });

  await check("expired verify link says expired, and resend sends a fresh link that works", async () => {
    await d.update(schema.customers).set({ verifyTokenExpiry: new Date(Date.now() - 1000) }).where(eq(schema.customers.email, "pat.smith@example.test"));
    assert.equal((await acct.verifyEmail(verifyToken)).outcome, "expired");
    assert.equal((await customer("pat.smith@example.test")).emailVerified, false);
    const r = await acct.resendVerifyByToken(verifyToken, "10.0.2.1");
    assert.ok(r.ok);
    const [mail] = await messages("pat.smith@example.test");
    const fresh = linkToken(mail.body, "/api/auth/verify");
    assert.ok(fresh && fresh !== verifyToken);
    assert.equal((await acct.verifyEmail(verifyToken)).outcome, "invalid", "the old link stops working");
    verifyToken = fresh;
  });

  await check("verify link confirms the email, then sends the welcome email and text", async () => {
    const r = await acct.verifyEmail(verifyToken);
    assert.equal(r.outcome, "ok");
    const c = await customer("pat.smith@example.test");
    assert.equal(c.emailVerified, true);
    assert.equal(c.verifyTokenExpiry, null);
    const [mail] = await messages("pat.smith@example.test");
    assert.match(mail.subject ?? "", /Welcome/);
    const [text] = await messages("8475550101");
    assert.match(text.body, /Welcome to Thuringer Meats/);
    assert.match(text.body, /Reply STOP to opt out/);
    assert.equal((await acct.verifyEmail(verifyToken)).outcome, "already");
    assert.equal((await messages("pat.smith@example.test")).filter((m) => /Welcome/.test(m.subject ?? "")).length, 1, "welcome is sent once");
  });

  await check("forgot password answers the same for real and unknown emails", async () => {
    const real = await acct.forgotPassword("pat.smith@example.test", "10.0.3.1");
    const fake = await acct.forgotPassword("ghost@example.test", "10.0.3.1");
    assert.deepEqual(real, fake);
    assert.equal((await messages("ghost@example.test")).length, 0);
    const [mail] = await messages("pat.smith@example.test");
    assert.match(mail.subject ?? "", /Reset your password/);
  });

  await check("admin accounts can't be reset by email", async () => {
    await d.insert(schema.customers).values({ email: "boss@example.test", passwordHash: await hashPassword("Original123"), isAdmin: true, emailVerified: true });
    await acct.forgotPassword("boss@example.test", "10.0.3.2");
    assert.equal((await messages("boss@example.test")).length, 0);
    assert.equal((await customer("boss@example.test")).resetTokenHash, null);
  });

  await check("reset needs a valid, unexpired token and never an email alone", async () => {
    const before = (await customer("pat.smith@example.test")).passwordHash;
    for (const bad of [undefined, "", "abc", "pat.smith@example.test"]) {
      const r = await acct.resetPassword(bad, "Bratwurst456", "10.0.4.1");
      assert.equal(r.ok, false, String(bad));
    }
    const [mail] = await messages("pat.smith@example.test");
    const token = linkToken(mail.body, "/reset-password");
    const c = await customer("pat.smith@example.test");
    assert.equal(c.resetTokenHash, hashToken(token));
    const mins = (c.resetTokenExpiry!.getTime() - Date.now()) / 60_000;
    assert.ok(mins > 59 && mins <= 60);

    await d.update(schema.customers).set({ resetTokenExpiry: new Date(Date.now() - 1000) }).where(eq(schema.customers.id, c.id));
    assert.equal((await acct.resetPassword(token, "Bratwurst456", "10.0.4.2")).ok, false, "expired token");
    assert.equal((await customer("pat.smith@example.test")).passwordHash, before);
    await d.update(schema.customers).set({ resetTokenExpiry: new Date(Date.now() + 60_000) }).where(eq(schema.customers.id, c.id));

    assert.equal((await acct.resetPassword(token, "weak", "10.0.4.2")).ok, false, "same password rules");
    const ok = await acct.resetPassword(token, "Bratwurst456", "10.0.4.2");
    assert.ok(ok.ok);
    assert.equal((await acct.resetPassword(token, "Knackwurst789", "10.0.4.2")).ok, false, "single use");
    assert.equal((await acct.signIn("pat.smith@example.test", good.password, "10.0.4.3")).ok, false);
    assert.equal((await acct.signIn("pat.smith@example.test", "Bratwurst456", "10.0.4.3")).ok, true);
    const [changed] = await messages("pat.smith@example.test");
    assert.match(changed.subject ?? "", /password was changed/);
  });

  await check("resetting the password signs out other sessions", async () => {
    const c = await customer("pat.smith@example.test");
    assert.equal(c.sessionVersion, 1);
    const old = readSessionToken(sessionToken(c.id, 0));
    assert.ok(old && old.v !== c.sessionVersion, "a session from before the reset no longer matches");
  });

  await check("session values are signed, expire after 30 days, and can't be forged", async () => {
    const t = sessionToken("abc", 0);
    const p = readSessionToken(t);
    assert.ok(p && p.c === "abc");
    const days = (p.exp - Date.now()) / 86_400_000;
    assert.ok(days > 29.9 && days <= 30);
    const [body, sig] = t.split(".");
    const forged = Buffer.from(JSON.stringify({ c: "someone-else", v: 0, exp: Date.now() + 1e9 })).toString("base64url");
    assert.equal(readSessionToken(`${forged}.${sig}`), null);
    assert.equal(readSessionToken(`${body}.AAAA`), null);
    assert.equal(readSessionToken(sessionToken("abc", 0, -1)), null, "expired");
    assert.equal(readSessionToken(undefined), null);
  });

  await check("what the browser receives has no hashes or tokens", async () => {
    const pub = acct.publicAccount(await customer("pat.smith@example.test"));
    const text = JSON.stringify(pub);
    assert.ok(!/hash|token|scrypt|stripe/i.test(text), text);
    assert.equal(pub.role, "customer");
  });
}

main()
  .catch((e) => results.push(["test run", false, String(e?.stack ?? e)]))
  .finally(() => {
    for (const [name, ok, why] of results) console.log(`${ok ? "PASS" : "FAIL"}  ${name}${why ? `\n        ${why}` : ""}`);
    const failed = results.filter((r) => !r[1]).length;
    console.log(`\n${results.length - failed} passed, ${failed} failed`);
    rmSync(dir, { recursive: true, force: true });
    process.exit(failed ? 1 : 0);
  });
