import { audit } from "@/lib/server/admin/core";
import { currentAdmin, endAdminSession } from "@/lib/server/admin/session";
import { forbidden, sameOrigin } from "@/lib/server/request";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return forbidden();
  const admin = await currentAdmin();
  if (admin) await audit({ id: admin.staff.id, name: admin.staff.name, role: admin.staff.role }, "signout", admin.staff.username);
  await endAdminSession();
  return Response.json({ ok: true });
}
