import { publicAccount, signUp } from "@/lib/server/auth/accounts";
import { startSession } from "@/lib/server/auth/session";
import { clientIp, forbidden, jsonBody, sameOrigin } from "@/lib/server/request";

/** Create an account. Signs in right away; checkout waits until the email is confirmed (spec 2.4). */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return forbidden();
  const r = await signUp(await jsonBody(req), clientIp(req));
  if (!r.ok) return Response.json({ error: r.error, field: r.field, problems: r.problems }, { status: r.status });
  await startSession(r.customer.id, r.customer.sessionVersion);
  return Response.json({ account: publicAccount(r.customer), verifySent: true }, { status: 201 });
}
