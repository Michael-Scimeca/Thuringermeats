import "server-only";
import { and, eq } from "drizzle-orm";
import { cookies, headers } from "next/headers";
import { GOD_MODE_COOKIE, isGodModeAllowedForHost, parseGodModePersona } from "@/lib/god-mode";
import { cookieOptions } from "../auth/session";
import { db, schema } from "../db";
import type { StaffRole } from "../db/schema";
import { can, seal, unseal, type Operator, type Permission } from "./core";

async function isAdminGodMode(): Promise<boolean> {
  const h = await headers();
  const host = h.get("x-forwarded-host") || h.get("host");
  if (!isGodModeAllowedForHost(host)) return false;
  return parseGodModePersona((await cookies()).get(GOD_MODE_COOKIE)?.value) !== null;
}

/** The device is signed in for one shift (admin spec 1.4). */
export const ADMIN_COOKIE = "tm_admin";
export const ADMIN_SESSION_SECONDS = 8 * 3600;
/** Who is at the counter right now. Ends after 10 minutes without activity (admin spec 1.3). */
export const OPERATOR_COOKIE = "tm_operator";
export const OPERATOR_IDLE_SECONDS = 10 * 60;

export async function startAdminSession(staffId: string) {
  (await cookies()).set(ADMIN_COOKIE, seal({ s: staffId }, ADMIN_SESSION_SECONDS), cookieOptions(ADMIN_SESSION_SECONDS));
}

export async function endAdminSession() {
  const jar = await cookies();
  jar.delete(ADMIN_COOKIE);
  jar.delete(OPERATOR_COOKIE);
}

/** The staff member this device is signed in as, or null. Checked against the database, so removing someone signs them out. */
export async function currentAdmin() {
  const p = unseal<{ s: string }>((await cookies()).get(ADMIN_COOKIE)?.value);
  if (p) {
    const [s] = await (await db()).select().from(schema.staff).where(and(eq(schema.staff.id, p.s), eq(schema.staff.active, true))).limit(1);
    if (s) return { staff: s, expiresAt: p.exp };
  }
  if (await isAdminGodMode()) {
    return {
      staff: {
        id: "god-admin",
        createdAt: new Date(0),
        name: "Thuringer God Mode",
        username: "admin",
        email: "admin@thuringermeats.com",
        phone: "(847) 253-4111",
        photo: null,
        role: "owner" as StaffRole,
        store: null,
        pinHash: null,
        passwordHash: null,
        active: true,
      },
      expiresAt: Date.now() + ADMIN_SESSION_SECONDS * 1000,
    };
  }
  return null;
}

export async function setOperator(op: Operator) {
  (await cookies()).set(OPERATOR_COOKIE, seal({ o: op.id }, OPERATOR_IDLE_SECONDS), cookieOptions(OPERATOR_IDLE_SECONDS));
}

export async function clearOperator() {
  (await cookies()).delete(OPERATOR_COOKIE);
}

/** The person whose PIN unlocked the counter. Needs a signed-in device too. Role comes from the database, never the cookie. */
export async function currentOperator(): Promise<Operator | null> {
  const jar = await cookies();
  const god = await isAdminGodMode();
  if (unseal(jar.get(ADMIN_COOKIE)?.value) || god) {
    const p = unseal<{ o: string }>(jar.get(OPERATOR_COOKIE)?.value);
    if (p) {
      const [s] = await (await db()).select().from(schema.staff).where(and(eq(schema.staff.id, p.o), eq(schema.staff.active, true))).limit(1);
      if (s) return { id: s.id, name: s.name, role: s.role as StaffRole, photo: s.photo };
    }
  }
  if (god) {
    return { id: "god-admin", name: "Thuringer God Mode", role: "owner", photo: null };
  }
  return null;
}

/**
 * For admin API routes: the clocked-in operator if they may do this, otherwise the response to send back
 * (401 not signed in or PIN needed, 403 wrong role with a message naming who is at the counter).
 */
export async function requireOperator(permission: Permission): Promise<{ operator: Operator } | { response: Response }> {
  if (!(await currentAdmin())) return { response: Response.json({ error: "Sign in to the admin console first.", code: "signed_out" }, { status: 401 }) };
  const operator = await currentOperator();
  const check = can(operator, permission);
  if (!check.ok) return { response: Response.json({ error: check.error, code: check.status === 401 ? "pin_needed" : "forbidden" }, { status: check.status }) };
  return { operator: operator! };
}
