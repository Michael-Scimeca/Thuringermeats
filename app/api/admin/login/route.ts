import { signInStaff } from "@/lib/server/admin/core";
import { clearOperator, startAdminSession } from "@/lib/server/admin/session";
import { clientIp, forbidden, jsonBody, sameOrigin } from "@/lib/server/request";

/** Signs this device in for one shift. The counter PIN is still needed before anything can be done. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return forbidden();
  const body = await jsonBody(req);
  const r = await signInStaff(body.identifier, body.secret, clientIp(req));
  if (!r.ok) return Response.json({ error: r.error }, { status: r.status });
  await startAdminSession(r.staff.id);
  await clearOperator();
  return Response.json({ ok: true, username: r.staff.username });
}
