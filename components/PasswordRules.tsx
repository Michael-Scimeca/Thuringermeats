import { passwordRules } from "@/lib/account";
import a from "./account.module.css";

/** The password rules, checked off live as the customer types. */
export function PasswordRules({ value }: { value: string }) {
  return (
    <ul className={a.rules} aria-label="Password needs">
      {passwordRules.map((r) => {
        const ok = r.test(value);
        return <li key={r.label} data-ok={ok}>{r.label}<span className={a.srOnly}>{ok ? " (done)" : ""}</span></li>;
      })}
    </ul>
  );
}

export const passwordOk = (p: string) => passwordRules.every((r) => r.test(p));
