import { createOwner } from "@/lib/server/admin/core";
import { startAdminSession } from "@/lib/server/admin/session";
import { clientIp, forbidden, jsonBody, sameOrigin } from "@/lib/server/request";

/** First-time setup: creates the owner. Refused once any staff exists. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return forbidden();
  const r = await createOwner(await jsonBody(req), clientIp(req));
  if (!r.ok) return Response.json({ error: r.error }, { status: r.status });
  await startAdminSession(r.staff.id);
  return Response.json({ ok: true }, { status: 201 });
}
