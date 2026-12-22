"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { account, accountDialog, accountService } from "@/lib/account";
import { hours, nav, shop } from "@/lib/site";
import { AccountButtons, CartButton } from "./AccountNav";
import { ShopStatus, TodayHours, UntilHolidaysEnd } from "./TodayHours";

function HoursPopover({ className = "" }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className={`tm-hours-wrap ${className}`.trim()}>
      <button
        type="button"
        className="tm-hours-btn"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen((v) => !v)}
      >
        <ClockIcon />
        Hours
      </button>
      {open && (
        <div className="tm-hours-pop" role="dialog" aria-label="Shop hours">
          <div className="tm-hours-pop-head">
            <span className="label-s">Shop hours</span>
            <button type="button" aria-label="Close hours" onClick={() => setOpen(false)}>×</button>
          </div>
          <p className="tm-hours-pop-today"><TodayHours /></p>
          <dl className="tm-hours-pop-list">
            {hours.map((h) => (
              <div key={h.days} data-closed={h.time === "Closed" || undefined}>
                <dt>{h.days}</dt>
                <dd>{h.time}</dd>
              </div>
            ))}
          </dl>
          <UntilHolidaysEnd>
            <p className="tm-hours-pop-holiday">
              Holiday hours apply through Jan 3.{" "}
              <Link href="/contact#holiday-hours" onClick={() => setOpen(false)}>See holiday hours →</Link>
            </p>
          </UntilHolidaysEnd>
          <div className="tm-hours-pop-foot">
            <span>{shop.street}, Arlington Heights</span>
            <a href={shop.map} onClick={() => setOpen(false)}>Directions →</a>
          </div>
        </div>
      )}
    </div>
  );
}

