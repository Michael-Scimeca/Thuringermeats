import { publicAccount, resetPassword } from "@/lib/server/auth/accounts";
import { startSession } from "@/lib/server/auth/session";
import { clientIp, forbidden, jsonBody, sameOrigin } from "@/lib/server/request";

/** Needs the token from the email. Other sessions are signed out; this browser is signed in with the new password. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return forbidden();
  const body = await jsonBody(req);
  const r = await resetPassword(body.token, body.password, clientIp(req));
  if (!r.ok) return Response.json({ error: r.error, problems: r.problems }, { status: r.status });
  await startSession(r.customer.id, r.customer.sessionVersion);
  return Response.json({ account: publicAccount(r.customer) });
}
