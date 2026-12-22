"use client";

import Image from "next/image";
import Link from "next/link";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { account } from "@/lib/account";
import { formatPrice, getItemPrice, type menu as Menu } from "@/lib/order";
import { addToCart, cart, cartOpen, fmt } from "@/lib/cart";
import { flyToCart } from "@/lib/fly-to-cart";
import { CategoryIconMedallion } from "@/components/CategoryIconMedallion";
import { CategoryIconTuner } from "@/components/CategoryIconTuner";
import { GOD_MODE_ACCOUNTS } from "@/lib/god-mode";
import type { ShopOrder } from "@/lib/orders";
import { shop } from "@/lib/site";
import o from "@/app/(site)/order/order.module.css";

const GERMAN_KICKERS: Record<string, string> = {
  steaks: "FLEISCHEREI · HAND-CUT USDA PRIME",
  sausages: "WURSTWAREN · 600-YEAR THÜRINGEN TRADITION",
  smoked: "RÄUCHEREI · HARDWOOD SMOKED IN HOUSE",
  deli: "FEINKOST · OLD-WORLD DELI & CHEESE",
  roasts: "SONNTAGSBRATEN · HOLIDAY & SUNDAY ROASTS",
  pork: "SCHWEINEFLEISCH · HERITAGE PORK",
  burgers: "HAUSGEMACHT · FRESH GROUND DAILY",
  sides: "BEILAGEN · TRADITIONAL SIDES",
  salads: "FEINKOSTSALATE · HOUSE SALADS",
};

const GERMAN_FEATURED_NAMES = [
  "Smoked Thuringer",
  "Knackwurst",
  "Black Forest Bratwurst",
  "Smoked Pork Chops (Kassler Chops)",
  "Salami Sticks (Landjaegers)",
  "Rouladen",
  "Braunschweiger",
  "German Potato Salad",
  "Cooked Sauerkraut",
];

