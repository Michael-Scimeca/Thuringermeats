import { forgotPassword } from "@/lib/server/auth/accounts";
import { clientIp, forbidden, jsonBody, sameOrigin } from "@/lib/server/request";

/** Always the same answer for real and unknown emails (spec 2.6). */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return forbidden();
  const r = await forgotPassword((await jsonBody(req)).email, clientIp(req));
  return r.ok ? Response.json({ message: r.message }) : Response.json({ error: r.error }, { status: r.status });
}
