"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { account, accountDialog, accountService } from "@/lib/account";
import { ADMIN_AVATAR, CUSTOMER_AVATARS, resolveAvatarSrc } from "@/lib/avatars";
import { addToCart, cartOpen, fmt, selectedTown } from "@/lib/cart";
import { allTowns, deliveryQuote } from "@/lib/delivery";
import { flyToCart } from "@/lib/fly-to-cart";
import { GOD_MODE_ACCOUNTS } from "@/lib/god-mode";
import { calcTicketTotal, ORDER_STATUS_META, type OrderLine, type OrderStatus, type ShopOrder } from "@/lib/orders";
import { shop } from "@/lib/site";
import s from "./account.module.css";
import { VerifyBanner } from "./VerifyBanner";

const STEPS: { key: OrderStatus; label: string }[] = [
  { key: "new", label: "Received" },
  { key: "cutting", label: "Being cut" },
  { key: "ready", label: "Weighed & ready" },
  { key: "completed", label: "Completed" },
];

function stepIndex(status: OrderStatus) {
  const idx = STEPS.findIndex((st) => st.key === status);
  return idx === -1 ? 0 : idx;
}

export function AccountClient() {
  const me = account.use();
  const [tab, setTab] = useState<"orders" | "profile" | "delivery">("orders");
  const [orders, setOrders] = useState<ShopOrder[]>([]);
  const [loadedEmail, setLoadedEmail] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState("");
  const [reorderedMsg, setReorderedMsg] = useState("");

  // Optional user overrides (null means use current account value)
  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const [phoneDraft, setPhoneDraft] = useState<string | null>(null);
  const [emailDraft, setEmailDraft] = useState<string | null>(null);
  const [reachDraft, setReachDraft] = useState<"call" | "email" | null>(null);
  const [cutNoteDraft, setCutNoteDraft] = useState<string | null>(null);
  const [townDraft, setTownDraft] = useState<string | null>(null);
  const [addressDraft, setAddressDraft] = useState<string | null>(null);
  const [avatarDraft, setAvatarDraft] = useState<string | null>(null);

  const isGodAdminPreview = me?.id === "god-admin";
  const viewProfile = isGodAdminPreview
    ? {
        ...GOD_MODE_ACCOUNTS.customer,
        town: "Arlington Heights",
        defaultCutNote: '1.5" thick on steaks, trimmed cleanly',
        reachBy: "call" as const,
      }
    : me;

  const meEmail = viewProfile?.email ?? "";

  useEffect(() => {
    if (!meEmail) return;
    let active = true;
    fetch(`/api/orders?email=${encodeURIComponent(meEmail)}`, { cache: "no-store" })
      .then((res) => (res.ok ? (res.json() as Promise<ShopOrder[]>) : []))
      .then((data) => {
        if (!active) return;
        setOrders(data);
        setLoadedEmail(meEmail);
      })
      .catch(() => {
        if (active) setLoadedEmail(meEmail);
      });
    return () => {
      active = false;
    };
  }, [meEmail]);

  const loading = Boolean(meEmail) && loadedEmail !== meEmail;
  const visibleOrders = meEmail && loadedEmail === meEmail ? orders : [];
  const activeOrders = visibleOrders.filter((o) => o.status !== "completed" && o.status !== "cancelled");
  const pastOrders = visibleOrders.filter((o) => o.status === "completed" || o.status === "cancelled");

  const name = nameDraft ?? viewProfile?.name ?? "";
  const phone = phoneDraft ?? viewProfile?.phone ?? "";
  const email = emailDraft ?? viewProfile?.email ?? "";
  const reachBy = reachDraft ?? viewProfile?.reachBy ?? "call";
  const defaultCutNote = cutNoteDraft ?? viewProfile?.defaultCutNote ?? "";
  const town = townDraft ?? viewProfile?.town ?? selectedTown.get() ?? "";
  const address = addressDraft ?? viewProfile?.address ?? "";
  const activeAvatar =
    avatarDraft ??
    resolveAvatarSrc({
      avatar: isGodAdminPreview ? (me?.avatar && me.avatar !== ADMIN_AVATAR.src ? me.avatar : viewProfile?.avatar) : viewProfile?.avatar,
      role: isGodAdminPreview ? "customer" : viewProfile?.role,
      email: viewProfile?.email,
    });

  function pickAvatar(src: string) {
    setAvatarDraft(src);
    if (me) {
      account.set({ ...me, avatar: src });
    }
    setSavedMsg("Updated your butcher profile portrait.");
  }

  function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!me) return;
    account.set({
      ...me,
      name: name.trim() || me.name,
      phone: phone.trim(),
      email: email.trim() || me.email,
      reachBy,
      defaultCutNote: defaultCutNote.trim(),
      town,
      address: address.trim(),
      avatar: activeAvatar,
    });
    if (town) selectedTown.set(town);
    setNameDraft(null);
    setPhoneDraft(null);
    setEmailDraft(null);
    setReachDraft(null);
    setCutNoteDraft(null);
    setTownDraft(null);
    setAddressDraft(null);
    setAvatarDraft(null);
    setSavedMsg("Saved your account details.");
  }

  function reorderOrder(order: ShopOrder) {
    for (const item of order.items) {
      for (let i = 0; i < Math.max(1, Math.round(item.qty)); i++) {
        addToCart({ id: item.id, name: item.name, option: item.option, unit: item.unit });
      }
    }
    setReorderedMsg(`Added all ${order.items.length} cuts from ${order.orderNumber} back to your order.`);
    cartOpen.set(true);
  }

  function reorderSingleLine(item: OrderLine, sourceEl: HTMLElement) {
    const isNew = addToCart({ id: item.id, name: item.name, option: item.option, unit: item.unit });
    flyToCart({ sourceEl, imageSrc: "/photos/steaks/bone-in-ribeye.jpg", arrivingLines: isNew ? 1 : 0 });
    setReorderedMsg(`Added ${item.name} back to your cart.`);
  }

  function openEditProfile() {
    setTab("profile");
    setSavedMsg("");
    document.getElementById("account-sections")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function signOut() {
    await accountService.signOut();
  }

  if (!me || !viewProfile) {
    return (
      <div className={s.page}>
        <div className={s.signedOut}>
          <p className={s.kicker}>Customer portal</p>
          <h1 className="display-xl">Your Thuringer Meats account</h1>
          <p className="body-l">
            Sign in to view your profile, track active pickup and delivery orders, and reorder past butcher orders in
            one click.
          </p>
          <div className={s.signedOutActions}>
            <button type="button" className="tm-btn tm-btn-primary" onClick={() => accountDialog.set("signin")}>
              Sign in / Sign up
            </button>
            <button type="button" className="tm-btn tm-btn-outline" onClick={() => accountDialog.set("signup")}>
              Create an account
            </button>
          </div>
        </div>
      </div>
    );
  }

  const displayName = viewProfile.name || viewProfile.email.split("@")[0];
  const firstName = displayName.split(/\s+/)[0].toUpperCase();
  const quote = deliveryQuote(town);

  function renderOrderCard(ord: ShopOrder, isPast: boolean) {
    const meta = ORDER_STATUS_META[ord.status];
    const activeStep = stepIndex(ord.status);
    const total = calcTicketTotal(ord.items);
    return (
      <article key={ord.id} className={s.orderCard} data-past={isPast || undefined}>
        <div className={s.orderTop}>
          <div>
            <div className={s.orderBadges}>
              <strong className={s.orderNum}>{ord.orderNumber}</strong>
              <span className={s.statusPill} data-tone={meta.tone}>{meta.label}</span>
              <span className={s.modePill}>{ord.mode === "delivery" ? "Local delivery" : "Counter pickup"}</span>
              {ord.bigOrder && <span className={s.bigPill}>Big order · {ord.guestCount}</span>}
            </div>
            <p className={s.orderWhen}>
              {ord.scheduledDate} · {ord.scheduledWindow}
              {ord.delivery ? ` · ${ord.delivery.town} (${ord.delivery.fee})` : ` · ${shop.street}`}
            </p>
          </div>
          <div className={s.orderRight}>
            {total > 0 ? (
              <div className={s.ticketTotal}>
                <span>Counter total</span>
                <strong>${total.toFixed(2)}</strong>
              </div>
            ) : (
              <span className={s.pendingWeight}>Weighed at pickup</span>
            )}
            {ord.items.length > 0 && (
              <button
                type="button"
                className={isPast ? s.reorderPrimaryBtn : s.reorderBtn}
                onClick={() => reorderOrder(ord)}
              >
                ↻ {isPast ? "Reorder this order" : "Reorder cuts"}
              </button>
            )}
          </div>
        </div>

        {!isPast && ord.status !== "cancelled" && (
          <ol className={s.tracker} aria-label="Order progress">
            {STEPS.map((st, idx) => (
              <li key={st.key} data-done={idx <= activeStep || undefined} data-current={idx === activeStep || undefined}>
                <span className={s.trackerDot}>{idx < activeStep ? "✓" : idx + 1}</span>
                <span>{st.label}</span>
              </li>
            ))}
          </ol>
        )}

        {ord.bigOrderSummary && (
          <p className={s.bigSummary}><strong>Big order list:</strong> {ord.bigOrderSummary}</p>
        )}

        {ord.items.length > 0 && (
          <ul className={s.items}>
            {ord.items.map((it, i) => (
              <li key={`${it.id}-${i}`}>
                <div>
                  <strong className={s.itemName}>{it.name}</strong>
                  {it.option && <span className={s.itemOpt}> · {it.option}</span>}
                  {it.note && <p className={s.itemNote}>Note: {it.note}</p>}
                </div>
                <div className={s.itemRightRow}>
                  <div className={s.itemRight}>
                    <span>{fmt(it.qty, it.unit)}</span>
                    {it.actualWeightLb ? <small>{it.actualWeightLb.toFixed(2)} lb weighed</small> : null}
                    {it.finalPrice ? <strong className={s.itemPrice}>${it.finalPrice.toFixed(2)}</strong> : null}
                  </div>
                  <button
                    type="button"
                    className={s.addAgainBtn}
                    onClick={(e) => reorderSingleLine(it, e.currentTarget)}
                  >
                    + Add again
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}

        {ord.butcherNote && <p className={s.orderNote}><strong>Butcher note:</strong> {ord.butcherNote}</p>}
      </article>
    );
  }

  return (
    <div className={s.page}>
      {me.emailVerified === false && <VerifyBanner email={me.email} />}
      {isGodAdminPreview && (
        <div className={s.godBanner} role="note">
          <span>
            ⚡ <strong>God Mode Customer Preview:</strong> Viewing sample customer <strong>Sarah Miller</strong> (
            <code>sarah@example.com</code>) while signed in as Admin.
          </span>
          <Link href="/admin">Back to Shop Admin →</Link>
        </div>
      )}

      {/* HOFHERR-STYLE 2-COLUMN PROFILE HERO */}
      <section className={s.profileHero} aria-label="User profile">
        {/* Left Medallion & Identity Pills */}
        <div className={s.medallionCol}>
          <div className={s.ringWrap}>
            <div className={s.avatarMedallion}>
              <Image src={activeAvatar} alt={`${displayName} portrait`} fill sizes="152px" />
            </div>
            <button
              type="button"
              className={s.editPencil}
              aria-label="Edit profile"
              title="Edit name, email & phone"
              onClick={openEditProfile}
            >
              ✎
            </button>
          </div>

          <h1 className={s.heroName}>{displayName.toUpperCase()}</h1>

          <div className={s.profileLinks}>
            <button type="button" onClick={openEditProfile}>EDIT</button>
            {me.role === "admin" && (
              <>
                <span aria-hidden="true">·</span>
                <Link href="/admin">ADMIN CONSOLE</Link>
              </>
            )}
            <span aria-hidden="true">·</span>
            <button type="button" onClick={signOut}>SIGN OUT</button>
          </div>

          <div className={s.contactPills}>
            <span className={s.contactPill}>{viewProfile.email}</span>
            {viewProfile.phone ? (
              <span className={s.contactPill}>{viewProfile.phone}</span>
            ) : (
              <button type="button" className={s.contactPillBtn} onClick={openEditProfile}>
                + Add phone number
              </button>
            )}
          </div>

          <div className={s.roleBadge}>
            {me.role === "admin"
              ? "👑 SHOP ADMIN · ARLINGTON HEIGHTS"
              : `★ BUTCHER MEMBER · ${visibleOrders.length} ${visibleOrders.length === 1 ? "ORDER" : "ORDERS"}`}
          </div>
        </div>

        {/* Right Welcome / Quick Actions Card */}
        <div className={s.welcomeCard}>
          <h2 className={s.welcomeTitle}>
            {visibleOrders.length > 0 ? `WELCOME BACK, ${firstName}` : `WELCOME TO THE COUNTER, ${firstName}`}
          </h2>
          <p className={s.welcomeLead}>
            {visibleOrders.length > 0
              ? `You have ${activeOrders.length} active ${activeOrders.length === 1 ? "order" : "orders"} and ${pastOrders.length} past ${pastOrders.length === 1 ? "order" : "orders"} on file at Thuringer Meats (${shop.street}). Reorder your favorite hand-cut steaks and homemade sausages in one click below.`
              : `You haven't placed your first order yet. Start with hand-cut USDA Prime steaks, homemade Smoked Thuringer sausage, or Mon–Thu local delivery around Arlington Heights — your live order tracker and 1-click past order reorder list will appear right here.`}
          </p>

          <div className={s.welcomeCtas}>
            <Link href="/order" className={s.ctaRed}>SHOP THE COUNTER</Link>
            <Link href="/delivery" className={s.ctaGold}>SCHEDULE DELIVERY</Link>
            {pastOrders.length > 0 && pastOrders[0].items.length > 0 && (
              <button
                type="button"
                className={s.ctaGhost}
                onClick={() => reorderOrder(pastOrders[0])}
              >
                ↻ REORDER LAST ({pastOrders[0].orderNumber})
              </button>
            )}
          </div>

          <div className={s.featureRow}>
            <div>
              <span>01 · HAND-CUT</span>
              <strong>Weighed on Our Scale</strong>
              <p>Custom cuts are trimmed to your exact thickness and weighed before pickup.</p>
            </div>
            <div>
              <span>02 · LIVE UPDATES</span>
              <strong>Block-to-Counter Tracker</strong>
              <p>Follow every ticket from Received to Cutting to Weighed &amp; Ready right here.</p>
            </div>
            <div>
              <span>03 · ONE-CLICK REORDER</span>
              <strong>Past Orders &amp; Saved Cuts</strong>
              <p>Reorder a full past order or tap any individual cut to send it straight to your cart.</p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION TABS */}
      <nav id="account-sections" className={s.tabs} aria-label="Account sections">
        <button type="button" aria-current={tab === "orders" ? "page" : undefined} onClick={() => { setTab("orders"); setSavedMsg(""); }}>
          Orders &amp; Past Reorders ({visibleOrders.length})
        </button>
        <button type="button" aria-current={tab === "delivery" ? "page" : undefined} onClick={() => { setTab("delivery"); setSavedMsg(""); }}>
          Saved Delivery Address
        </button>
      </nav>

      {reorderedMsg && (
        <div className={s.reorderToast} role="status">{reorderedMsg}</div>
      )}

      {tab === "orders" && (
        <section className={s.ordersList} aria-label="Order history">
          {loading ? (
            <p className={s.empty}>Loading your orders…</p>
          ) : visibleOrders.length === 0 ? (
            <div className={s.emptyBox}>
              <h2 className="heading">No orders yet for {viewProfile.email}</h2>
              <p>Browse our counter to start a pickup or local delivery order. Your active and past orders will appear here with 1-click reorder.</p>
              <div className={s.emptyBtns}>
                <Link href="/order" className="tm-btn tm-btn-primary">Browse the counter →</Link>
              </div>
            </div>
          ) : (
            <>
              {activeOrders.length > 0 && (
                <div className={s.orderGroup}>
                  <div className={s.groupHead}>
                    <h2 className="display-m">Active Orders ({activeOrders.length})</h2>
                    <span>Live progress from our Arlington Heights counter</span>
                  </div>
                  {activeOrders.map((ord) => renderOrderCard(ord, false))}
                </div>
              )}

              {pastOrders.length > 0 && (
                <div className={s.orderGroup}>
                  <div className={s.groupHead}>
                    <h2 className="display-m">Past Orders · Reorder Anytime ({pastOrders.length})</h2>
                    <span>Tap Reorder to fill your cart with the exact cuts from any past visit</span>
                  </div>
                  {pastOrders.map((ord) => renderOrderCard(ord, true))}
                </div>
              )}
            </>
          )}
        </section>
      )}

      {tab === "profile" && (
        <form className={s.panel} onSubmit={saveProfile}>
          <h2 className="heading">Profile &amp; default cut preferences</h2>
          <p className={s.panelSub}>Choose your Thuringer Meats butcher portrait and update your contact info.</p>

          <div className={s.avatarPickerBlock}>
            <span className={s.avatarPickerLabel}>Choose your default profile portrait</span>
            <div className={s.avatarGrid}>
              {(me.role === "admin" ? [...CUSTOMER_AVATARS, ADMIN_AVATAR] : CUSTOMER_AVATARS).map((av) => {
                const selected = activeAvatar === av.src;
                return (
                  <button
                    key={av.id}
                    type="button"
                    className={s.avatarOption}
                    data-active={selected || undefined}
                    onClick={() => pickAvatar(av.src)}
                  >
                    <span className={s.avatarOptThumb}>
                      <Image src={av.src} alt={av.name} fill sizes="76px" />
                    </span>
                    <strong>{av.name}</strong>
                    <small>{av.subtitle}</small>
                  </button>
                );
              })}
            </div>
          </div>

          <div className={s.formGrid}>
            <label className={s.field}>
              Full name
              <input value={name} onChange={(e) => { setNameDraft(e.target.value); setSavedMsg(""); }} required />
            </label>
            <label className={s.field}>
              Phone number
              <input type="tel" value={phone} placeholder="(847) 555-0142" onChange={(e) => { setPhoneDraft(e.target.value); setSavedMsg(""); }} />
            </label>
            <label className={s.field}>
              Email address
              <input type="email" value={email} onChange={(e) => { setEmailDraft(e.target.value); setSavedMsg(""); }} required />
            </label>
            <label className={s.field}>
              Preferred contact
              <select value={reachBy} onChange={(e) => { setReachDraft(e.target.value === "email" ? "email" : "call"); setSavedMsg(""); }}>
                <option value="call">Phone call</option>
                <option value="email">Email</option>
              </select>
            </label>
            <label className={`${s.field} ${s.fieldFull}`}>
              Default butcher cut notes
              <textarea
                rows={3}
                placeholder='e.g. 1.5" thick steaks, trimmed, vacuum-sealed individually'
                value={defaultCutNote}
                onChange={(e) => { setCutNoteDraft(e.target.value); setSavedMsg(""); }}
              />
            </label>
          </div>
          <div className={s.panelFoot}>
            <button type="submit" className="tm-btn tm-btn-primary">Save profile</button>
            {savedMsg && <span className={s.savedMsg} role="status">{savedMsg}</span>}
          </div>
        </form>
      )}

      {tab === "delivery" && (
        <form className={s.panel} onSubmit={saveProfile}>
          <h2 className="heading">Saved local delivery address</h2>
          <p className={s.panelSub}>Local delivery runs Monday–Thursday with at least 1 day notice.</p>
          <div className={s.formGrid}>
            <label className={s.field}>
              Town
              <select value={town} onChange={(e) => { setTownDraft(e.target.value); setSavedMsg(""); }}>
                <option value="">Choose your town</option>
                {allTowns.map((t) => <option key={t.town} value={t.town}>{t.town}</option>)}
              </select>
            </label>
            <label className={s.field}>
              Street address
              <input value={address} placeholder="123 Main St" onChange={(e) => { setAddressDraft(e.target.value); setSavedMsg(""); }} />
            </label>
          </div>
          {quote.zone && (
            <p className={s.zoneNote}>
              <strong>{town} ({quote.zone.miles}):</strong> {quote.fee} delivery · ${quote.minimum} minimum before tax.
            </p>
          )}
          <div className={s.panelFoot}>
            <button type="submit" className="tm-btn tm-btn-primary">Save address</button>
            {savedMsg && <span className={s.savedMsg} role="status">{savedMsg}</span>}
          </div>
        </form>
      )}
    </div>
  );
}
