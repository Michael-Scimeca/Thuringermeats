import "server-only";
import { and, eq, gt } from "drizzle-orm";
import { hashToken, newToken } from "../crypto";
import { db, schema } from "../db";
import { sendPasswordChangedEmail, sendPasswordResetEmail, sendVerifyEmail, sendWelcomeEmail } from "../emails/account";
import { normalizePhone, prettyPhone } from "../phone";
import { hit } from "../rate-limit";
import { sendSms } from "../sms";
import { hashPassword, passwordProblems, verifyPassword } from "./password";

type Customer = typeof schema.customers.$inferSelect;

/** What the browser is allowed to know about the signed-in customer. Never hashes or tokens. */
export const publicAccount = (c: Customer) => ({
  id: c.id,
  name: c.name ?? "",
  email: c.email,
  phone: c.phoneNormalized ? prettyPhone(c.phoneNormalized) : (c.phone ?? ""),
  username: c.username ?? "",
  address: c.address ?? "",
  avatar: c.avatar ?? "",
  emailVerified: c.emailVerified,
  role: c.isAdmin ? ("admin" as const) : ("customer" as const),
});
export type PublicAccount = ReturnType<typeof publicAccount>;

type Fail = { ok: false; status: number; error: string; field?: string; problems?: string[] };
type Result<T> = ({ ok: true } & T) | Fail;
const fail = (status: number, error: string, extra: Partial<Fail> = {}): Fail => ({ ok: false, status, error, ...extra });

const HOUR = 3_600_000;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const USERNAME = /^[a-z0-9_-]{1,30}$/;
const AVATARS = ["sausage", "cleaver", "steer", "pig", "chicken", "fish", "pretzel", "wheat"];

export const cleanEmail = (e: unknown) => String(e ?? "").trim().toLowerCase();

async function newVerifyToken() {
  const token = newToken();
  return { token, hash: hashToken(token), expiry: new Date(Date.now() + 24 * HOUR) };
}

/* ---------- Sign up (spec 2.2) ---------- */

export async function signUp(input: { email?: unknown; password?: unknown; phone?: unknown; name?: unknown; username?: unknown; address?: unknown; newsletter?: unknown }, ip: string): Promise<Result<{ customer: Customer }>> {
  if (!(await hit(`signup:${ip}`, 5, 60)).allowed) return fail(429, "Too many sign-ups from here. Please wait a minute and try again.");
  const email = cleanEmail(input.email);
  const password = String(input.password ?? "");
  const phone = normalizePhone(String(input.phone ?? ""));
  const name = String(input.name ?? "").trim().slice(0, 80) || null;
  const username = String(input.username ?? "").trim().toLowerCase() || null;
  const address = String(input.address ?? "").trim().slice(0, 200) || null;

  if (!EMAIL.test(email) || email.length > 254) return fail(400, "Enter a valid email address.", { field: "email" });
  const problems = passwordProblems(password);
  if (problems.length) return fail(400, "Your password needs: " + problems.join(", ").toLowerCase() + ".", { field: "password", problems });
  if (!phone) return fail(400, "Enter a 10-digit US phone number.", { field: "phone" });
  if (username && !USERNAME.test(username)) return fail(400, "Usernames can use a–z, 0–9, _ and -, up to 30 characters.", { field: "username" });

  const d = await db();
  const [taken] = await d.select({ id: schema.customers.id }).from(schema.customers).where(eq(schema.customers.email, email)).limit(1);
  if (taken) return fail(409, "There's already an account with that email. Try signing in, or reset your password.", { field: "email" });
  if (username) {
    const [u] = await d.select({ id: schema.customers.id }).from(schema.customers).where(eq(schema.customers.username, username)).limit(1);
    if (u) return fail(409, "That username is taken.", { field: "username" });
  }

  const verify = await newVerifyToken();
  const now = new Date();
  let customer: Customer;
  try {
    [customer] = await d.insert(schema.customers).values({
      email, passwordHash: await hashPassword(password), name, username, address,
      phone: prettyPhone(phone), phoneNormalized: phone, // not verified: past counter orders are linked only by texted code (spec 3.3)
      avatar: `default:${AVATARS[Math.floor(Math.random() * AVATARS.length)]}`,
      verifyTokenHash: verify.hash, verifyTokenExpiry: verify.expiry,
      newsletter: input.newsletter === true, newsletterAt: input.newsletter === true ? now : null,
    }).returning();
  } catch {
    return fail(409, "There's already an account with that email or username.", { field: "email" }); // lost a race with another sign-up
  }
  await sendVerifyEmail(email, name, verify.token);
  return { ok: true, customer };
}

/* ---------- Verify email (spec 2.3) ---------- */

export type VerifyOutcome = "ok" | "already" | "expired" | "invalid";

export async function verifyEmail(token: unknown): Promise<{ outcome: VerifyOutcome; customer?: Customer }> {
  const t = String(token ?? "");
  if (!t) return { outcome: "invalid" };
  const d = await db();
  const [c] = await d.select().from(schema.customers).where(eq(schema.customers.verifyTokenHash, hashToken(t))).limit(1);
  if (!c) return { outcome: "invalid" };
  if (c.emailVerified) return { outcome: "already", customer: c };
  if (!c.verifyTokenExpiry || c.verifyTokenExpiry < new Date()) return { outcome: "expired", customer: c };

  const [updated] = await d.update(schema.customers)
    .set({ emailVerified: true, verifyTokenExpiry: null }) // the hash stays so a second click says "already confirmed"; it grants nothing
    .where(and(eq(schema.customers.id, c.id), eq(schema.customers.emailVerified, false)))
    .returning();
  if (!updated) return { outcome: "already", customer: c }; // clicked twice at once
  await sendWelcomeEmail(updated.email, updated.name);
  if (updated.phoneNormalized) await sendSms(updated.phoneNormalized, `Welcome to Thuringer Meats, ${(updated.name ?? "").split(" ")[0] || "friend"}! Your account is ready. Order ahead anytime at thuringermeats.com.`);
  return { outcome: "ok", customer: updated };
}

