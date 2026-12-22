"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import a from "@/components/account.module.css";
import { PasswordRules, passwordOk } from "@/components/PasswordRules";

async function post(path: string, body: unknown) {
  const res = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Something went wrong. Please try again.");
  return data;
}

/** Staff sign-in (admin spec 1.2). On a brand-new site with no staff yet, it becomes the owner's first-time setup. */
export function LoginForm({ needsSetup, needsSetupCode }: { needsSetup: boolean; needsSetupCode: boolean }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [password, setPassword] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const v = (k: string) => String(f.get(k) ?? "").trim();
    setError("");
    if (needsSetup && !passwordOk(password)) return setError("Your password doesn't meet all the rules yet.");
    if (needsSetup && v("pin") !== v("pin2")) return setError("The two PINs don't match.");
    setBusy(true);
    try {
      if (needsSetup) await post("/api/admin/setup", { name: v("name"), username: v("username"), email: v("email"), password, pin: v("pin"), setupToken: v("setupToken") });
      else await post("/api/admin/login", { identifier: v("identifier"), secret: String(f.get("secret") ?? "") });
      router.replace("/admin");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setBusy(false);
    }
  }

  return (
    <div className={a.page}>
      <form className={a.card} onSubmit={submit}>
        {needsSetup ? (
          <>
            <h1>Set up the admin console</h1>
            <p>No staff accounts exist yet. Create the owner account. You&apos;ll use the PIN at the counter and the password to sign in by email.</p>
            <label>Your name<input name="name" required autoComplete="name" maxLength={80} /></label>
            <label>Staff username<input name="username" required autoComplete="username" pattern="[A-Za-z0-9_\-]{2,30}" /></label>
            <label>Email<input name="email" type="email" required autoComplete="email" /></label>
            <label>Password<input type="password" required autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
            <PasswordRules value={password} />
            <label>Counter PIN (4 to 6 digits)<input name="pin" type="password" inputMode="numeric" pattern="\d{4,6}" required autoComplete="off" /></label>
            <label>Counter PIN again<input name="pin2" type="password" inputMode="numeric" pattern="\d{4,6}" required autoComplete="off" /></label>
            {needsSetupCode && <label>Setup code<input name="setupToken" type="password" required autoComplete="off" /></label>}
          </>
        ) : (
          <>
            <h1>Staff sign in</h1>
            <label>Staff Username or Admin Email<input name="identifier" required autoComplete="username" autoCapitalize="none" /></label>
            <label>Staff PIN (4–6 digits) or Password<input name="secret" type="password" required autoComplete="current-password" /></label>
          </>
        )}
        {error && <p className="tm-auth-error" role="alert">{error}</p>}
        <button className="tm-btn tm-btn-primary" type="submit" disabled={busy}>{busy ? "One moment…" : needsSetup ? "Create owner account" : "Sign in"}</button>
        <p><Link href="/" className="tm-auth-link">← Back to website</Link></p>
      </form>
    </div>
  );
}
