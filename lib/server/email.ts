import "server-only";
import { config, providers } from "./config";
import { unsubscribeToken } from "./crypto";
import { db, schema } from "./db";

export type Email = {
  to: string;
  subject: string;
  html: string;
  text: string;
  /** Override sender (defaults to orders@mail.thuringermeats.com; use authFromEmail for noreply auth mail). */
  from?: string;
  /** Override Reply-To (defaults to orders@thuringermeats.com; pass null for noreply auth messages). */
  replyTo?: string | null;
  /** Marketing mail only: adds the List-Unsubscribe header and uses the marketing subdomain sender. */
  unsubscribeUrl?: string;
};

export type SendResult = { ok: boolean; provider: string; status: "sent" | "dry_run" | "blocked" | "failed"; detail?: string };

/**
 * Sends one email (build spec 6.1). Tries Resend, then SendGrid. With neither key set it is a dry run:
 * nothing leaves the computer, and the email is only recorded in the message log, where /dev/outbox shows it.
 * Always awaited, so a serverless function isn't stopped halfway through a send.
 */
export async function sendEmail(email: Email): Promise<SendResult> {
  const to = email.to.trim().toLowerCase();
  const fromAddr = email.from ?? (email.unsubscribeUrl ? config.marketingFromEmail : config.fromEmail);
  const replyToAddr = email.replyTo === null ? "" : (email.replyTo ?? config.replyToEmail);
  const headers: Record<string, string> = email.unsubscribeUrl
    ? { "List-Unsubscribe": `<${email.unsubscribeUrl}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" }
    : {};
  const attempts: [string, () => Promise<Response>][] = [];
  if (providers.resend) {
    attempts.push(["resend", () => fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: fromAddr, to: [to], subject: email.subject, html: email.html, text: email.text, headers,
        ...(replyToAddr && { reply_to: replyToAddr }),
      }),
    })]);
  }
  if (providers.sendgrid) {
    const from = /<(.+)>/.exec(fromAddr);
    attempts.push(["sendgrid", () => fetch("https://api.sendgrid.com/v3/mail/send", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.SENDGRID_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        personalizations: [{ to: [{ email: to }] }],
        from: from ? { email: from[1], name: fromAddr.replace(/\s*<.+>/, "") } : { email: fromAddr },
        ...(replyToAddr && { reply_to: { email: replyToAddr } }),
        subject: email.subject,
        content: [{ type: "text/plain", value: email.text }, { type: "text/html", value: email.html }],
        headers,
      }),
    })]);
  }

  let result: SendResult = { ok: true, provider: "dry-run", status: "dry_run" };
  for (const [provider, send] of attempts) {
    try {
      const res = await send();
      if (res.ok) { result = { ok: true, provider, status: "sent" }; break; }
      result = { ok: false, provider, status: "failed", detail: `${res.status} ${(await res.text()).slice(0, 300)}` };
    } catch (err) {
      result = { ok: false, provider, status: "failed", detail: String(err).slice(0, 300) };
    }
  }

  await (await db()).insert(schema.messageLog).values({
    channel: "email", to, subject: email.subject, body: email.text, html: email.html,
    provider: result.provider, status: result.status, detail: result.detail, marketing: Boolean(email.unsubscribeUrl),
  });
  if (result.status === "dry_run" && process.env.NODE_ENV !== "test") console.info(`[email dry run] to ${to}: ${email.subject}`);
  return result;
}

/** The signed one-click unsubscribe link for a marketing email. */
export const unsubscribeUrl = (to: string) =>
  `${config.siteUrl}/unsubscribe?email=${encodeURIComponent(to.toLowerCase())}&token=${unsubscribeToken(to)}`;

/* ---------- Layout ---------- */

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export type Block =
  | { p: string }
  | { button: { label: string; url: string } }
  | { rows: [string, string][] }
  | { note: string };

/**
 * Builds the HTML and plain text versions of an email from the same blocks, with the shop's
 * address and phone in the footer. Text in blocks is escaped, so customer names are safe to include.
 */
export function layout(opts: { title: string; preheader?: string; blocks: Block[]; unsubscribeUrl?: string }) {
  const navy = "#14162a", gold = "#c9962e", cream = "#f3ebdd", ink = "#1e2033";
  const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(opts.title)}</title></head>
<body style="margin:0;background:${cream};font-family:Helvetica,Arial,sans-serif;color:${ink}">
${opts.preheader ? `<div style="display:none;max-height:0;overflow:hidden">${esc(opts.preheader)}</div>` : ""}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${cream}"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fff;border-radius:6px;overflow:hidden">
<tr><td style="background:${navy};padding:20px 28px;color:${gold};font:bold 20px Georgia,serif;letter-spacing:2px;text-transform:uppercase">${esc(config.shopName)}</td></tr>
<tr><td style="padding:28px">
<h1 style="margin:0 0 16px;font:bold 24px/1.25 Georgia,serif;color:${ink}">${esc(opts.title)}</h1>
${opts.blocks.map((b) => {
  if ("p" in b) return `<p style="margin:0 0 14px;font-size:16px;line-height:1.55">${esc(b.p)}</p>`;
  if ("note" in b) return `<p style="margin:0 0 14px;font-size:13px;line-height:1.5;color:#5a5a6c">${esc(b.note)}</p>`;
  if ("button" in b) return `<p style="margin:20px 0"><a href="${esc(b.button.url)}" style="display:inline-block;background:${gold};color:${navy};padding:13px 22px;border-radius:4px;font-weight:bold;text-decoration:none">${esc(b.button.label)}</a></p>`;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 16px;border-collapse:collapse;font-size:15px">${b.rows
    .map(([k, v]) => `<tr><td style="padding:8px 0;border-bottom:1px solid #e6dfd2;color:#5a5a6c">${esc(k)}</td><td align="right" style="padding:8px 0;border-bottom:1px solid #e6dfd2;font-weight:bold">${esc(v)}</td></tr>`)
    .join("")}</table>`;
}).join("\n")}
</td></tr>
<tr><td style="padding:18px 28px;background:#faf6ee;font-size:12px;line-height:1.6;color:#5a5a6c">
${esc(config.shopName)} · ${esc(config.shopAddress)} · ${esc(config.shopPhone)}
${opts.unsubscribeUrl ? `<br><a href="${esc(opts.unsubscribeUrl)}" style="color:#5a5a6c">Unsubscribe</a>` : ""}
</td></tr></table></td></tr></table></body></html>`;

  const text = [
    opts.title,
    "",
    ...opts.blocks.flatMap((b) =>
      "p" in b ? [b.p, ""] : "note" in b ? [b.note, ""] : "button" in b ? [`${b.button.label}: ${b.button.url}`, ""] : [...b.rows.map(([k, v]) => `${k}: ${v}`), ""]),
    "--",
    `${config.shopName} · ${config.shopAddress} · ${config.shopPhone}`,
    ...(opts.unsubscribeUrl ? [`Unsubscribe: ${opts.unsubscribeUrl}`] : []),
  ].join("\n");

  return { html, text };
}
