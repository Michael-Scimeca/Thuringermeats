import { desc, eq, sql } from "drizzle-orm";
import { audit, hashPin, PIN, pinInUse } from "@/lib/server/admin/core";
import { requireOperator } from "@/lib/server/admin/session";
import { hashPassword, passwordProblems } from "@/lib/server/auth/password";
import { db, schema } from "@/lib/server/db";
import { staffRoles, type StaffRole } from "@/lib/server/db/schema";

let constraintUpgraded = false;

async function ensureEmployeeRoleConstraint() {
  if (constraintUpgraded) return;
  const d = await db();
  await d.execute(sql`ALTER TABLE "staff" DROP CONSTRAINT IF EXISTS "staff_role_valid"`);
  await d.execute(
    sql`ALTER TABLE "staff" ADD CONSTRAINT "staff_role_valid" CHECK ("role" IN ('owner', 'manager', 'butcher', 'cashier', 'employee'))`,
  );
  constraintUpgraded = true;
}

export async function GET() {
  const gate = await requireOperator("manageStaff");
  if ("response" in gate) return gate.response;
  const d = await db();
  const rows = await d
    .select({
      id: schema.staff.id,
      name: schema.staff.name,
      username: schema.staff.username,
      email: schema.staff.email,
      role: schema.staff.role,
      active: schema.staff.active,
      createdAt: schema.staff.createdAt,
    })
    .from(schema.staff)
    .orderBy(desc(schema.staff.createdAt));
  return Response.json({ staff: rows, roles: staffRoles }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const gate = await requireOperator("manageStaff");
  if ("response" in gate) return gate.response;

  await ensureEmployeeRoleConstraint();

  const body = (await request.json().catch(() => ({}))) as {
    name?: string;
    username?: string;
    email?: string;
    role?: string;
    pin?: string;
    password?: string;
  };

  const name = String(body.name ?? "").trim().slice(0, 80);
  const username = String(body.username ?? "").trim().toLowerCase();
  const email = String(body.email ?? "").trim().toLowerCase() || null;
  const role = String(body.role ?? "employee").trim().toLowerCase() as StaffRole;
  const pin = String(body.pin ?? "").trim();
  const password = String(body.password ?? "");

  if (!name) return Response.json({ error: "Enter the staff member's name." }, { status: 400 });
  if (!/^[a-z0-9_-]{2,30}$/.test(username)) {
    return Response.json({ error: "Username must use a–z, 0–9, _ or - (2–30 chars)." }, { status: 400 });
  }
  if (!staffRoles.includes(role)) {
    return Response.json({ error: `Role must be one of: ${staffRoles.join(", ")}.` }, { status: 400 });
  }
  if (!PIN.test(pin)) {
    return Response.json({ error: "Counter PIN must be 4 to 6 digits." }, { status: 400 });
  }
  if (await pinInUse(pin)) {
    return Response.json({ error: "That counter PIN is already assigned to another staff member." }, { status: 409 });
  }

  let passwordHash: string | null = null;
  if (password) {
    const problems = passwordProblems(password);
    if (problems.length) {
      return Response.json({ error: `Password needs: ${problems.join(", ").toLowerCase()}.` }, { status: 400 });
    }
    passwordHash = await hashPassword(password);
  }

  const d = await db();
  const [existing] = await d
    .select({ id: schema.staff.id })
    .from(schema.staff)
    .where(eq(schema.staff.username, username))
    .limit(1);
  if (existing) {
    return Response.json({ error: `Username "${username}" is already in use.` }, { status: 409 });
  }

  const [created] = await d
    .insert(schema.staff)
    .values({
      name,
      username,
      email,
      role,
      pinHash: hashPin(pin),
      passwordHash,
      active: true,
    })
    .returning({
      id: schema.staff.id,
      name: schema.staff.name,
      username: schema.staff.username,
      email: schema.staff.email,
      role: schema.staff.role,
      active: schema.staff.active,
      createdAt: schema.staff.createdAt,
    });

  await audit(gate.operator, "staff.created", created.username, { role: created.role });
  return Response.json({ ok: true, staff: created }, { status: 201 });
}

export async function PATCH(request: Request) {
  const gate = await requireOperator("manageStaff");
  if ("response" in gate) return gate.response;

  await ensureEmployeeRoleConstraint();

  const body = (await request.json().catch(() => ({}))) as {
    id?: string;
    role?: string;
    active?: boolean;
    pin?: string;
  };
  const id = String(body.id ?? "").trim();
  if (!id) return Response.json({ error: "Missing staff id." }, { status: 400 });

  const patch: Partial<typeof schema.staff.$inferInsert> = {};
  if (typeof body.active === "boolean") patch.active = body.active;
  if (body.role !== undefined) {
    const role = String(body.role).trim().toLowerCase() as StaffRole;
    if (!staffRoles.includes(role)) {
      return Response.json({ error: `Role must be one of: ${staffRoles.join(", ")}.` }, { status: 400 });
    }
    patch.role = role;
  }
  if (body.pin !== undefined && body.pin !== "") {
    const pin = String(body.pin).trim();
    if (!PIN.test(pin)) return Response.json({ error: "PIN must be 4 to 6 digits." }, { status: 400 });
    if (await pinInUse(pin, id)) {
      return Response.json({ error: "That counter PIN is already in use." }, { status: 409 });
    }
    patch.pinHash = hashPin(pin);
  }

  const d = await db();
  const [updated] = await d
    .update(schema.staff)
    .set(patch)
    .where(eq(schema.staff.id, id))
    .returning({
      id: schema.staff.id,
      name: schema.staff.name,
      username: schema.staff.username,
      email: schema.staff.email,
      role: schema.staff.role,
      active: schema.staff.active,
      createdAt: schema.staff.createdAt,
    });

  if (!updated) return Response.json({ error: "Staff member not found." }, { status: 404 });

  await audit(gate.operator, "staff.updated", updated.username, {
    role: updated.role,
    active: updated.active,
    pinChanged: Boolean(patch.pinHash),
  });
  return Response.json({ ok: true, staff: updated });
}
