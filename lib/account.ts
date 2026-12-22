import { browserStore } from "./store";

export type AccountRole = "customer" | "admin";

export type Account = {
  id?: string;
  name: string;
  email: string;
  phone: string;
  username?: string;
  avatar?: string;
  emailVerified?: boolean;
  role?: AccountRole;
  town?: string;
  address?: string;
  defaultCutNote?: string;
  reachBy?: "call" | "email";
};

export type SocialProvider = "google" | "apple" | "facebook";

/** An error from the account API, with the form field it's about when there is one. */
export class AccountError extends Error {
  constructor(message: string, public field?: string, public problems?: string[]) {
    super(message);
  }
}

async function call<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(`/api/auth/${path}`, {
    method: body === undefined ? "GET" : "POST",
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new AccountError(data.error ?? "Something went wrong. Please try again.", data.field, data.problems);
  return data as T;
}

/** Keeps details only this browser knows (town, cut note, how to reach) when the server account refreshes. */
const merge = (server: Account | null): Account | null => {
  if (!server) return null;
  const local = account.get();
  return local && local.email === server.email
    ? {
        ...server,
        avatar: server.avatar || local.avatar,
        town: local.town,
        defaultCutNote: local.defaultCutNote,
        reachBy: local.reachBy,
        address: server.address || local.address,
      }
    : server;
};

/** Every account action goes through the site's own account API (app/api/auth). */
export const accountService = {
  async refresh() {
    const { account: a } = await call<{ account: Account | null }>("me");
    account.set(merge(a));
    return account.get();
  },
  async signIn(email: string, password: string) {
    const { account: a } = await call<{ account: Account }>("signin", { email, password });
    account.set(merge(a));
    return a;
  },
  async signUp(details: { name: string; email: string; phone: string; password: string; newsletter?: boolean }) {
    const { account: a } = await call<{ account: Account }>("signup", details);
    account.set(a);
    return a;
  },
  async signOut() {
    await call("signout", {}).catch(() => {});
    account.set(null);
  },
  forgotPassword: (email: string) => call<{ message: string }>("forgot", { email }),
  async resetPassword(token: string, password: string) {
    const { account: a } = await call<{ account: Account }>("reset", { token, password });
    account.set(a);
    return a;
  },
  resendVerify: (token?: string) => call<{ message: string }>("resend-verify", { token }),
};

/** Who is signed in on this browser, or null. Refreshed from the server by AccountSync. */
export const account = browserStore<Account | null>("thuringer-account", null);
/** Which account dialog view is open, if any. */
export const accountDialog = browserStore<"signin" | "signup" | "forgot" | null>(null, null);

export const initials = (a: Account) =>
  a.name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("") || a.email[0]!.toUpperCase();

/** The password rules, shown live while typing. The server checks the same rules. */
export const passwordRules = [
  { label: "8+ characters", test: (p: string) => p.length >= 8 },
  { label: "Upper case letter", test: (p: string) => /[A-Z]/.test(p) },
  { label: "Lower case letter", test: (p: string) => /[a-z]/.test(p) },
  { label: "A number", test: (p: string) => /\d/.test(p) },
];
