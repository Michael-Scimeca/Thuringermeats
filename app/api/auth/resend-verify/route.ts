import { resendVerify, resendVerifyByToken } from "@/lib/server/auth/accounts";
import { currentCustomer } from "@/lib/server/auth/session";
import { clientIp, forbidden, jsonBody, sameOrigin } from "@/lib/server/request";

/** A new verify link: for the signed-in customer, or from the expired page using its old token. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return forbidden();
  const body = await jsonBody(req);
  const me = await currentCustomer();
  const r = me ? await resendVerify(me, clientIp(req)) : await resendVerifyByToken(body.token, clientIp(req));
  return r.ok ? Response.json({ message: "We sent a new link. It works for 24 hours." }) : Response.json({ error: r.error }, { status: r.status });
}