/** A new verify link. The token in the old link stops working. */
export async function resendVerify(customer: Customer, ip: string): Promise<Result<object>> {
  if (customer.emailVerified) return fail(400, "Your email is already confirmed.");
  if (!(await hit(`resend-verify:${customer.id}`, 3, 600)).allowed || !(await hit(`resend-verify-ip:${ip}`, 10, 600)).allowed) {
    return fail(429, "We've sent a few already. Check your spam folder, or try again in 10 minutes.");
  }
  const verify = await newVerifyToken();
  await (await db()).update(schema.customers).set({ verifyTokenHash: verify.hash, verifyTokenExpiry: verify.expiry }).where(eq(schema.customers.id, customer.id));
  await sendVerifyEmail(customer.email, customer.name, verify.token);
  return { ok: true };
}

/** Resend from the expired page, where the token identifies the account. */
export async function resendVerifyByToken(token: unknown, ip: string): Promise<Result<object>> {
  const t = String(token ?? "");
  if (!t) return fail(400, "That link isn't valid.");
  const [c] = await (await db()).select().from(schema.customers).where(eq(schema.customers.verifyTokenHash, hashToken(t))).limit(1);
  if (!c) return fail(400, "That link isn't valid. Sign in to send a new one.");
  return resendVerify(c, ip);
}

/* ---------- Sign in (spec 2.4) ---------- */

const WRONG = "Email or password is incorrect.";

export async function signIn(emailIn: unknown, passwordIn: unknown, ip: string): Promise<Result<{ customer: Customer }>> {
  const email = cleanEmail(emailIn);
  if (!(await hit(`signin:${ip}`, 10, 60)).allowed || !(await hit(`signin-email:${email}`, 10, 900)).allowed) {
    return fail(429, "Too many tries. Please wait a few minutes and try again.");
  }
  const [c] = await (await db()).select().from(schema.customers).where(eq(schema.customers.email, email)).limit(1);
  const ok = await verifyPassword(String(passwordIn ?? ""), c?.passwordHash);
  if (!c || !ok || c.anonymizedAt) return fail(401, WRONG);
  return { ok: true, customer: c };
}

/* ---------- Forgot and reset password (spec 2.6) ---------- */

export const FORGOT_REPLY = "If an account exists for that email, we've sent a link to reset the password.";

export async function forgotPassword(emailIn: unknown, ip: string): Promise<{ ok: true; message: string } | Fail> {
  const email = cleanEmail(emailIn);
  if (!(await hit(`forgot:${ip}`, 5, 600)).allowed) return fail(429, "Too many requests. Please try again in 10 minutes.");
  const d = await db();
  const [c] = await d.select().from(schema.customers).where(eq(schema.customers.email, email)).limit(1);
  // Same reply whether or not the account exists. Admin accounts can't be reset this way.
  if (c && !c.isAdmin && !c.anonymizedAt && (await hit(`forgot-email:${email}`, 3, 3600)).allowed) {
    const token = newToken();
    await d.update(schema.customers).set({ resetTokenHash: hashToken(token), resetTokenExpiry: new Date(Date.now() + HOUR) }).where(eq(schema.customers.id, c.id));
    await sendPasswordResetEmail(c.email, c.name, token);
  }
  return { ok: true, message: FORGOT_REPLY };
}

/** Requires a valid, unexpired token. Never an email address alone. */
export async function resetPassword(tokenIn: unknown, passwordIn: unknown, ip: string): Promise<Result<{ customer: Customer }>> {
  if (!(await hit(`reset:${ip}`, 10, 600)).allowed) return fail(429, "Too many tries. Please try again in 10 minutes.");
  const token = String(tokenIn ?? "");
  const password = String(passwordIn ?? "");
  if (!token) return fail(400, "This reset link isn't valid. Ask for a new one.");
  const problems = passwordProblems(password);
  if (problems.length) return fail(400, "Your password needs: " + problems.join(", ").toLowerCase() + ".", { field: "password", problems });

  const d = await db();
  const now = new Date();
  const [c] = await d.select().from(schema.customers)
    .where(and(eq(schema.customers.resetTokenHash, hashToken(token)), gt(schema.customers.resetTokenExpiry, now)))
    .limit(1);
  if (!c || c.isAdmin) return fail(400, "This reset link has expired or was already used. Ask for a new one.");

  const [updated] = await d.update(schema.customers)
    .set({ passwordHash: await hashPassword(password), resetTokenHash: null, resetTokenExpiry: null, sessionVersion: c.sessionVersion + 1 })
    .where(and(eq(schema.customers.id, c.id), eq(schema.customers.resetTokenHash, hashToken(token)))) // single use, even if clicked twice
    .returning();
  if (!updated) return fail(400, "This reset link has expired or was already used. Ask for a new one.");
  await sendPasswordChangedEmail(updated.email, updated.name);
  return { ok: true, customer: updated };
}
