import { staffCount } from "@/lib/server/admin/core";
import { currentAdmin, currentOperator } from "@/lib/server/admin/session";

/** What the console needs to know: is this device signed in, until when, and who is at the counter. */
export async function GET() {
  const admin = await currentAdmin();
  const headers = { "Cache-Control": "no-store" };
  if (!admin) return Response.json({ signedIn: false, needsSetup: (await staffCount()) === 0 }, { headers });
  return Response.json({
    signedIn: true,
    device: { name: admin.staff.name, username: admin.staff.username },
    expiresAt: admin.expiresAt,
    operator: await currentOperator(),
  }, { headers });
}
