import { cookies, headers } from "next/headers";
import { GOD_MODE_ACCOUNTS, GOD_MODE_COOKIE, isGodModeAllowedForHost, parseGodModePersona } from "@/lib/god-mode";
import { publicAccount } from "@/lib/server/auth/accounts";
import { currentCustomer } from "@/lib/server/auth/session";

/** Who is signed in on this browser (falls back to active dev God Mode persona when enabled). */
export async function GET() {
  const me = await currentCustomer();
  if (me) {
    return Response.json({ account: publicAccount(me), godMode: false }, { headers: { "Cache-Control": "no-store" } });
  }

  const h = await headers();
  const host = h.get("x-forwarded-host") || h.get("host");
  if (isGodModeAllowedForHost(host)) {
    const persona = parseGodModePersona((await cookies()).get(GOD_MODE_COOKIE)?.value);
    if (persona) {
      return Response.json(
        { account: GOD_MODE_ACCOUNTS[persona], godMode: true },
        { headers: { "Cache-Control": "no-store" } },
      );
    }
  }

  return Response.json({ account: null, godMode: false }, { headers: { "Cache-Control": "no-store" } });
}
