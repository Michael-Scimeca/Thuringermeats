"use client";

import Link from "next/link";
import { useState } from "react";
import a from "@/components/account.module.css";
import { PasswordRules, passwordOk } from "@/components/PasswordRules";
import { account, AccountError, accountDialog, accountService } from "@/lib/account";

/** A full-page sign up for links from emails and ads (spec 2.1). Same rules as the dialog. */
export function RegisterForm() {
  const me = account.use();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const v = (k: string) => String(f.get(k) ?? "").trim();
    setError("");
    if (!passwordOk(password)) return setError("Your password doesn't meet all the rules yet.");
    setBusy(true);
    try {
      const acct = await accountService.signUp({ name: v("name"), email: v("email"), phone: v("phone"), password, newsletter: f.get("newsletter") === "on" });
      setCreated(acct.email);
    } catch (err) {
      setError(err instanceof AccountError ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (created) {
    return (
      <div className={a.page}><div className={a.card}>
        <h1>Check your email</h1>
        <p>We sent a link to <strong>{created}</strong>. Click it to confirm your address, then you can check out.</p>
        <div className={a.actions}><Link href="/order" className="tm-btn tm-btn-primary">Browse the counter</Link></div>
      </div></div>
    );
  }

  if (me) {
    return (
      <div className={a.page}><div className={a.card}>
        <h1>You&apos;re signed in</h1>
        <p>You&apos;re signed in as {me.email}.</p>
        <div className={a.actions}><Link href="/account" className="tm-btn tm-btn-primary">Go to my account</Link></div>
      </div></div>
    );
  }

  return (
    <div className={a.page}>
      <form className={a.card} onSubmit={submit}>
        <h1>Create your account</h1>
        <p>Order ahead for pickup or delivery, follow your order, and reorder favorites.</p>
        <label><span>Name <span className={a.optional}>(optional)</span></span><input name="name" autoComplete="name" maxLength={80} /></label>
        <label>Email<input name="email" type="email" required autoComplete="email" /></label>
        <label>Mobile phone<input name="phone" type="tel" required autoComplete="tel" /></label>
        <label>Password<input type="password" required autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        <PasswordRules value={password} />
        <label className={a.check}><input type="checkbox" name="newsletter" /> Email me the weekly specials and holiday order dates.</label>
        {error && <p className="tm-auth-error" role="alert">{error}</p>}
        <button className="tm-btn tm-btn-primary" type="submit" disabled={busy}>{busy ? "One moment…" : "Create account"}</button>
        <p>Already have an account? <button type="button" className="tm-auth-link" onClick={() => accountDialog.set("signin")}>Sign in</button></p>
      </form>
    </div>
  );
}
