"use client";

import { useState } from "react";
import a from "@/components/account.module.css";
import { AccountError, accountService } from "@/lib/account";

/** Shown until the email is confirmed. Checkout waits for it (spec 2.4). */
export function VerifyBanner({ email }: { email: string }) {
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  async function resend() {
    setBusy(true);
    try {
      setMsg((await accountService.resendVerify()).message);
    } catch (err) {
      setMsg(err instanceof AccountError ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <p className={a.banner} role="status">
      <span>Please confirm your email. We sent a link to <strong>{email}</strong>. You can check out once it&apos;s confirmed.</span>
      {msg ? <span>{msg}</span> : <button type="button" disabled={busy} onClick={resend}>{busy ? "Sending…" : "Send it again"}</button>}
    </p>
  );
}
