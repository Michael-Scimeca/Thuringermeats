"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { resolveAvatarSrc } from "@/lib/avatars";
import c from "./counter-lock.module.css";

export type Operator = { id: string; name: string; role: "owner" | "manager" | "butcher" | "cashier" | "employee"; photo: string | null };

const IDLE_MS = 10 * 60 * 1000;

/**
 * Wraps the console (admin spec 1.3 and 1.4): a full-screen PIN pad until someone unlocks the counter,
 * a bar showing who is working with Switch Employee, a lock after 10 idle minutes, and an overlay when
 * the 8-hour device session runs out. The server enforces all of it too; this is only the screen.
 */
export function CounterLock({ device, expiresAt, initialOperator, children }: { device: string; expiresAt: number; initialOperator: Operator | null; children: React.ReactNode }) {
  const [operator, setOperator] = useState(initialOperator);
  const [expired, setExpired] = useState(false);
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const lastActivity = useRef(0);
  const lastTouch = useRef(0);

  const lockCounter = useCallback(async (reason: "idle" | "switch") => {
    setOperator(null); setPin(""); setError(reason === "idle" ? "Locked after 10 minutes without activity." : "");
    await fetch(`/api/admin/pin?reason=${reason}`, { method: "DELETE" }).catch(() => {});
  }, []);

  // Idle lock, and keeping the server's 10-minute window open while someone is working.
  useEffect(() => {
    if (!operator) return;
    lastActivity.current = lastTouch.current = Date.now();
    const onActivity = () => { lastActivity.current = Date.now(); };
    const events = ["pointerdown", "keydown", "wheel", "touchstart"] as const;
    events.forEach((e) => window.addEventListener(e, onActivity, { passive: true }));
    const timer = window.setInterval(async () => {
      const now = Date.now();
      if (now - lastActivity.current >= IDLE_MS) return lockCounter("idle");
      if (lastActivity.current > lastTouch.current && now - lastTouch.current > 60_000) {
        lastTouch.current = now;
        const res = await fetch("/api/admin/pin", { method: "PUT" }).catch(() => null);
        if (res?.status === 401) {
          const data = await res.json().catch(() => ({}));
          if (data.code === "signed_out") setExpired(true); else setOperator(null);
        }
      }
    }, 15_000);
    return () => { events.forEach((e) => window.removeEventListener(e, onActivity)); window.clearInterval(timer); };
  }, [operator, lockCounter]);

  // The device session lasts one shift.
  useEffect(() => {
    const t = window.setTimeout(() => setExpired(true), Math.max(0, Math.min(expiresAt - Date.now(), 2 ** 31 - 1)));
    return () => window.clearTimeout(t);
  }, [expiresAt]);

  const unlock = useCallback(async (value: string) => {
    if (busy || value.length < 4) return;
    setBusy(true); setError("");
    try {
      const res = await fetch("/api/admin/pin", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pin: value }) });
      const data = await res.json().catch(() => ({}));
      if (res.ok) { setOperator(data.operator); setPin(""); }
      else if (data.code === "signed_out") setExpired(true);
      else { setError(data.error ?? "That PIN isn't right."); setPin(""); }
    } catch {
      setError("Can't reach the server. Check the internet connection.");
    } finally {
      setBusy(false);
    }
  }, [busy]);

  // Keyboard entry on the pad (4-digit PIN, auto-unlocks on 4th digit).
  useEffect(() => {
    if (operator || expired) return;
    const onKey = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) {
        setPin((p) => {
          if (p.length >= 4) return p;
          const next = p + e.key;
          if (next.length === 4) void unlock(next);
          return next;
        });
      } else if (e.key === "Backspace") {
        setPin((p) => p.slice(0, -1));
      } else if (e.key === "Enter") {
        void unlock(pin);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [operator, expired, pin, unlock]);

  function pushDigit(d: string) {
    if (busy || pin.length >= 4) return;
    const next = pin + d;
    setPin(next);
    if (next.length === 4) void unlock(next);
  }

  async function signOut() {
    await fetch("/api/admin/logout", { method: "POST" }).catch(() => {});
    router.replace("/admin/login");
    router.refresh();
  }

  if (expired) {
    return (
      <div className={c.screen} role="alertdialog" aria-labelledby="expired-title">
        <div className={c.panel}>
          <h1 id="expired-title">Admin Session Expired</h1>
          <p>Sign in again before weighing cuts or charging cards.</p>
          <a className="tm-btn tm-btn-primary" href="/admin/login">Sign In Again →</a>
        </div>
      </div>
    );
  }

  if (!operator) {
    return (
      <div className={c.screen}>
        <div className={c.panel}>
          <h1>Counter Staff PIN</h1>
          <p className={c.sub}>Enter your 4-digit PIN. Your name goes on everything you do.</p>
          <div className={c.dots} aria-label={`${pin.length} of 4 digits entered`}>
            {Array.from({ length: 4 }, (_, i) => <span key={i} data-on={i < pin.length} />)}
          </div>
          <p className={c.error} role="alert">{error}</p>
          <div className={c.pad}>
            {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
              <button key={d} type="button" disabled={busy} onClick={() => pushDigit(d)}>{d}</button>
            ))}
            <button type="button" className={c.small} disabled={busy} onClick={() => setPin("")}>Clear</button>
            <button type="button" disabled={busy} onClick={() => pushDigit("0")}>0</button>
            <button type="button" className={c.small} disabled={busy} aria-label="Backspace" onClick={() => setPin((p) => p.slice(0, -1))}>⌫</button>
          </div>
          <button type="button" className="tm-btn tm-btn-primary" disabled={busy || pin.length < 4} onClick={() => unlock(pin)}>{busy ? "Checking…" : "Unlock Counter"}</button>
          <p className={c.foot}>This device is signed in as {device}. <button type="button" onClick={signOut}>Sign out</button></p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className={c.bar}>
        <span className={c.who}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={resolveAvatarSrc({ avatar: operator.photo, role: operator.role, email: operator.name })}
            alt={operator.name}
            width={28}
            height={28}
          />
          <span>At the counter: <strong>{operator.name}</strong> <em>{operator.role}</em></span>
        </span>
        <span className={c.barActions}>
          <button type="button" onClick={() => lockCounter("switch")}>👤 Switch Employee</button>
          <button type="button" onClick={signOut}>Sign out</button>
        </span>
      </div>
      {children}
    </>
  );
}
