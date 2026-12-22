/**
 * Admin access checks (admin dashboard spec, section 1), against a throwaway database.
 * Run with `npm run test:admin`.
 */
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const dir = mkdtempSync(path.join(tmpdir(), "thuringer-test-"));
process.env.PGLITE_DIR = dir;
delete process.env.DATABASE_URL;

const results: [string, boolean, string?][] = [];
async function check(name: string, fn: () => Promise<void> | void) {
  try { await fn(); results.push([name, true]); } catch (e) { results.push([name, false, String(e instanceof Error ? e.message : e)]); }
}

async function main() {
  const { db, schema } = await import("../lib/server/db");
  const core = await import("../lib/server/admin/core");
  const { eq, desc } = await import("drizzle-orm");
  const d = await db();
  const owner = { name: "Olga Owner", username: "olga", email: "olga@example.test", password: "Bratwurst456", pin: "4821" };
  const addStaff = (name: string, username: string, role: "manager" | "butcher" | "cashier", pin: string) =>
    d.insert(schema.staff).values({ name, username, role, pinHash: core.hashPin(pin) }).returning().then((r) => r[0]);
  const lastAudit = async () => (await d.select().from(schema.auditLog).orderBy(desc(schema.auditLog.id)).limit(1))[0];

  await check("first-time setup validates its input and stores only hashes", async () => {
    assert.equal((await core.createOwner({ ...owner, pin: "12" }, "1.1.1.1")).ok, false);
    assert.equal((await core.createOwner({ ...owner, password: "weak" }, "1.1.1.1")).ok, false);
    const r = await core.createOwner(owner, "1.1.1.1");
    assert.ok(r.ok);
    assert.equal(r.staff.role, "owner");
    assert.ok(r.staff.pinHash && r.staff.pinHash !== owner.pin && !r.staff.pinHash.includes(owner.pin));
    assert.ok(r.staff.passwordHash && !r.staff.passwordHash.includes(owner.password));
  });

  await check("setup is refused once any staff exists", async () => {
    const r = await core.createOwner({ ...owner, username: "intruder", email: "x@example.test", pin: "9999" }, "1.1.1.2");
    assert.ok(!r.ok && r.status === 409);
    assert.equal(await core.staffCount(), 1);
  });

  await check("device sign-in works by username + PIN and by email + password, with one generic error", async () => {
    assert.equal((await core.signInStaff("OLGA", "4821", "2.2.2.1")).ok, true);
    assert.equal((await core.signInStaff("olga@example.test", "Bratwurst456", "2.2.2.1")).ok, true);
    const wrongPin = await core.signInStaff("olga", "0000", "2.2.2.1");
    const noUser = await core.signInStaff("nobody", "4821", "2.2.2.1");
    const pinForEmail = await core.signInStaff("olga@example.test", "4821", "2.2.2.1");
    assert.ok(!wrongPin.ok && !noUser.ok && !pinForEmail.ok);
    assert.equal(wrongPin.error, noUser.error);
    assert.equal((await lastAudit()).action, "signin.failed");
  });

  await check("an account locks after 5 wrong sign-in tries", async () => {
    await addStaff("Carl Cashier", "carl", "cashier", "1357");
    for (let i = 0; i < 5; i++) await core.signInStaff("carl", "0000", `2.2.3.${i}`);
    const r = await core.signInStaff("carl", "1357", "2.2.3.9");
    assert.ok(!r.ok && r.status === 429);
  });

  await check("the counter PIN picks the right person, and inactive staff can't unlock", async () => {
    const ben = await addStaff("Ben Butcher", "ben", "butcher", "2468");
    const r = await core.unlockWithPin("2468", "3.3.3.1");
    assert.ok(r.ok && r.operator.name === "Ben Butcher" && r.operator.role === "butcher");
    assert.equal((await lastAudit()).action, "pin.unlock");
    await d.update(schema.staff).set({ active: false }).where(eq(schema.staff.id, ben.id));
    assert.equal((await core.unlockWithPin("2468", "3.3.3.1")).ok, false);
    await d.update(schema.staff).set({ active: true }).where(eq(schema.staff.id, ben.id));
    assert.equal(await core.pinInUse("2468"), true);
    assert.equal(await core.pinInUse("2468", ben.id), false);
    assert.equal(await core.pinInUse("7777"), false);
  });

  await check("8 wrong PINs lock the counter for 5 minutes, even for the right PIN", async () => {
    const out = [];
    for (let i = 0; i < 8; i++) out.push(await core.unlockWithPin("0000", "4.4.4.4"));
    assert.deepEqual(out.map((r) => (r.ok ? 200 : r.status)), [401, 401, 401, 401, 401, 401, 401, 429]);
    const last = out[7];
    assert.ok(!last.ok && last.lockedMinutes === 5);
    const right = await core.unlockWithPin("4821", "4.4.4.4");
    assert.ok(!right.ok && right.status === 429, "locked even with the right PIN");
    assert.equal((await core.unlockWithPin("4821", "4.4.4.5")).ok, true, "other networks are not locked");
  });

  await check("the lock lives in the database, so a restart doesn't clear it", async () => {
    const [row] = await d.select().from(schema.rateLimits).where(eq(schema.rateLimits.bucket, "pin:4.4.4.4"));
    assert.ok(row.lockedUntil && row.lockedUntil > new Date());
  });

  await check("locks get longer: 5, then 15, then 60 minutes; a correct PIN clears the count", async () => {
    const relock = async () => {
      await d.update(schema.rateLimits).set({ lockedUntil: new Date(Date.now() - 1000) }).where(eq(schema.rateLimits.bucket, "pin:4.4.4.4"));
      let r;
      for (let i = 0; i < 8; i++) r = await core.unlockWithPin("0000", "4.4.4.4");
      return r && !r.ok ? r.lockedMinutes : undefined;
    };
    assert.equal(await relock(), 15);
    assert.equal(await relock(), 60);
    assert.equal(await relock(), 60);
    await d.update(schema.rateLimits).set({ lockedUntil: new Date(Date.now() - 1000) }).where(eq(schema.rateLimits.bucket, "pin:4.4.4.4"));
    assert.equal((await core.unlockWithPin("4821", "4.4.4.4")).ok, true);
    for (let i = 0; i < 7; i++) await core.unlockWithPin("0000", "4.4.4.4");
    assert.equal((await core.unlockWithPin("4821", "4.4.4.4")).ok, true, "7 misses then the right PIN is fine");
  });

  await check("a cashier gets a 403 on refund, no-show, customer export and backup, with a clear message", async () => {
    const cashier = { id: "c", name: "Sam", role: "cashier" as const, photo: null };
    for (const p of ["refundsAndVoids", "markNoShow", "customerDirectory", "fullBackup", "manageStaff"] as const) {
      const r = core.can(cashier, p);
      assert.ok(!r.ok && r.status === 403, p);
    }
    const refund = core.can(cashier, "refundsAndVoids");
    assert.ok(!refund.ok);
    assert.equal(refund.error, "Manager or Owner PIN required for refunds & voids (current operator: Sam, cashier).");
    for (const p of ["workQueue", "charge", "counterLookup"] as const) assert.equal(core.can(cashier, p).ok, true, p);
  });

  await check("managers can refund but only the owner can download all data; no PIN means 401", async () => {
    const manager = { id: "m", name: "Mia", role: "manager" as const, photo: null };
    const ownerOp = { id: "o", name: "Olga", role: "owner" as const, photo: null };
    assert.equal(core.can(manager, "refundsAndVoids").ok, true);
    assert.equal(core.can(manager, "fullBackup").ok, false);
    assert.equal(core.can(ownerOp, "fullBackup").ok, true);
    const none = core.can(null, "workQueue");
    assert.ok(!none.ok && none.status === 401);
  });

  await check("cookie values are signed, expire, and can't be forged or reused across cookie types", async () => {
    const t = core.seal({ s: "staff-1" }, 60);
    assert.equal(core.unseal<{ s: string }>(t)?.s, "staff-1");
    const [, sig] = t.split(".");
    const forged = Buffer.from(JSON.stringify({ s: "someone-else", exp: Date.now() + 1e9 })).toString("base64url");
    assert.equal(core.unseal(`${forged}.${sig}`), null);
    assert.equal(core.unseal(core.seal({ s: "x" }, -1)), null);
    const { sessionToken } = await import("../lib/server/auth/session");
    assert.equal(core.unseal(sessionToken("customer-1", 0)), null, "a customer session is not an admin session");
  });

  await check("audit entries record who, their role, the action and the target, and never throw", async () => {
    await core.audit({ id: "x1", name: "Mia", role: "manager" }, "refund", "order TM-1001", { cents: 1250 });
    const row = await lastAudit();
    assert.deepEqual([row.staffName, row.role, row.action, row.target], ["Mia", "manager", "refund", "order TM-1001"]);
    assert.deepEqual(row.details, { cents: 1250 });
    assert.ok(row.createdAt instanceof Date);
    await core.audit(null, "x".repeat(10), null, { circular: undefined });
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
