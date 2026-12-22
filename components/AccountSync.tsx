"use client";

import { useEffect } from "react";
import { accountDialog, accountService } from "@/lib/account";

/**
 * Checks who is signed in with the server once per page load (the cookie is the truth, the browser copy is
 * only for a fast first paint), and opens the account dialog from links like ?auth=login or ?auth=signup.
 */
export function AccountSync() {
  useEffect(() => {
    accountService.refresh().catch(() => {});
    const url = new URL(window.location.href);
    const auth = url.searchParams.get("auth");
    const view = auth === "login" || auth === "signin" ? "signin" : auth === "signup" || auth === "register" ? "signup" : auth === "forgot" ? "forgot" : null;
    if (view) {
      accountDialog.set(view);
      url.searchParams.delete("auth");
      window.history.replaceState(window.history.state, "", url);
    }
  }, []);
  return null;
}
