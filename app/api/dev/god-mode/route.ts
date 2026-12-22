import { cookies, headers } from "next/headers";
import {
  GOD_MODE_ACCOUNTS,
  GOD_MODE_COOKIE,
  isGodModeAllowedForHost,
  parseGodModePersona,
  type GodModePersona,
} from "@/lib/god-mode";

async function hostFromHeaders() {
  const h = await headers();
  return h.get("x-forwarded-host") || h.get("host");
}

/** Check current God Mode status for this browser. */
export async function GET() {
  const allowed = isGodModeAllowedForHost(await hostFromHeaders());
  if (!allowed) {
    return Response.json({ allowed: false, enabled: false, persona: null, account: null });
  }
  const cookieVal = (await cookies()).get(GOD_MODE_COOKIE)?.value;
  const persona = parseGodModePersona(cookieVal);
  return Response.json(
    {
      allowed: true,
      enabled: Boolean(persona),
      persona,
      account: persona ? GOD_MODE_ACCOUNTS[persona] : null,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

/** Toggle God Mode ON/OFF and switch between Admin and Customer personas (dev / staging only). */
export async function POST(request: Request) {
  const allowed = isGodModeAllowedForHost(await hostFromHeaders());
  if (!allowed) return Response.json({ error: "Not available in production." }, { status: 404 });

  const body = (await request.json().catch(() => ({}))) as {
    enabled?: boolean;
    persona?: GodModePersona;
  };
  const enabled = Boolean(body.enabled);
  const persona: GodModePersona = body.persona === "customer" ? "customer" : "admin";
  const store = await cookies();

  if (enabled) {
    store.set(GOD_MODE_COOKIE, persona, {
      httpOnly: false,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 14,
    });
    return Response.json({
      allowed: true,
      enabled: true,
      persona,
      account: GOD_MODE_ACCOUNTS[persona],
    });
  }

  store.delete(GOD_MODE_COOKIE);
  return Response.json({ allowed: true, enabled: false, persona: null, account: null });
}

