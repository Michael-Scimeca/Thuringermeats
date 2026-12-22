import { endSession } from "@/lib/server/auth/session";
import { forbidden, sameOrigin } from "@/lib/server/request";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return forbidden();
  await endSession();
  return Response.json({ ok: true });
}
