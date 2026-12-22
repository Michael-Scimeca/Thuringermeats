import "server-only";
import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { secret } from "./config";

/** A random URL-safe token to send in a link. Store only hashToken(token). */
export const newToken = (bytes = 32) => randomBytes(bytes).toString("base64url");

/** SHA-256 of a token or code, the only form ever stored. */
export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

/** A 6-digit code for texts and emails. */
export const newCode = () => String(randomInt(0, 1_000_000)).padStart(6, "0");

/** Compares two strings without leaking how much of them matched. */
export function safeEqual(a: string, b: string) {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** The signed token in an unsubscribe link, so no one can unsubscribe someone else (spec 3.4). */
export const unsubscribeToken = (email: string) =>
  createHmac("sha256", secret("UNSUBSCRIBE_SECRET")).update(email.trim().toLowerCase()).digest("base64url");

export const checkUnsubscribeToken = (email: string, token: string) => safeEqual(unsubscribeToken(email), token);
