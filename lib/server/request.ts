import "server-only";

/** The caller's IP address, for rate limits. Behind Netlify or Vercel the first x-forwarded-for entry is the client. */
export function clientIp(req: Request) {
  return req.headers.get("x-nf-client-connection-ip")
    ?? req.headers.get("x-real-ip")
    ?? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    ?? "local";
}

/** Refuses form posts from other websites: the Origin header must match this site. */
export function sameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin) return req.headers.get("sec-fetch-site") !== "cross-site";
  try {
    return new URL(origin).host === (req.headers.get("x-forwarded-host") ?? req.headers.get("host"));
  } catch {
    return false;
  }
}

/** Reads a JSON body, or {} if it isn't JSON. */
export async function jsonBody(req: Request): Promise<Record<string, unknown>> {
  try {
    const b = await req.json();
    return b && typeof b === "object" && !Array.isArray(b) ? b : {};
  } catch {
    return {};
  }
}

export const forbidden = () => Response.json({ error: "This request isn't allowed." }, { status: 403 });
