import "server-only";
import { createHmac } from "node:crypto";
import { and, eq, sql } from "drizzle-orm";
import { passwordProblems, hashPassword, verifyPassword } from "../auth/password";
import { secret } from "../config";
import { safeEqual } from "../crypto";
import { db, schema } from "../db";
import type { StaffRole } from "../db/schema";
import { hit, isLocked, lock, reset } from "../rate-limit";

export type Staff = typeof schema.staff.$inferSelect;
export type Operator = { id: string; name: string; role: StaffRole; photo: string | null };

type Fail = { ok: false; status: number; error: string };
const fail = (status: number, error: string): Fail => ({ ok: false, status, error });

/* ---------- PINs (admin spec 1.3) ---------- */

export const PIN = /^\d{4,6}$/;

/** PINs are stored only as a keyed HMAC-SHA256, so the same PIN always gives the same hash and can be looked up. */
export const hashPin = (pin: string) => createHmac("sha256", secret("PIN_SALT")).update(pin).digest("hex");

/* ---------- Signed values for the two admin cookies ---------- */

const sign = (body: string) => createHmac("sha256", secret("AUTH_SECRET")).update(`admin:${body}`).digest("base64url");

export function seal(payload: object, seconds: number) {
  const body = Buffer.from(JSON.stringify({ ...payload, exp: Date.now() + seconds * 1000 })).toString("base64url");
  return `${body}.${sign(body)}`;
}

export function unseal<T>(token: string | undefined): (T & { exp: number }) | null {
  if (!token) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig || !safeEqual(sign(body), sig)) return null;
  try {
    const p = JSON.parse(Buffer.from(body, "base64url").toString()) as T & { exp: number };
    return p.exp > Date.now() ? p : null;
  } catch {
    return null;
  }
}

/* ---------- Audit log (admin spec 1.7) ---------- */

/** One record per sensitive action. Never throws: a failed log must not stop the counter. */
export async function audit(who: Pick<Operator, "id" | "name" | "role"> | null, action: string, target?: string | null, details?: Record<string, unknown>) {
  try {
    await (await db()).insert(schema.auditLog).values({
      staffId: who?.id ?? null, staffName: who?.name ?? "unknown", role: who?.role ?? "none", action, target: target ?? null, details: details ?? null,
    });
  } catch (err) {
    console.error("audit log write failed", action, err);
  }
}

/* ---------- Roles (admin spec 1.5) ---------- */

export const permissions = {
  workQueue: ["owner", "manager", "butcher", "cashier", "employee"],
  charge: ["owner", "manager", "butcher", "cashier", "employee"],
  counterLookup: ["owner", "manager", "butcher", "cashier", "employee"],
  customerDirectory: ["owner", "manager"],
  refundsAndVoids: ["owner", "manager"],
  markNoShow: ["owner", "manager"],
  disputeEvidence: ["owner", "manager"],
  manageStaff: ["owner", "manager"],
  auditLog: ["owner", "manager"],
  fullBackup: ["owner"],
} as const satisfies Record<string, readonly StaffRole[]>;
export type Permission = keyof typeof permissions;

const labels: Record<Permission, string> = {
  workQueue: "the order queue", charge: "charging", counterLookup: "customer lookup", customerDirectory: "the customer directory",
  refundsAndVoids: "refunds & voids", markNoShow: "marking a no-show", disputeEvidence: "dispute evidence", manageStaff: "staff changes",
  auditLog: "the audit log", fullBackup: "downloading all data",
};
const roleList = (roles: readonly StaffRole[]) => roles.map((r) => r[0].toUpperCase() + r.slice(1)).reverse().join(" or ");

/** Checks the clocked-in person's role. The message names who is at the counter, as the spec asks. */
export function can(operator: Operator | null, permission: Permission): { ok: true } | Fail {
  if (!operator) return fail(401, "Enter your counter PIN first.");
  const allowed: readonly StaffRole[] = permissions[permission];
  if (allowed.includes(operator.role)) return { ok: true };
  return fail(403, `${roleList(allowed)} PIN required for ${labels[permission]} (current operator: ${operator.name}, ${operator.role}).`);
}

/* ---------- First-time setup: the owner ---------- */

export async function staffCount() {
  const [row] = await (await db()).select({ n: sql<number>`count(*)::int` }).from(schema.staff);
  return row.n;
}

/**
 * Creates the owner, and only while there is no staff at all. In production it also needs ADMIN_SETUP_TOKEN,
 * so a stranger can't claim a fresh site. No password or PIN is ever built into the code.
 */
