import { desc } from "drizzle-orm";
import { requireOperator } from "@/lib/server/admin/session";
import { db, schema } from "@/lib/server/db";

/** The newest audit records. Owner and managers only. */
export async function GET() {
  const gate = await requireOperator("auditLog");
  if ("response" in gate) return gate.response;
  const rows = await (await db()).select().from(schema.auditLog).orderBy(desc(schema.auditLog.id)).limit(200);
  return Response.json({ entries: rows }, { headers: { "Cache-Control": "no-store" } });
}
