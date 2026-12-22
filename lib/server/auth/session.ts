import "server-only";
import { createHmac } from "node:crypto";
import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { secret } from "../config";
import { safeEqual } from "../crypto";
import { db, schema } from "../db";

export const SESSION_COOKIE = "tm_session";
export const CUSTOMER_SESSION_DAYS = 30;

type Payload = { c: string; v: number; exp: number };

const sign = (body: string) => createHmac("sha256", secret("AUTH_SECRET")).update(body).digest("base64url");

/** A signed session value: who, which session version, and when it ends. */
export function sessionToken(customerId: string, version: number, days = CUSTOMER_SESSION_DAYS) {
  const body = Buffer.from(JSON.stringify({ c: customerId, v: version, exp: Date.now() + days * 86_400_000 } satisfies Payload)).toString("base64url");
  return `${body}.${sign(body)}`;
}

/** The payload of a session value, if it's genuine and not expired. */
export function readSessionToken(token: string | undefined): Payload | null {
  if (!token) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig || !safeEqual(sign(body), sig)) return null;
  try {
    const p = JSON.parse(Buffer.from(body, "base64url").toString()) as Payload;
    return p.exp > Date.now() ? p : null;
  } catch {
    return null;
  }
}

export const cookieOptions = (maxAgeSeconds: number) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: maxAgeSeconds,
});

/** Signs a customer in on this browser (route handlers and server functions only). */
export async function startSession(customerId: string, version: number) {
  (await cookies()).set(SESSION_COOKIE, sessionToken(customerId, version), cookieOptions(CUSTOMER_SESSION_DAYS * 86_400));
}

export async function endSession() {
  (await cookies()).delete(SESSION_COOKIE);
}

/** The signed-in customer, or null. Bumping a customer's sessionVersion signs out all their sessions. */
export async function currentCustomer() {
  const p = readSessionToken((await cookies()).get(SESSION_COOKIE)?.value);
  if (!p) return null;
  const [c] = await (await db()).select().from(schema.customers).where(eq(schema.customers.id, p.c)).limit(1);
  return c && c.sessionVersion === p.v && !c.anonymizedAt ? c : null;
}
