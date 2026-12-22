"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import a from "@/components/account.module.css";
import { PasswordRules, passwordOk } from "@/components/PasswordRules";
import { AccountError, accountDialog, accountService } from "@/lib/account";

/** The page the reset email links to. It needs the token from that link; an email address alone is never enough (spec 2.6). */
export function ResetForm() {
  const token = useSearchParams().get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!passwordOk(password)) return setError("Your password doesn't meet all the rules yet.");
    if (password !== confirm) return setError("The two passwords don't match.");
    setBusy(true);
    try {
      await accountService.resetPassword(token, password);
      setDone(true);
    } catch (err) {
      setError(err instanceof AccountError ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!token) {
    return (
      <div className={a.page}><div className={a.card}>
        <h1>This link isn&apos;t complete</h1>
        <p>Open the link from your reset email again, or ask for a new one.</p>
        <div className={a.actions}><button type="button" className="tm-btn tm-btn-primary" onClick={() => accountDialog.set("forgot")}>Send a new link</button></div>
      </div></div>
    );
  }

  if (done) {
    return (
      <div className={a.page}><div className={a.card}>
        <h1>Password changed</h1>
        <p>You&apos;re signed in with your new password, and any other devices were signed out.</p>
        <div className={a.actions}><Link href="/account" className="tm-btn tm-btn-primary">Go to my account</Link></div>
      </div></div>
    );
  }

  return (
    <div className={a.page}>
      <form className={a.card} onSubmit={submit}>
        <h1>Choose a new password</h1>
        <label>New password<input type="password" autoComplete="new-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        <PasswordRules value={password} />
        <label>Type it again<input type="password" autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} /></label>
        {error && (
          <p className="tm-auth-error" role="alert">
            {error}{" "}
            {/expired|already used|isn't valid/.test(error) && <button type="button" className="tm-auth-link" onClick={() => accountDialog.set("forgot")}>Send a new link</button>}
          </p>
        )}
        <button className="tm-btn tm-btn-primary" type="submit" disabled={busy}>{busy ? "Saving…" : "Save new password"}</button>
      </form>
    </div>
  );
}
