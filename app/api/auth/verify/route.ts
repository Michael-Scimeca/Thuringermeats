import { verifyEmail } from "@/lib/server/auth/accounts";
import { startSession } from "@/lib/server/auth/session";

/** The link in the verify email. Each outcome has its own page; success also signs the customer in. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const token = url.searchParams.get("token") ?? "";
  const { outcome, customer } = await verifyEmail(token);
  if (outcome === "ok" && customer) await startSession(customer.id, customer.sessionVersion);
  const to = new URL("/verify-email", url);
  to.searchParams.set("status", outcome);
  if (outcome === "expired") to.searchParams.set("token", token); // lets the expired page send a new link
  return Response.redirect(to, 303);
}
