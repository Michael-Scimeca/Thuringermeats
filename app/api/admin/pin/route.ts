import { audit, unlockWithPin } from "@/lib/server/admin/core";
import { clearOperator, currentAdmin, currentOperator, setOperator } from "@/lib/server/admin/session";
import { clientIp, forbidden, jsonBody, sameOrigin } from "@/lib/server/request";

const signedOut = () => Response.json({ error: "Sign in to the admin console first.", code: "signed_out" }, { status: 401 });

/** Unlock the counter with a PIN. Whoever's PIN it is goes on every action after this. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return forbidden();
  if (!(await currentAdmin())) return signedOut();
  const r = await unlockWithPin((await jsonBody(req)).pin, clientIp(req));
  if (!r.ok) return Response.json({ error: r.error, lockedMinutes: r.lockedMinutes }, { status: r.status });
  await setOperator(r.operator);
  return Response.json({ operator: r.operator });
}

/** Keeps the counter unlocked while someone is using it. Without this it locks after 10 idle minutes. */
export async function PUT(req: Request) {
  if (!sameOrigin(req)) return forbidden();
  if (!(await currentAdmin())) return signedOut();
  const operator = await currentOperator();
  if (!operator) return Response.json({ error: "Enter your counter PIN.", code: "pin_needed" }, { status: 401 });
  await setOperator(operator);
  return Response.json({ operator });
}

/** Lock the counter: Switch Employee, or the idle timer. */
export async function DELETE(req: Request) {
  if (!sameOrigin(req)) return forbidden();
  const operator = await currentOperator();
  if (operator) await audit(operator, "pin.lock", null, { reason: new URL(req.url).searchParams.get("reason") === "idle" ? "idle" : "switch" });
  await clearOperator();
  return Response.json({ ok: true });
}
