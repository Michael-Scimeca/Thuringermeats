"use client";

import { useEffect, useRef, useState } from "react";
import { AccountError, accountDialog, accountService } from "@/lib/account";
import { cart, cartOpen } from "@/lib/cart";
import a from "./account.module.css";
import { PasswordRules, passwordOk } from "./PasswordRules";

type View = "signin" | "signup" | "forgot";

const TITLES: Record<View, [string, string]> = {
  signin: ["Welcome back", "Sign in to check out faster and follow your orders."],
  signup: ["Create your account", "Save your details for faster pickup and delivery orders."],
  forgot: ["Reset your password", "Enter your account email and we'll send you a link to choose a new password."],
};

/** Sign in, create account and forgot password, in one dialog any page can open (spec 2.1). */
export function AccountDialog() {
  const view = accountDialog.use();
  const ref = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState<{ message: string; field?: string } | null>(null);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [password, setPassword] = useState("");

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (view && !d.open) d.showModal();
    if (!view && d.open) d.close();
  }, [view]);

  const go = (v: View) => { setError(null); setNotice(""); setPassword(""); accountDialog.set(v); };
  const close = () => { setError(null); setNotice(""); setPassword(""); accountDialog.set(null); };

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!view) return;
    const f = new FormData(e.currentTarget);
    const v = (k: string) => String(f.get(k) ?? "").trim();
    setBusy(true); setError(null); setNotice("");
    try {
      if (view === "forgot") {
        const r = await accountService.forgotPassword(v("email"));
        setNotice(r.message);
        return;
      }
      if (view === "signup") {
        if (!passwordOk(password)) throw new AccountError("Your password doesn't meet all the rules yet.", "password");
        await accountService.signUp({ name: v("name"), email: v("email"), phone: v("phone"), password, newsletter: f.get("newsletter") === "on" });
      } else {
        await accountService.signIn(v("email"), password);
      }
      close();
      if (cart.get().length) cartOpen.set(true); // back to the order they were building
    } catch (err) {
      setError(err instanceof AccountError ? { message: err.message, field: err.field } : { message: "Something went wrong. Please try again." });
    } finally {
      setBusy(false);
    }
  }

  const invalid = (field: string) => (error?.field === field ? { "aria-invalid": true, "aria-describedby": "auth-error" } : {});

  return (
    <dialog ref={ref} className="tm-auth" aria-labelledby="auth-title" onClose={close}
      onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
      {view && (
        <form onSubmit={submit} key={view} noValidate={false}>
          <button type="button" className="tm-auth-x" aria-label="Close" onClick={close}>×</button>
          <h2 id="auth-title" className="label-l">{TITLES[view][0]}</h2>
          <p className="tm-auth-sub">{TITLES[view][1]}</p>

          {view === "signup" && (
            <label><span>Name <span className={a.optional}>(optional)</span></span><input name="name" autoComplete="name" maxLength={80} /></label>
          )}
          <label>Email<input name="email" type="email" required autoComplete="email" placeholder="you@example.com" {...invalid("email")} /></label>
          {view === "signup" && (
            <label>Mobile phone<input name="phone" type="tel" required autoComplete="tel" placeholder="(847) 555-0100" {...invalid("phone")} /></label>
          )}
          {view !== "forgot" && (
            <label>Password
              <input name="password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)}
                autoComplete={view === "signup" ? "new-password" : "current-password"} {...invalid("password")} />
            </label>
          )}
          {view === "signup" && <PasswordRules value={password} />}
          {view === "signup" && (
            <label className={a.check}><input type="checkbox" name="newsletter" /> Email me the weekly specials and holiday order dates.</label>
          )}
          {view === "signin" && (
            <button type="button" className="tm-auth-link tm-auth-forgot" onClick={() => go("forgot")}>Forgot password?</button>
          )}

          {error && <p id="auth-error" className="tm-auth-error" role="alert">{error.message}</p>}
          {notice && <p className={a.ok} role="status">{notice}</p>}

          {!(view === "forgot" && notice) && (
            <button className="tm-btn tm-btn-primary" type="submit" disabled={busy}>
              {busy ? "One moment…" : view === "signup" ? "Create account" : view === "forgot" ? "Send reset link" : "Sign in"}
            </button>
          )}

          <p className="tm-auth-switch">
            {view === "signup" && <>Already have an account? <button type="button" className="tm-auth-link" onClick={() => go("signin")}>Sign in</button></>}
            {view === "signin" && <>New here? <button type="button" className="tm-auth-link" onClick={() => go("signup")}>Create an account</button></>}
            {view === "forgot" && <>Remembered it? <button type="button" className="tm-auth-link" onClick={() => go("signin")}>Back to sign in</button></>}
          </p>
          {view === "signup" && (
            <p className="tm-auth-note">We&apos;ll email you a link to confirm your address. We text only about your orders unless you ask for more.</p>
          )}
        </form>
      )}
    </dialog>
  );
}
