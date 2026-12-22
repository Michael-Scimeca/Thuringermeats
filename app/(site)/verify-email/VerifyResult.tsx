"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import a from "@/components/account.module.css";
import { AccountError, accountDialog, accountService } from "@/lib/account";

const COPY = {
  ok: ["You're all set", "Your email is confirmed and you're signed in. A welcome email is on its way."],
  already: ["Already confirmed", "This email was confirmed earlier. Sign in to see your account."],
  expired: ["This link has expired", "Confirmation links work for 24 hours. We can send you a fresh one."],
  invalid: ["This link doesn't work", "It may have been copied incompletely, or a newer link replaced it. Sign in and we can send a new one."],
} as const;

/** The page the verify link lands on: success, already confirmed, expired (with resend) or invalid (spec 2.3). */
export function VerifyResult() {
  const params = useSearchParams();
  const raw = params.get("status");
  const status = raw === "ok" || raw === "already" || raw === "expired" ? raw : "invalid";
  const token = params.get("token") ?? "";
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (status === "ok") accountService.refresh().catch(() => {});
  }, [status]);

  async function resend() {
    setBusy(true);
    try {
      const r = await accountService.resendVerify(token);
      setMsg({ ok: true, text: r.message });
    } catch (err) {
      setMsg({ ok: false, text: err instanceof AccountError ? err.message : "Something went wrong. Please try again." });
    } finally {
      setBusy(false);
    }
  }

  const [title, body] = COPY[status];
  return (
    <div className={a.page}>
      <div className={a.card}>
        <h1>{title}</h1>
        <p>{body}</p>
        {msg && <p className={msg.ok ? a.ok : "tm-auth-error"} role="status">{msg.text}</p>}
        <div className={a.actions}>
          {status === "ok" && <><Link href="/account" className="tm-btn tm-btn-primary">Go to my account</Link><Link href="/order" className="tm-btn tm-btn-outline">Start an order</Link></>}
          {status === "already" && <button type="button" className="tm-btn tm-btn-primary" onClick={() => accountDialog.set("signin")}>Sign in</button>}
          {status === "expired" && !msg?.ok && <button type="button" className="tm-btn tm-btn-primary" disabled={busy} onClick={resend}>{busy ? "Sending…" : "Send a new link"}</button>}
          {status === "invalid" && <button type="button" className="tm-btn tm-btn-primary" onClick={() => accountDialog.set("signin")}>Sign in</button>}
        </div>
      </div>
    </div>
  );
}
