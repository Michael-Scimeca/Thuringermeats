"use client";

import { account, accountDialog } from "@/lib/account";
import b from "@/app/(site)/recipes/blog.module.css";

/**
 * The weekly-specials signup. Today it opens the site's sign-up dialog; when an email service
 * is picked, send these sign-ups to it.
 */
export function SignupBand({ title = "The weekly specials, plus one recipe", text = "One email a week with what's fresh on the counter, and a reminder before every holiday order deadline." }: { title?: string; text?: string }) {
  const me = account.use();
  return (
    <section className={b.signup}>
      <div>
        <h2 className="display-l">{title}</h2>
        <p>{text}</p>
      </div>
      {me ? <p className={b.signedUp}>You&apos;re on the list as {me.email}.</p> : <button type="button" className="tm-btn tm-btn-primary" onClick={() => accountDialog.set("signup")}>Sign up</button>}
    </section>
  );
}
