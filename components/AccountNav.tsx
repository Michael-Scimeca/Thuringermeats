"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { account, accountDialog, accountService } from "@/lib/account";
import { resolveAvatarSrc } from "@/lib/avatars";
import { cart, cartInFlight, cartOpen } from "@/lib/cart";

/** The avatar with Sign in and Sign up, or the person's initials and Sign out. On smaller screens collapses to the clickable avatar circle. */
export function AccountButtons({ className = "" }: { className?: string }) {
  const me = account.use();
  const [menuOpen, setMenuOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  async function signOut() {
    setMenuOpen(false);
    await accountService.signOut();
    account.set(null);
  }

  return (
    <div ref={wrapRef} className={`tm-account ${className}`.trim()}>
      <button
        type="button"
        className="tm-avatar"
        aria-label={me ? `${me.name}, account menu` : "Sign in or sign up"}
        aria-expanded={me ? menuOpen : undefined}
        onClick={() => {
          if (me) setMenuOpen((v) => !v);
          else accountDialog.set("signin");
        }}
      >
        {me ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={resolveAvatarSrc(me)}
            alt={me.name}
            width={32}
            height={32}
            className="tm-avatar-img"
          />
        ) : (
          <UserIcon />
        )}
      </button>
      <span className="tm-account-links">
        {me ? (
          <>
            <Link href={me.role === "admin" ? "/admin" : "/account"} className="tm-account-name">
              {me.role === "admin" ? "Admin" : me.name.split(" ")[0]}
            </Link>
            <span aria-hidden="true">|</span>
            <button type="button" onClick={signOut}>Sign out</button>
          </>
        ) : (
          <>
            <button type="button" onClick={() => accountDialog.set("signin")}>Sign in</button>
            <span aria-hidden="true">|</span>
            <button type="button" onClick={() => accountDialog.set("signup")}>Sign up</button>
          </>
        )}
      </span>
      {me && menuOpen && (
        <div className="tm-account-pop" role="dialog" aria-label="Account">
          <strong>{me.name}</strong>
          <span>{me.email}</span>
          <Link href="/account" className="tm-account-pop-link" onClick={() => setMenuOpen(false)}>My account &amp; orders</Link>
          <Link href="/admin" className="tm-account-pop-link" onClick={() => setMenuOpen(false)}>Shop admin backend</Link>
          <button type="button" onClick={signOut}>Sign out</button>
        </div>
      )}
    </div>
  );
}

/** The cart icon with how many things are in the order. */
export function CartButton({ className = "" }: { className?: string }) {
  const total = cart.use().length;
  const inFlight = cartInFlight.use();
  const n = Math.max(0, total - inFlight);
  return (
    <button type="button" data-cart-icon className={`tm-cart ${className}`.trim()} aria-label={`Your order, ${total} ${total === 1 ? "item" : "items"}`} onClick={() => cartOpen.set(true)}>
      <svg aria-hidden="true" viewBox="3.5 1.5 17 21" width="20" height="24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round">
        <path d="M5 8h14l-1.2 12.2a1 1 0 0 1-1 .8H7.2a1 1 0 0 1-1-.8Z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" />
      </svg>
      {n > 0 && <span className="tm-cart-count">{n}</span>}
    </button>
  );
}

const UserIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><circle cx="12" cy="8.5" r="4" /><path d="M4 20a8 8 0 0 1 16 0Z" /></svg>
);