export async function createOwner(input: { name?: unknown; username?: unknown; email?: unknown; password?: unknown; pin?: unknown; setupToken?: unknown }, ip: string): Promise<{ ok: true; staff: Staff } | Fail> {
  if (!(await hit(`admin-setup:${ip}`, 5, 600)).allowed) return fail(429, "Too many tries. Please wait 10 minutes.");
  if ((await staffCount()) > 0) return fail(409, "Setup is already done. Sign in instead.");
  if (process.env.NODE_ENV === "production") {
    const expected = process.env.ADMIN_SETUP_TOKEN;
    if (!expected || !safeEqual(expected, String(input.setupToken ?? ""))) return fail(403, "The setup code is missing or wrong.");
  }
  const name = String(input.name ?? "").trim().slice(0, 80);
  const username = String(input.username ?? "").trim().toLowerCase();
  const email = String(input.email ?? "").trim().toLowerCase();
  const password = String(input.password ?? "");
  const pin = String(input.pin ?? "");
  if (!name) return fail(400, "Enter your name.");
  if (!/^[a-z0-9_-]{2,30}$/.test(username)) return fail(400, "Usernames use a–z, 0–9, _ and -, 2 to 30 characters.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return fail(400, "Enter a valid email address.");
  const problems = passwordProblems(password);
  if (problems.length) return fail(400, "Your password needs: " + problems.join(", ").toLowerCase() + ".");
  if (!PIN.test(pin)) return fail(400, "The PIN must be 4 to 6 digits.");
  const [row] = await (await db()).insert(schema.staff).values({ name, username, email, role: "owner", pinHash: hashPin(pin), passwordHash: await hashPassword(password) }).returning();
  await audit({ id: row.id, name: row.name, role: "owner" }, "staff.owner_created", row.username);
  return { ok: true, staff: row };
}

/* ---------- Sign in on a device (admin spec 1.2) ---------- */

const WRONG = "Those details don't match a staff account.";

/** "Staff username or admin email" plus "PIN or password". One generic error for every kind of miss. */
export async function signInStaff(identifierIn: unknown, secretIn: unknown, ip: string): Promise<{ ok: true; staff: Staff } | Fail> {
  const identifier = String(identifierIn ?? "").trim().toLowerCase();
  const given = String(secretIn ?? "");
  if (!(await hit(`admin-login:${ip}`, 10, 60)).allowed) return fail(429, "Too many tries. Please wait a minute.");
  if (await isLocked(`admin-login-id:${identifier}`)) return fail(429, "This account is locked for 15 minutes after too many wrong tries.");

  const d = await db();
  const byEmail = identifier.includes("@");
  const [s] = await d.select().from(schema.staff)
    .where(and(eq(byEmail ? schema.staff.email : schema.staff.username, identifier), eq(schema.staff.active, true))).limit(1);

  let ok = false;
  if (byEmail) ok = await verifyPassword(given, s?.passwordHash); // email sign-in needs the password
  else if (s?.pinHash && PIN.test(given)) ok = safeEqual(s.pinHash, hashPin(given));
  else if (s?.passwordHash && given.length >= 8) ok = await verifyPassword(given, s.passwordHash);

  if (!s || !ok) {
    const tries = await hit(`admin-login-fails:${identifier}`, 4, 900) // the 5th wrong try locks;
    if (!tries.allowed) { await lock(`admin-login-id:${identifier}`, 900); await reset(`admin-login-fails:${identifier}`); }
    await audit(null, "signin.failed", identifier, { ip });
    return fail(401, WRONG);
  }
  await reset(`admin-login-fails:${identifier}`);
  await audit({ id: s.id, name: s.name, role: s.role }, "signin", s.username, { ip });
  return { ok: true, staff: s };
}

/* ---------- Counter PIN (admin spec 1.3) ---------- */

const LOCK_STEPS = [5 * 60, 15 * 60, 60 * 60];

/** Guessing protection, kept in the database so it survives restarts. If the database can't be reached, let them try. */
async function guard<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  try { return await fn(); } catch { return fallback; }
}

export async function unlockWithPin(pinIn: unknown, ip: string): Promise<{ ok: true; operator: Operator } | (Fail & { lockedMinutes?: number })> {
  const pin = String(pinIn ?? "");
  const bucket = `pin:${ip}`;
  const lockedUntil = await guard(async () => {
    const [row] = await (await db()).select().from(schema.rateLimits).where(eq(schema.rateLimits.bucket, bucket)).limit(1);
    return row?.lockedUntil && row.lockedUntil > new Date() ? row.lockedUntil : null;
  }, null);
  if (lockedUntil) {
    const mins = Math.ceil((lockedUntil.getTime() - Date.now()) / 60_000);
    return { ...fail(429, `Too many wrong PINs. The counter is locked for ${mins} more minute${mins === 1 ? "" : "s"}.`), lockedMinutes: mins };
  }

  const [s] = PIN.test(pin)
    ? await (await db()).select().from(schema.staff).where(and(eq(schema.staff.pinHash, hashPin(pin)), eq(schema.staff.active, true))).limit(1)
    : [];

  if (!s) {
    const locked = await guard(async () => {
      const tries = await hit(bucket, 7, 30 * 60); // the 8th wrong PIN in 30 minutes locks
      if (tries.allowed) return 0;
      const level = (await hit(`pin-level:${ip}`, 99, 24 * 3600)).count; // each lock in a day is longer: 5, 15, then 60 minutes
      const seconds = LOCK_STEPS[Math.min(level, LOCK_STEPS.length) - 1];
      await reset(bucket);
      await lock(bucket, seconds);
      return seconds / 60;
    }, 0);
    if (locked) {
      await audit(null, "pin.lockout", ip, { minutes: locked });
      return { ...fail(429, `Too many wrong PINs. The counter is locked for ${locked} minutes.`), lockedMinutes: locked };
    }
    return fail(401, "That PIN isn't right.");
  }

  await guard(async () => { await reset(bucket); await reset(`pin-level:${ip}`); }, undefined);
  const operator: Operator = { id: s.id, name: s.name, role: s.role, photo: s.photo };
  await audit(operator, "pin.unlock", s.username);
  return { ok: true, operator };
}

/** Two staff can't share a PIN, or the pad couldn't tell them apart. */
export async function pinInUse(pin: string, exceptStaffId?: string) {
  const rows = await (await db()).select({ id: schema.staff.id }).from(schema.staff).where(eq(schema.staff.pinHash, hashPin(pin)));
  return rows.some((r) => r.id !== exceptStaffId);
}