/** Links in the middle; Account, Order Online, Cart, Burger and live status on the right. Folds only the nav links into the menu when they can't fit. */
export function SiteNav() {
  const path = usePathname();
  const me = account.use();
  const [openOn, setOpenOn] = useState<string | null>(null); // closes by itself when the page changes
  const open = openOn === path;
  const navRef = useRef<HTMLElement>(null);
  const sideRef = useRef<HTMLDivElement>(null);
  const neededRef = useRef(0);

  useEffect(() => {
    if (!window.location.hash) {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    }
    const sync = () => {
      if (window.scrollY > 4) document.documentElement.dataset.scrolled = "true";
      else delete document.documentElement.dataset.scrolled;
    };
    sync();
    window.addEventListener("scroll", sync, { passive: true });
    return () => {
      window.removeEventListener("scroll", sync);
      delete document.documentElement.dataset.scrolled;
    };
  }, [path]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenOn(null);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const meKey = me ? `${me.role}:${me.name}` : "";

  useLayoutEffect(() => {
    const head = sideRef.current?.closest<HTMLElement>(".tm-head");
    if (!head) return;

    const getAvail = () => {
      const st = getComputedStyle(head);
      return head.clientWidth - parseFloat(st.paddingLeft) - parseFloat(st.paddingRight);
    };

    const measureDesktopNeeded = () => {
      const logo = head.querySelector<HTMLElement>(".tm-logo");
      const navEl = navRef.current;
      const sideEl = sideRef.current;
      const logoMarginL = logo ? parseFloat(getComputedStyle(logo).marginLeft) : 0;
      const logoW = logo ? logo.getBoundingClientRect().width + logoMarginL : 0;
      const links = navEl ? Array.from(navEl.querySelectorAll<HTMLElement>(":scope > a")) : [];
      const navGap = navEl ? parseFloat(getComputedStyle(navEl).columnGap) || 20 : 20;
      const navW =
        links.reduce((sum, a) => sum + a.getBoundingClientRect().width, 0) +
        Math.max(0, links.length - 1) * navGap;
      const sideW = sideEl ? Math.max(sideEl.scrollWidth, sideEl.getBoundingClientRect().width) : 0;
      // Two 28px header flex gaps + 16px breathing room
      return Math.ceil(logoW + navW + sideW + 72);
    };

    let lastWidth = -1;
    const checkFit = (forceMeasure = false) => {
      const cw = head.clientWidth;
      if (!forceMeasure && cw === lastWidth) return;
      lastWidth = cw;
      const avail = getAvail();
      if (forceMeasure || head.dataset.fit !== "compact") {
        head.dataset.fit = "full";
        neededRef.current = measureDesktopNeeded();
        if (avail < neededRef.current || head.scrollWidth > head.clientWidth) {
          head.dataset.fit = "compact";
        }
      } else if (avail >= neededRef.current + 12) {
        head.dataset.fit = "full";
        neededRef.current = measureDesktopNeeded();
        if (avail < neededRef.current || head.scrollWidth > head.clientWidth) {
          head.dataset.fit = "compact";
        } else {
          setOpenOn(null);
        }
      }
    };

    checkFit(true);
    const ro = new ResizeObserver(() => checkFit(false));
    ro.observe(head);
    return () => ro.disconnect();
  }, [meKey]);

  return (
    <>
      <nav ref={navRef} className="tm-nav" id="tm-menu" data-open={open} aria-label="Main">
        {nav.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            aria-current={path.startsWith(l.href) ? "page" : undefined}
            onClick={() => setOpenOn(null)}
          >
            {l.name}
          </Link>
        ))}
        <div className="tm-drawer-foot">
          <div className="tm-drawer-legal" aria-label="Policies and extra links">
            <Link href="/order/complete?big=1" onClick={() => setOpenOn(null)}>Big Orders</Link>
            <Link href="/privacy" onClick={() => setOpenOn(null)}>Privacy</Link>
            <Link href="/terms" onClick={() => setOpenOn(null)}>Terms</Link>
            <Link href="/order-policy" onClick={() => setOpenOn(null)}>Order Policy</Link>
            <Link href="/accessibility" onClick={() => setOpenOn(null)}>Accessibility</Link>
          </div>
          <div className="tm-drawer-meta">
            <div className="tm-status">
              <ShopStatus />
            </div>
            <div className="tm-status">
              <a href={shop.map} onClick={() => setOpenOn(null)}><PinIcon />Directions</a>
              <a href={shop.tel} onClick={() => setOpenOn(null)}><PhoneIcon />{shop.phone}</a>
            </div>
          </div>
          <div className="tm-drawer-actions">
            {me ? (
              <>
                <Link
                  className="tm-btn tm-btn-primary"
                  href={me.role === "admin" ? "/admin" : "/account"}
                  onClick={() => setOpenOn(null)}
                >
                  Dashboard
                </Link>
                <button
                  type="button"
                  className="tm-btn tm-btn-primary"
                  onClick={async () => {
                    setOpenOn(null);
                    await accountService.signOut();
                  }}
                >
                  Sign out
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="tm-btn tm-btn-primary"
                  onClick={() => {
                    setOpenOn(null);
                    accountDialog.set("signin");
                  }}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  className="tm-btn tm-btn-primary"
                  onClick={() => {
                    setOpenOn(null);
                    accountDialog.set("signup");
                  }}
                >
                  Sign up
                </button>
              </>
            )}
          </div>
        </div>
      </nav>

      <div ref={sideRef} className="tm-side">
        <div className="tm-side-top">
          <AccountButtons className="tm-account-head" />
          <Link className="tm-btn tm-btn-primary tm-order tm-hide-xs-order" href="/order">Order online</Link>
          <CartButton />
          <button
            type="button"
            className="tm-burger"
            aria-expanded={open}
            aria-controls="tm-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpenOn(open ? null : path)}
          >
            <span /><span /><span />
          </button>
        </div>
        <div className="tm-status">
          <HoursPopover />
          <a className="tm-status-dir" href={shop.map}><PinIcon />Directions</a>
          <a href={shop.tel}><PhoneIcon />{shop.phone}</a>
          <ShopStatus />
        </div>
      </div>
    </>
  );
}

const ClockIcon = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="9.5" />
    <path d="M12 7v5l3.2 2" />
  </svg>
);

const PinIcon = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" width="13" height="13" fill="currentColor">
    <path d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7Zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5Z" />
  </svg>
);

const PhoneIcon = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" width="13" height="13" fill="currentColor">
    <path d="M6.6 10.8a15.5 15.5 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1Z" />
  </svg>
);
