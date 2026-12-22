import { publicAccount, signIn } from "@/lib/server/auth/accounts";
import { startSession } from "@/lib/server/auth/session";
import { clientIp, forbidden, jsonBody, sameOrigin } from "@/lib/server/request";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return forbidden();
  const body = await jsonBody(req);
  const r = await signIn(body.email, body.password, clientIp(req));
  if (!r.ok) return Response.json({ error: r.error }, { status: r.status });
  await startSession(r.customer.id, r.customer.sessionVersion);
  return Response.json({ account: publicAccount(r.customer) });
}