export function OrderMenu({ menu }: { menu: typeof Menu }) {
  const me = account.use();
  const lines = cart.use();
  const open = cartOpen.use();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(menu[0]?.id ?? "");
  const [picked, setPicked] = useState<Record<string, string>>({});
  const [pastOrders, setPastOrders] = useState<ShopOrder[]>([]);
  const [loadedOrderEmail, setLoadedOrderEmail] = useState<string | null>(null);
  const [outOfStockIds, setOutOfStockIds] = useState<string[]>([]);
  const [requestedIds, setRequestedIds] = useState<Record<string, boolean>>({});
  const [restockTarget, setRestockTarget] = useState<{ id: string; name: string } | null>(null);
  const [restockCutInput, setRestockCutInput] = useState("");
  const [restockName, setRestockName] = useState("");
  const [restockEmail, setRestockEmail] = useState("");
  const [restockPhone, setRestockPhone] = useState("");
  const [restockNote, setRestockNote] = useState("");
  const [restockBusy, setRestockBusy] = useState(false);
  const [restockStatus, setRestockStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const navRef = useRef<HTMLElement>(null);
  const q = useDeferredValue(query.trim().toLowerCase());

  useEffect(() => {
    let activeFetch = true;
    fetch("/api/restock", { cache: "no-store" })
      .then((res) => (res.ok ? (res.json() as Promise<{ outOfStockIds?: string[] }>) : null))
      .then((data) => {
        if (activeFetch && Array.isArray(data?.outOfStockIds)) {
          setOutOfStockIds(data.outOfStockIds);
        }
      })
      .catch(() => {});
    return () => {
      activeFetch = false;
    };
  }, []);

  function openRestockModal(target: { id: string; name: string }) {
    const profile = me ? (me.id === "god-admin" ? GOD_MODE_ACCOUNTS.customer : me) : null;
    setRestockTarget(target);
    setRestockCutInput(target.name);
    setRestockName(profile?.name ?? "");
    setRestockEmail(profile?.email ?? "");
    setRestockPhone(profile?.phone ?? "");
    setRestockNote("");
    setRestockStatus(null);
  }

  async function submitRestock(e: React.FormEvent) {
    e.preventDefault();
    if (!restockTarget || restockBusy) return;
    setRestockBusy(true);
    setRestockStatus(null);
    try {
      const res = await fetch("/api/restock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: restockTarget.id || undefined,
          productName: restockCutInput.trim(),
          customerName: restockName.trim(),
          email: restockEmail.trim(),
          phone: restockPhone.trim(),
          note: restockNote.trim(),
        }),
      });
      const data = (await res.json()) as { id?: string; error?: string };
      if (!res.ok) throw new Error(data.error || "Could not submit restock request.");
      if (restockTarget.id) {
        setRequestedIds((prev) => ({ ...prev, [restockTarget.id]: true }));
      }
      setRestockStatus({
        ok: true,
        text: `Restock request received for "${restockCutInput.trim()}". We'll notify you as soon as it's back in our counter!`,
      });
    } catch (err) {
      setRestockStatus({
        ok: false,
        text: err instanceof Error ? err.message : "Could not submit restock request.",
      });
    } finally {
      setRestockBusy(false);
    }
  }

  const lookupEmail = me ? (me.id === "god-admin" ? GOD_MODE_ACCOUNTS.customer.email : me.email) : "";
  const customerFirstName = me
    ? (me.id === "god-admin" ? GOD_MODE_ACCOUNTS.customer.name : me.name || me.email.split("@")[0]).split(/\s+/)[0]
    : "";

  useEffect(() => {
    if (!lookupEmail) return;
    let activeFetch = true;
    fetch(`/api/orders?email=${encodeURIComponent(lookupEmail)}`, { cache: "no-store" })
      .then((res) => (res.ok ? (res.json() as Promise<ShopOrder[]>) : []))
      .then((data) => {
        if (!activeFetch) return;
        setPastOrders(data.filter((ord) => ord.status !== "cancelled" && ord.items.length > 0));
        setLoadedOrderEmail(lookupEmail);
      })
      .catch(() => {
        if (activeFetch) setLoadedOrderEmail(lookupEmail);
      });
    return () => {
      activeFetch = false;
    };
  }, [lookupEmail]);

  const userOrders = lookupEmail && loadedOrderEmail === lookupEmail ? pastOrders : [];
  const latestOrder = userOrders[0] ?? null;

  // Deduplicated list of previously ordered cuts for 1-click reorder
  const reorderCuts: {
    id: string;
    name: string;
    option?: string;
    unit: "lb" | "each";
    lastQty: number;
    lastDate: string;
    timesOrdered: number;
    photo: string;
  }[] = [];
  if (userOrders.length > 0) {
    const byKey = new Map<string, (typeof reorderCuts)[number]>();
    for (const ord of userOrders) {
      for (const it of ord.items) {
        const key = `${it.id}|${it.option ?? ""}`;
        const existing = byKey.get(key);
        if (existing) {
          existing.timesOrdered += 1;
        } else {
          let photo = "/photos/steaks/bone-in-ribeye.jpg";
          let unit = it.unit; // an old order may hold a unit the counter no longer uses
          for (const c of menu) {
            const found = c.items.find((m) => m.id === it.id);
            if (found) {
              photo = found.photo ?? c.photo;
              unit = c.unit;
              break;
            }
          }
          byKey.set(key, {
            id: it.id,
            name: it.name,
            option: it.option,
            unit,
            lastQty: it.qty,
            lastDate: ord.scheduledDate,
            timesOrdered: 1,
            photo,
          });
        }
      }
    }
    reorderCuts.push(...Array.from(byKey.values()).slice(0, 8));
  }

  function reorderEntireOrder(ord: ShopOrder) {
    for (const it of ord.items) {
      for (let i = 0; i < Math.max(1, Math.round(it.qty)); i++) {
        addToCart({ id: it.id, name: it.name, option: it.option, unit: menu.find((c) => c.items.some((m) => m.id === it.id))?.unit ?? it.unit });
      }
    }
    cartOpen.set(true);
  }

  const shown = useMemo(
    () =>
      menu
        .map((c) => ({
          ...c,
          items: c.items.filter((i) => !q || `${i.name} ${(i.options ?? []).join(" ")} ${c.name}`.toLowerCase().includes(q)),
        }))
        .filter((c) => c.items.length),
    [menu, q],
  );

  // Highlight the category currently in view as the user scrolls
  useEffect(() => {
    if (shown.length === 0) return;
    let raf = 0;

    const updateActive = () => {
      raf = 0;
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24;
      if (atBottom) {
        setActive(shown[shown.length - 1].id);
        return;
      }

      const threshold = 180;
      let current = shown[0].id;
      for (const c of shown) {
        const el = document.getElementById(c.id);
        if (el && el.getBoundingClientRect().top <= threshold) {
          current = c.id;
        }
      }
      setActive(current);
    };

    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(updateActive);
    };

    updateActive();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [shown]);

  // Keep the highlighted category button visible inside the sidebar / mobile strip WITHOUT scrolling the page window
  const hasMountedNavRef = useRef(false);
  useEffect(() => {
    if (!hasMountedNavRef.current) {
      hasMountedNavRef.current = true;
      return;
    }
    const nav = navRef.current;
    const btn = nav?.querySelector<HTMLButtonElement>(`button[data-cat="${active}"]`);
    if (!nav || !btn) return;
    if (nav.scrollWidth > nav.clientWidth) {
      const targetLeft = btn.offsetLeft - nav.clientWidth / 2 + btn.clientWidth / 2;
      nav.scrollTo({ left: Math.max(0, targetLeft), behavior: "smooth" });
    }
    if (nav.scrollHeight > nav.clientHeight) {
      const btnTop = btn.offsetTop;
      const btnBottom = btnTop + btn.offsetHeight;
      if (btnTop < nav.scrollTop) {
        nav.scrollTo({ top: btnTop, behavior: "smooth" });
      } else if (btnBottom > nav.scrollTop + nav.clientHeight) {
        nav.scrollTo({ top: btnBottom - nav.clientHeight, behavior: "smooth" });
      }
    }
  }, [active]);

  const jumpTo = (id: string) => {
    setActive(id);
    if (query) setQuery("");
    const scrollNow = () => {
      const el = document.getElementById(id);
      if (!el) return;
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
      window.history.replaceState(null, "", `#${id}`);
    };
    if (query) {
      requestAnimationFrame(() => requestAnimationFrame(scrollNow));
    } else {
      scrollNow();
    }
  };

  const germanSpecialties = useMemo(() => {
    const pickedList: { id: string; name: string; unit: "lb" | "each"; price: number; photo: string; categoryName: string; option?: string }[] = [];
    const seen = new Set<string>();
    for (const target of GERMAN_FEATURED_NAMES) {
      for (const cat of menu) {
        const found = cat.items.find((it) => it.name.toLowerCase() === target.toLowerCase());
        if (found && !seen.has(found.name.toLowerCase())) {
          seen.add(found.name.toLowerCase());
          pickedList.push({
            id: found.id,
            name: found.name,
            unit: cat.unit,
            price: found.price,
            photo: found.photo ?? cat.photo,
            categoryName: cat.name,
            option: found.options?.[0],
          });
          break;
        }
      }
    }
    return pickedList;
  }, [menu]);

  const count = lines.length;

  return (
    <div className={o.layout}>
      <aside className={o.side}>
        <label className={o.search}>
          <span className={o.srOnly}>Search the counter</span>
          <input type="search" placeholder="Search the counter…" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
        <nav ref={navRef} className={o.cats} aria-label="Counter sections">
          {menu.map((c) => {
            const isActive = active === c.id;
            return (
              <button
                key={c.id}
                type="button"
                data-cat={c.id}
                aria-current={isActive ? "location" : undefined}
                onClick={() => jumpTo(c.id)}
              >
                <CategoryIconMedallion categoryId={c.id} fallbackPhoto={c.photo} active={isActive} />
                {c.name}
                <em>{c.items.length}</em>
              </button>
            );
          })}
        </nav>
        <button
          type="button"
          className={o.sideRestockBtn}
          onClick={() => openRestockModal({ id: "", name: query.trim() })}
        >
          🔔 Request a Restock / Cut
        </button>
      </aside>

      <div className={o.main}>
        {/* Signed-in Returning Customer Reorder Section */}
        {!q && me && reorderCuts.length > 0 && latestOrder && (
          <section id="order-again" className={o.reorderBand} aria-labelledby="order-again-heading">
            <div className={o.reorderHead}>
              <div>
                <span className={o.reorderBadge}>↻ ORDER AGAIN · WELCOME BACK, {customerFirstName.toUpperCase()}</span>
                <h2 id="order-again-heading" className="display-l">Your Past Favorites</h2>
                <p>
                  You&apos;ve placed {userOrders.length} {userOrders.length === 1 ? "order" : "orders"} with us — re-add
                  individual cuts below or repeat your last ticket in one click.
                </p>
              </div>
              <div className={o.reorderHeadBtns}>
                <button
                  type="button"
                  className="tm-btn tm-btn-primary"
                  onClick={() => reorderEntireOrder(latestOrder)}
                >
                  ↻ Reorder {latestOrder.orderNumber} ({latestOrder.items.length} cuts)
                </button>
                <Link href="/account" className={o.reorderLink}>
                  All past orders →
                </Link>
              </div>
            </div>

            <ul className={o.reorderGrid}>
              {reorderCuts.map((item) => {
                const inOrder = lines.filter((l) => l.id === item.id).reduce((n, l) => n + l.qty, 0);
                return (
                  <li key={`${item.id}-${item.option ?? ""}`} className={o.reorderCard}>
                    <div className={o.reorderCardTop}>
                      <div className={o.reorderThumb}>
                        <Image src={item.photo} alt={item.name} fill sizes="56px" />
                      </div>
                      <div>
                        <span className={o.reorderMeta}>
                          {item.timesOrdered > 1 ? `Ordered ${item.timesOrdered}× · ` : ""}Last: {fmt(item.lastQty, item.unit)} · {item.lastDate}
                        </span>
                        <p className={o.name}>{item.name}</p>
                        <p className={o.priceLine}>{formatPrice(getItemPrice(item.id), item.unit)}{item.option ? ` · ${item.option}` : ""}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      className={o.add}
                      data-in={inOrder > 0}
                      onClick={(e) => {
                        const isNew = addToCart({ id: item.id, name: item.name, option: item.option, unit: item.unit });
                        flyToCart({ sourceEl: e.currentTarget, imageSrc: item.photo, arrivingLines: isNew ? 1 : 0 });
                      }}
                    >
                      {inOrder > 0 ? `+ Add again (${fmt(inOrder, item.unit)})` : "+ Add again"}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {/* Thuringia Heritage Mode: Featured German Specialties Band */}
        {!q && germanSpecialties.length > 0 && (
          <section className={`tm-heritage-only ${o.germanBand}`} aria-labelledby="german-specialties-heading">
            <div className={o.germanHead}>
              <div>
                <span className={o.germanWax}>★ HAUSGEMACHT · THÜRINGEN SPECIALTIES</span>
                <h2 id="german-specialties-heading" className="display-l">German Butcher Favorites</h2>
                <p>House-smoked sausages, Kassler chops, Rouladen, and traditional deli sides made the old-world way.</p>
              </div>
              <span className={o.germanStars} aria-hidden="true">✦ ✦ ✦ ✦</span>
            </div>
            <ul className={o.germanGrid}>
              {germanSpecialties.map((item) => {
                const inOrder = lines.filter((l) => l.id === item.id).reduce((n, l) => n + l.qty, 0);
                return (
                  <li key={item.id} className={o.germanCard}>
                    <div>
                      <span className={o.germanCat}>{item.categoryName}</span>
                      <p className={o.name}>{item.name}</p>
                      <p className={o.priceLine}>{formatPrice(item.price, item.unit)}</p>
                    </div>
                    <button
                      type="button"
                      className={o.add}
                      data-in={inOrder > 0}
                      onClick={(e) => {
                        const isNew = addToCart({ id: item.id, name: item.name, option: item.option, unit: item.unit });
                        flyToCart({ sourceEl: e.currentTarget, imageSrc: item.photo, arrivingLines: isNew ? 1 : 0 });
                      }}
                    >
                      {inOrder > 0 ? `+ Add (${fmt(inOrder, item.unit)})` : "+ Add"}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {shown.length === 0 && (
          <div className={o.emptyBox}>
            <p className={o.empty}>
              Nothing matches &ldquo;{query}&rdquo;. Want us to cut or restock it for you? Call {shop.phone} or send a
              quick restock request below.
            </p>
            <button
              type="button"
              className="tm-btn tm-btn-primary"
              onClick={() => openRestockModal({ id: "", name: query.trim() })}
            >
              🔔 Please Restock &ldquo;{query.trim()}&rdquo;
            </button>
          </div>
        )}
        {shown.map((c) => (
          <section key={c.id} id={c.id} className={o.group} aria-labelledby={`h-${c.id}`}>
            <header>
              {GERMAN_KICKERS[c.id] && (
                <p className={`tm-heritage-only ${o.germanKicker}`}>{GERMAN_KICKERS[c.id]}</p>
              )}
              <h2 id={`h-${c.id}`} className="display-l">{c.name}</h2>
              <p>{c.hint}</p>
            </header>
            <ul className={o.grid}>
              {c.items.map((i) => {
                const inOrder = lines.filter((l) => l.id === i.id).reduce((n, l) => n + l.qty, 0);
                const isOutOfStock = outOfStockIds.includes(i.id);
                const alreadyRequested = Boolean(requestedIds[i.id]);
                return (
                  <li key={i.id} className={i.photo ? `${o.card} ${o.cardHasPhoto}` : o.card}>
                    {i.photo && (
                      <div className={o.cardPhoto}>
                        <Image src={i.photo} alt={i.name} fill sizes="(max-width: 640px) 100vw, 280px" />
                        {isOutOfStock && <span className={o.oosBadge}>Out of Stock</span>}
                      </div>
                    )}
                    <div className={o.cardBody}>
                      <div className={o.cardTitleRow}>
                        <p className={o.name}>{i.name}</p>
                        {!i.photo && isOutOfStock && <span className={o.oosInline}>Out of Stock</span>}
                      </div>
                      <p className={o.priceLine}>{formatPrice(i.price, c.unit)}</p>
                      {i.options && (
                        <select
                          aria-label={`${i.name} choice`}
                          value={picked[i.id] ?? i.options[0]}
                          onChange={(e) => setPicked((p) => ({ ...p, [i.id]: e.target.value }))}
                        >
                          {i.options.map((op) => <option key={op}>{op}</option>)}
                        </select>
                      )}
                      {isOutOfStock ? (
                        <button
                          type="button"
                          className={o.restockPrimaryBtn}
                          data-requested={alreadyRequested || undefined}
                          onClick={() => openRestockModal({ id: i.id, name: i.name })}
                        >
                          {alreadyRequested ? "✓ Restock Requested" : "🔔 Please Restock · Notify Me"}
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            className={o.add}
                            data-in={inOrder > 0}
                            onClick={(e) => {
                              const isNew = addToCart({
                                id: i.id,
                                name: i.name,
                                option: i.options ? picked[i.id] ?? i.options[0] : undefined,
                                unit: c.unit,
                              });
                              flyToCart({
                                sourceEl: e.currentTarget,
                                imageSrc: i.photo ?? c.photo,
                                arrivingLines: isNew ? 1 : 0,
                              });
                            }}
                          >
                            {inOrder > 0 ? `✓ In your order (${fmt(inOrder, c.unit)}) · add more` : "+ Add to order"}
                          </button>
                          <button
                            type="button"
                            className={o.restockLinkBtn}
                            data-requested={alreadyRequested || undefined}
                            onClick={() => openRestockModal({ id: i.id, name: i.name })}
                          >
                            {alreadyRequested ? "✓ Restock requested" : "🔔 Please restock / notify me"}
                          </button>
                        </>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>

      {restockTarget && (
        <div className={o.modalOverlay} role="dialog" aria-modal="true" aria-labelledby="restock-modal-title">
          <div className={o.modalCard}>
            <div className={o.modalHead}>
              <div>
                <span className={o.modalKicker}>BUTCHER CASE RESTOCK ALERT</span>
                <h2 id="restock-modal-title" className="display-m">Please Restock Request</h2>
              </div>
              <button
                type="button"
                className={o.modalClose}
                aria-label="Close restock dialog"
                onClick={() => setRestockTarget(null)}
              >
                ×
              </button>
            </div>

            <p className={o.modalLead}>
              Let our Arlington Heights butchers know what cut you&apos;re waiting on — we&apos;ll send you an alert as
              soon as it&apos;s cut and back in the case.
            </p>

            <form className={o.modalForm} onSubmit={submitRestock}>
              <label className={o.modalField}>
                Cut or item requested
                <input
                  required
                  placeholder="e.g. Bone-In Cowboy Ribeye, Smoked Thuringer, Boneless Turducken"
                  value={restockCutInput}
                  onChange={(e) => setRestockCutInput(e.target.value)}
                />
              </label>

              <div className={o.modalTwoCol}>
                <label className={o.modalField}>
                  Your name
                  <input
                    placeholder="Your name"
                    value={restockName}
                    onChange={(e) => setRestockName(e.target.value)}
                  />
                </label>
                <label className={o.modalField}>
                  Phone number
                  <input
                    type="tel"
                    placeholder="(847) 555-0199"
                    value={restockPhone}
                    onChange={(e) => setRestockPhone(e.target.value)}
                  />
                </label>
              </div>

              <label className={o.modalField}>
                Email address (for back-in-stock alert)
                <input
                  type="email"
                  required={!restockPhone.trim()}
                  placeholder="you@example.com"
                  value={restockEmail}
                  onChange={(e) => setRestockEmail(e.target.value)}
                />
              </label>

              <label className={o.modalField}>
                Quantity or timing note (optional)
                <textarea
                  rows={2}
                  placeholder="e.g. Looking for 4 thick-cut ribeyes for this Saturday"
                  value={restockNote}
                  onChange={(e) => setRestockNote(e.target.value)}
                />
              </label>

              {restockStatus && (
                <p className={restockStatus.ok ? o.modalOk : o.modalErr} role="status">
                  {restockStatus.text}
                </p>
              )}

              <div className={o.modalActions}>
                <button type="button" className={o.modalCancel} onClick={() => setRestockTarget(null)}>
                  {restockStatus?.ok ? "Done" : "Cancel"}
                </button>
                {!restockStatus?.ok && (
                  <button type="submit" className="tm-btn tm-btn-primary" disabled={restockBusy}>
                    {restockBusy ? "Sending request…" : "🔔 Send Restock Request"}
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      {count > 0 && !open && (
        <button type="button" className={o.pill} onClick={() => cartOpen.set(true)}>
          <span className={o.badge}>{count}</span> Your order <b>Open →</b>
        </button>
      )}

      <CategoryIconTuner showControls={process.env.NODE_ENV === "development"} />
    </div>
  );
}
