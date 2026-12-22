import "server-only";
import { config } from "../config";
import { layout, sendEmail } from "../email";

const first = (name: string | null | undefined) => (name ?? "").trim().split(/\s+/)[0] || "there";

/** Verify email (spec 6.2): sent on sign up and when the email changes. The link lasts 24 hours. */
export function sendVerifyEmail(to: string, name: string | null, token: string) {
  const url = `${config.siteUrl}/api/auth/verify?token=${encodeURIComponent(token)}`;
  return sendEmail({
    to,
    subject: `Confirm your email — ${config.shopName}`,
    ...layout({
      title: "Confirm your email",
      preheader: "One click and your account is ready.",
      blocks: [
        { p: `Hi ${first(name)}, please confirm this is your email address so you can check out and track your orders.` },
        { button: { label: "Confirm my email", url } },
        { note: "This link works for 24 hours. If you didn't create an account, you can ignore this email." },
      ],
    }),
  });
}

/** Welcome (spec 6.2): sent once the email is confirmed, or on a first social sign-in. */
export function sendWelcomeEmail(to: string, name: string | null) {
  return sendEmail({
    to,
    subject: `Welcome to ${config.shopName}, ${first(name)}`,
    ...layout({
      title: `Welcome, ${first(name)}`,
      preheader: "Your account is ready.",
      blocks: [
        { p: "Your account is ready. With it you can:" },
        { p: "• Order ahead for pickup or delivery, with your details filled in for you." },
        { p: "• Follow your order from the cutting block to ready for pickup." },
        { p: "• Reorder past favorites in one tap." },
        { button: { label: "Start an order", url: `${config.siteUrl}/order` } },
        { note: `Questions? Call us at ${config.shopPhone}.` },
      ],
    }),
  });
}

/** Password reset (spec 6.2): the link lasts 1 hour. */
export function sendPasswordResetEmail(to: string, name: string | null, token: string) {
  const url = `${config.siteUrl}/reset-password?token=${encodeURIComponent(token)}`;
  return sendEmail({
    to,
    subject: `Reset your password — ${config.shopName}`,
    ...layout({
      title: "Reset your password",
      blocks: [
        { p: `Hi ${first(name)}, we got a request to reset your password.` },
        { button: { label: "Choose a new password", url } },
        { note: "This link works for 1 hour and only once. If you didn't ask for this, ignore this email; your password stays the same." },
      ],
    }),
  });
}

/** Password changed (spec 2.6). */
export function sendPasswordChangedEmail(to: string, name: string | null) {
  return sendEmail({
    to,
    subject: "Your password was changed",
    ...layout({
      title: "Your password was changed",
      blocks: [
        { p: `Hi ${first(name)}, the password for your ${config.shopName} account was just changed, and other devices were signed out.` },
        { note: `If this wasn't you, call us right away at ${config.shopPhone}.` },
      ],
    }),
  });
}
