"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { CounterPickupPanel } from "@/components/admin/CounterPickupPanel";
import { GoogleSeoPanel } from "@/components/admin/GoogleSeoPanel";
import { InventoryManagerClient } from "@/components/admin/InventoryManagerClient";
import { ProductIdentityHub } from "@/components/admin/ProductIdentityHub";
import { SafetyAlertsPanel } from "@/components/admin/SafetyAlertsPanel";
import { SmsTemplatesPanel } from "@/components/admin/SmsTemplatesPanel";
import { StaffManagerPanel } from "@/components/admin/StaffManagerPanel";
import { SubscribersHubPanel } from "@/components/admin/SubscribersHubPanel";
import { TransactionalEmailsPanel } from "@/components/admin/TransactionalEmailsPanel";
import { WalkInPosPanel } from "@/components/admin/WalkInPosPanel";
import { fmt } from "@/lib/cart";
import { calcTicketTotal, ORDER_STATUS_META, type OrderLine, type OrderStatus, type ShopOrder } from "@/lib/orders";
import s from "./admin.module.css";

export type AdminTab =
  | "counter"
  | "walkin"
  | "orders"
  | "deliveries"
  | "closeout"
  | "customers"
  | "restock"
  | "staff"
  | "safety"
  | "subscribers"
  | "emails"
  | "sms"
  | "print"
  | "identity"
  | "seo"
  | "inventory";

type QueueFilter = "all" | "active" | "pickup" | "delivery" | "big" | "ready" | "completed";

type OverviewData = {
  staff: { id: string; name: string; username: string; email: string | null; role: string; active: boolean; createdAt: string }[];
  customers: {
    id: string;
    name: string | null;
    email: string;
    phone: string | null;
    address: string | null;
    favoriteCut: string | null;
    emailVerified: boolean;
    newsletter: boolean;
    loyaltyStamps: number;
    loyaltyRewards: number;
  }[];
  audit: { id: number; staffName: string; role: string; action: string; target: string | null; createdAt: string }[];
  restock: {
    id: string;
    email: string | null;
    productId: string;
    productName?: string;
    customerName?: string;
    phone?: string;
    note?: string;
    status: string;
    createdAt: string;
  }[];
  subscribers: { email: string; source: string | null; unsubscribedAt: string | null; createdAt: string }[];
  messages: { id: number; channel: string; to: string; subject: string | null; status: string; createdAt: string }[];
};

const NAV_ITEMS: { id: AdminTab; icon: string; label: string; group: "orders" | "admin" }[] = [
  // Workspace 1: Orders & Pickup Counter (people ordering or picking up an order)
  { id: "counter", icon: "⚖️", label: "Pickup & Pay Counter", group: "orders" },
  { id: "walkin", icon: "🧾", label: "Walk-In / Phone POS", group: "orders" },
  { id: "orders", icon: "📋", label: "Live Orders & Queue", group: "orders" },
  { id: "deliveries", icon: "🚐", label: "Delivery Van Schedule", group: "orders" },
  { id: "customers", icon: "👥", label: "Customers", group: "orders" },
  { id: "restock", icon: "🔔", label: "Restock Requests", group: "orders" },
  // Workspace 2: Admin Tools (back-office management, inventory, SEO, comms, staff)
  { id: "inventory", icon: "📦", label: "Inventory Manager", group: "admin" },
  { id: "closeout", icon: "💰", label: "Close-Out & Tax", group: "admin" },
  { id: "seo", icon: "🔍", label: "Google SEO & SERP", group: "admin" },
  { id: "staff", icon: "🛡️", label: "Staff & Audit", group: "admin" },
  { id: "safety", icon: "🚨", label: "Safety & Alerts", group: "admin" },
  { id: "subscribers", icon: "✉️", label: "Subscribers & Segments", group: "admin" },
  { id: "emails", icon: "📧", label: "Transactional Emails", group: "admin" },
  { id: "sms", icon: "💬", label: "Order SMS Templates", group: "admin" },
  { id: "print", icon: "🖨️", label: "Print & Sizes", group: "admin" },
  { id: "identity", icon: "🏷️", label: "Product Identity", group: "admin" },
];

const STATUS_BUTTONS: OrderStatus[] = ["new", "cutting", "ready", "completed", "cancelled"];

const PRINT_TEMPLATES = [
  { id: "seal", name: '2" Round Butcher Seal', spec: "2.0 in × 2.0 in · 300 DPI · Die-cut circle", src: "/engravings/seal-hog.jpg" },
  { id: "label", name: '3" × 2" Counter Scale Label', spec: "3.0 in × 2.0 in · Thermal / Press · Blank weight band", src: "/engravings/label-steer.jpg" },
  { id: "sleeve", name: "Parcel Wrap Band / Sleeve", spec: "12 in × 2 in · Seamless left-to-right repeat", src: "/engravings/sleeve-band.jpg" },
  { id: "paper", name: "House Butcher Paper Roll", spec: "18 in repeat tile · Ink #0a0a0a on Cream #f2ece0", src: "/engravings/paper-mixed.jpg" },
];

function validTab(t?: string): AdminTab {
  return NAV_ITEMS.some((n) => n.id === t) ? (t as AdminTab) : "counter";
}

export function AdminClient({ initialTab }: { initialTab?: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tab = validTab(searchParams.get("tab") ?? initialTab);
  const [orders, setOrders] = useState<ShopOrder[]>([]);
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<QueueFilter>("all");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string>("");
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");

  // Restock UI state
  const [filledRestock, setFilledRestock] = useState<Record<string, boolean>>({});

  async function markRestockFilled(id: string) {
    setFilledRestock((p) => ({ ...p, [id]: true }));
    try {
      const res = await fetch("/api/restock", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status: "filled" }),
      });
      if (res.ok) {
        setToast("Marked restocked & logged back-in-stock customer alert.");
        await refreshAll();
      }
    } catch {
      // keep optimistic state
    }
  }

  const [lastOrderTab, setLastOrderTab] = useState<AdminTab>("counter");
  const [lastAdminTab, setLastAdminTab] = useState<AdminTab>("inventory");

  const selectTab = (next: AdminTab) => {
    const item = NAV_ITEMS.find((n) => n.id === next);
    if (item?.group === "orders") setLastOrderTab(next);
    if (item?.group === "admin") setLastAdminTab(next);
    router.replace(`/admin?tab=${next}`, { scroll: false });
  };

  const refreshAll = useCallback(async () => {
    setLoading(true);
    try {
      const [ordRes, ovRes] = await Promise.all([
        fetch("/api/orders", { cache: "no-store" }),
        fetch("/api/admin/overview", { cache: "no-store" }),
      ]);
      if (ordRes.ok) {
        const data = (await ordRes.json()) as ShopOrder[];
        setOrders(data);
        setSelectedId((prev) => (prev && data.some((o) => o.id === prev) ? prev : data[0]?.id ?? ""));
      }
      if (ovRes.ok) {
        setOverview((await ovRes.json()) as OverviewData);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/orders", { cache: "no-store" }).then((r) => (r.ok ? (r.json() as Promise<ShopOrder[]>) : [])),
      fetch("/api/admin/overview", { cache: "no-store" }).then((r) => (r.ok ? (r.json() as Promise<OverviewData>) : null)),
    ])
      .then(([ordData, ovData]) => {
        if (!active) return;
        setOrders(ordData);
        setSelectedId((prev) => (prev && ordData.some((o) => o.id === prev) ? prev : ordData[0]?.id ?? ""));
        if (ovData) setOverview(ovData);
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const selected = useMemo(
    () => orders.find((o) => o.id === selectedId) ?? orders[0] ?? null,
    [orders, selectedId],
  );

  const filteredOrders = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((o) => {
      if (filter === "active" && (o.status === "completed" || o.status === "cancelled")) return false;
      if (filter === "pickup" && o.mode !== "pickup") return false;
      if (filter === "delivery" && o.mode !== "delivery") return false;
      if (filter === "big" && !o.bigOrder) return false;
      if (filter === "ready" && o.status !== "ready") return false;
      if (filter === "completed" && o.status !== "completed") return false;
      if (!q) return true;
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.customer.name.toLowerCase().includes(q) ||
        o.customer.phone.toLowerCase().includes(q) ||
        o.customer.email.toLowerCase().includes(q) ||
        o.items.some((i) => i.name.toLowerCase().includes(q))
      );
    });
  }, [orders, filter, query]);

  async function patchOrder(
    id: string,
    patch: { status?: OrderStatus; items?: OrderLine[]; staffNote?: string; customerNotified?: boolean },
    message: string,
  ) {
    setSaving(true);
    setToast("");
    try {
      const res = await fetch("/api/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...patch }),
      });
      if (!res.ok) throw new Error();
      const updated = (await res.json()) as ShopOrder;
      setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
      setToast(message);
    } catch {
      setToast("Could not save update.");
    } finally {
      setSaving(false);
    }
  }

  const kpis = useMemo(() => {
    const active = orders.filter((o) => o.status !== "completed" && o.status !== "cancelled");
    const weighedSales = orders.reduce((sum, o) => sum + calcTicketTotal(o.items), 0);
    return {
      active: active.length,
      needsCutting: orders.filter((o) => o.status === "new" || o.status === "cutting").length,
      ready: orders.filter((o) => o.status === "ready").length,
      big: active.filter((o) => o.bigOrder).length,
      deliveries: active.filter((o) => o.mode === "delivery").length,
      weighedSales,
    };
  }, [orders]);

  const deliveries = useMemo(
    () => orders.filter((o) => o.mode === "delivery" && o.status !== "cancelled"),
    [orders],
  );

  const mergedCustomers = useMemo(() => {
    const map = new Map<
      string,
      {
        name: string;
        email: string;
        phone: string;
        orderCount: number;
        lastDate: string;
        bigCount: number;
        stamps: number;
        verified: boolean;
        newsletter: boolean;
      }
    >();
    for (const c of overview?.customers ?? []) {
      const key = c.email.toLowerCase();
      map.set(key, {
        name: c.name || c.email.split("@")[0],
        email: c.email,
        phone: c.phone || "—",
        orderCount: 0,
        lastDate: "—",
        bigCount: 0,
        stamps: c.loyaltyStamps,
        verified: c.emailVerified,
        newsletter: c.newsletter,
      });
    }
    for (const o of orders) {
      const key = (o.customer.email || o.customer.phone || o.customer.name).toLowerCase();
      const existing = map.get(key);
      if (existing) {
        existing.orderCount += 1;
        if (o.bigOrder) existing.bigCount += 1;
        if (existing.lastDate === "—") existing.lastDate = o.scheduledDate;
      } else {
        map.set(key, {
          name: o.customer.name,
          email: o.customer.email,
          phone: o.customer.phone,
          orderCount: 1,
          lastDate: o.scheduledDate,
          bigCount: o.bigOrder ? 1 : 0,
          stamps: 0,
          verified: false,
          newsletter: false,
        });
      }
    }
    return Array.from(map.values());
  }, [orders, overview]);

  // Sample + DB restock list
  const restockList = useMemo(() => {
    if (overview?.restock && overview.restock.length > 0) return overview.restock;
    return [
      { id: "rs-1", email: "sarah@example.com", productId: "steaks-bone-in-ribeye-cowboy-cut", status: "pending", createdAt: "2026-12-21T13:10:00Z" },
      { id: "rs-2", email: "mike.k@example.com", productId: "roasts-turduckens-boneless", status: "pending", createdAt: "2026-12-20T18:45:00Z" },
      { id: "rs-3", email: "david.patel@example.com", productId: "sausages-smoked-thuringer", status: "pending", createdAt: "2026-12-19T15:20:00Z" },
    ];
  }, [overview]);

  const activeNav = NAV_ITEMS.find((n) => n.id === tab) ?? NAV_ITEMS[0];
  const workspace: "orders" | "admin" = activeNav.group;
  const sidebarItems = NAV_ITEMS.filter((i) => i.group === workspace);

  return (
    <div className={s.pageWrap}>
      {/* TOP 2-TAB WORKSPACE BAR: (1) Orders & Pickup Counter  |  (2) Admin Tools */}
      <div className={s.workspaceBar} role="tablist" aria-label="Admin workspace mode">
        <div className={s.workspaceTabs}>
          <button
            type="button"
            role="tab"
            aria-selected={workspace === "orders"}
            className={s.workspaceTab}
            data-active={workspace === "orders" || undefined}
            onClick={() => selectTab(workspace === "orders" ? tab : lastOrderTab)}
          >
            <span className={s.wsDot} aria-hidden="true" />
            <span>🧾 Orders &amp; Pickup Counter</span>
            {kpis.active > 0 && <em className={s.wsBadge}>{kpis.active}</em>}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={workspace === "admin"}
            className={s.workspaceTab}
            data-active={workspace === "admin" || undefined}
            onClick={() => selectTab(workspace === "admin" ? tab : lastAdminTab)}
          >
            <span>🛠️ Admin Tools</span>
          </button>
        </div>

        <div className={s.workspaceRight}>
          <button type="button" className={s.ghostBtnSm} onClick={() => void refreshAll()}>
            ↻ Refresh
          </button>
          <Link href="/account" className={s.ghostBtnSm}>Customer Portal →</Link>
          <Link href="/order" className="tm-btn tm-btn-primary">Live counter</Link>
        </div>
      </div>

      <div className={s.shell}>
        {/* Horizontal Sub-Navigation Bar (full-width so the workspace below uses 100% column width) */}
        <aside className={s.sidebar} aria-label={workspace === "orders" ? "Orders and Pickup Navigation" : "Admin Tools Navigation"}>
          <div className={s.sideTopRow}>
            <div className={s.sideHead}>
              <p className={s.sideTitle}>
                {workspace === "orders" ? "Orders & Pickup" : "Admin Tools"}
              </p>
              <code className={s.sidePath}>/admin?tab={tab}</code>
            </div>
            <div className={s.sideFoot}>
              {workspace === "orders" ? (
                <button type="button" className={s.sideSwitchLink} onClick={() => selectTab(lastAdminTab)}>
                  Switch to Admin Tools →
                </button>
              ) : (
                <button type="button" className={s.sideSwitchLink} onClick={() => selectTab(lastOrderTab)}>
                  ← Back to Orders &amp; Pickup
                </button>
              )}
              <Link href="/checkout-details#deposit">Deposit &amp; Tax Guide →</Link>
              <Link href="/dev/outbox">Dev Email Outbox →</Link>
              <Link href="/engravings">Wood Engravings →</Link>
            </div>
          </div>

          <nav className={s.sideNav}>
            <span className={s.sideGroupLabel}>
              {workspace === "orders" ? "Counter & Customer Pickups:" : "Back-Office & Store Admin:"}
            </span>
            {sidebarItems.map((item) => (
              <button
                key={item.id}
                type="button"
                className={s.sideBtn}
                aria-current={tab === item.id ? "page" : undefined}
                onClick={() => selectTab(item.id)}
              >
                <span className={s.sideIcon} aria-hidden="true">{item.icon}</span>
                <span>{item.label}</span>
                {item.id === "orders" && kpis.active > 0 && <em className={s.sideCount}>{kpis.active}</em>}
                {item.id === "counter" && kpis.ready > 0 && <em className={s.sideCount}>{kpis.ready}</em>}
                {item.id === "restock" && restockList.length > 0 && <em className={s.sideCount}>{restockList.length}</em>}
              </button>
            ))}
          </nav>
        </aside>

        {/* Main Operations Area */}
        <div className={s.main}>
          <header className={s.header}>
            <div>
              <p className={s.kicker}>
                Thuringer Meats · {workspace === "orders" ? "Orders & Pickup Counter" : "Admin Tools"}
              </p>
              <h1 className="display-l">{activeNav.icon} {activeNav.label}</h1>
            </div>
          </header>

          {/* KPI Row (shown for Orders & Pickup workspace) */}
          {workspace === "orders" && (
            <div className={s.kpis}>
              <div className={s.kpiCard}>
                <span>Active queue</span>
                <strong>{kpis.active}</strong>
              </div>
              <div className={s.kpiCard}>
                <span>Needs cutting</span>
                <strong>{kpis.needsCutting}</strong>
              </div>
              <div className={s.kpiCard}>
                <span>Weighed &amp; ready</span>
                <strong className={s.kpiGreen}>{kpis.ready}</strong>
              </div>
              <div className={s.kpiCard}>
                <span>Big orders / events</span>
                <strong>{kpis.big}</strong>
              </div>
              <div className={s.kpiCard}>
                <span>Weighed ticket total</span>
                <strong>${kpis.weighedSales.toFixed(2)}</strong>
              </div>
            </div>
          )}

        {/* 1. PICKUP & PAY COUNTER (Hofherr Split Queue + Barcode Weigh + Add Items) */}
        {tab === "counter" && (
          <section className={s.sectionBlock} aria-label="Pickup and pay counter">
            <CounterPickupPanel
              orders={orders}
              saving={saving}
              onPatch={patchOrder}
              onOpenWalkIn={() => selectTab("walkin")}
            />
          </section>
        )}

        {/* 1B. WALK-IN / PHONE POS */}
        {tab === "walkin" && (
          <section className={s.sectionBlock} aria-label="Walk-in and phone order POS">
            <WalkInPosPanel
              onCreated={(created) => {
                setOrders((prev) => [created, ...prev]);
                setSelectedId(created.id);
              }}
            />
          </section>
        )}

        {/* 2. LIVE ORDERS & QUEUE */}
        {tab === "orders" && (
          <div className={s.queueLayout}>
            <section className={s.queueCol} aria-label="Order queue">
              <input
                type="search"
                className={s.search}
                placeholder="Search order #, name, phone, or cut…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <div className={s.filters}>
                {(
                  [
                    ["all", "All"],
                    ["active", "Active"],
                    ["pickup", "Pickup"],
                    ["delivery", "Delivery"],
                    ["big", "Big orders"],
                    ["ready", "Ready"],
                    ["completed", "Completed"],
                  ] as [QueueFilter, string][]
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    data-active={filter === key || undefined}
                    onClick={() => setFilter(key)}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {loading ? (
                <p className={s.muted}>Loading butcher queue…</p>
              ) : filteredOrders.length === 0 ? (
                <p className={s.muted}>No orders match this filter.</p>
              ) : (
                <ul className={s.orderList}>
                  {filteredOrders.map((o) => {
                    const meta = ORDER_STATUS_META[o.status];
                    const active = selected?.id === o.id;
                    return (
                      <li key={o.id}>
                        <button
                          type="button"
                          className={s.queueItem}
                          data-active={active || undefined}
                          onClick={() => setSelectedId(o.id)}
                        >
                          <div className={s.queueItemTop}>
                            <strong>{o.orderNumber}</strong>
                            <span className={s.pill} data-tone={meta.tone}>{meta.label}</span>
                          </div>
                          <p className={s.queueCustomer}>{o.customer.name}</p>
                          <p className={s.queueMeta}>
                            {o.mode === "delivery" ? `Delivery · ${o.delivery?.town ?? ""}` : "Pickup"} · {o.scheduledDate} · {o.scheduledWindow}
                          </p>
                          <div className={s.queueTags}>
                            <span>{o.items.length} {o.items.length === 1 ? "cut" : "cuts"}</span>
                            {o.bigOrder && <span className={s.bigTag}>★ Big order</span>}
                            {o.customerNotified && <span className={s.notifiedTag}>✓ Notified</span>}
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            <section className={s.ticketCol} aria-label="Selected order ticket">
              {!selected ? (
                <div className={s.ticketEmpty}>Select an order on the left to cut, weigh, and update its status.</div>
              ) : (
                <TicketEditor
                  key={selected.id}
                  order={selected}
                  saving={saving}
                  toast={toast}
                  onClearToast={() => setToast("")}
                  onPatch={patchOrder}
                />
              )}
            </section>
          </div>
        )}

        {/* 3. DELIVERY VAN SCHEDULE */}
        {tab === "deliveries" && (
          <section className={s.sectionBlock} aria-label="Delivery schedule">
            {deliveries.length === 0 ? (
              <p className={s.muted}>No scheduled deliveries right now.</p>
            ) : (
              <div className={s.deliveryGrid}>
                {deliveries.map((o) => (
                  <article key={o.id} className={s.deliveryCard}>
                    <div className={s.queueItemTop}>
                      <strong>{o.orderNumber} · {o.delivery?.town}</strong>
                      <span className={s.pill} data-tone={ORDER_STATUS_META[o.status].tone}>
                        {ORDER_STATUS_META[o.status].label}
                      </span>
                    </div>
                    <p className={s.deliveryWhen}>{o.scheduledDate} · {o.scheduledWindow} · Fee: {o.delivery?.fee}</p>
                    <p><strong>{o.customer.name}</strong> · <a href={`tel:${o.customer.phone.replace(/\D/g, "")}`}>{o.customer.phone}</a></p>
                    <p className={s.muted}>{o.delivery?.address}</p>
                    {o.delivery?.driverNotes && <p className={s.driverNote}>Driver: {o.delivery.driverNotes}</p>}
                    <button
                      type="button"
                      className={s.linkBtn}
                      onClick={() => { setSelectedId(o.id); selectTab("orders"); }}
                    >
                      Open butcher ticket →
                    </button>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {/* 4. CLOSE-OUT & TAX */}
        {tab === "closeout" && (
          <section className={s.sectionBlock} aria-label="Close-Out and Tax">
            <div className={s.detailGrid}>
              <div className={s.panelCard}>
                <span className={s.label}>End-of-Day Sales Summary</span>
                <dl className={s.taxList}>
                  <div><dt>Total orders in queue</dt><dd>{orders.length}</dd></div>
                  <div><dt>Completed / picked up</dt><dd>{orders.filter((o) => o.status === "completed").length}</dd></div>
                  <div><dt>Gross weighed subtotal</dt><dd>${kpis.weighedSales.toFixed(2)}</dd></div>
                  <div><dt>Est. Illinois grocery tax (2.25%)</dt><dd>${(kpis.weighedSales * 0.0225).toFixed(2)}</dd></div>
                  <div className={s.taxTotal}><dt>Estimated gross with tax</dt><dd>${(kpis.weighedSales * 1.0225).toFixed(2)}</dd></div>
                </dl>
              </div>
              <div className={s.panelCard}>
                <span className={s.label}>Fulfillment Mix &amp; Export</span>
                <dl className={s.taxList}>
                  <div><dt>Counter pickup orders</dt><dd>{orders.filter((o) => o.mode === "pickup").length}</dd></div>
                  <div><dt>Local delivery orders</dt><dd>{orders.filter((o) => o.mode === "delivery").length}</dd></div>
                  <div><dt>Big / event orders</dt><dd>{orders.filter((o) => o.bigOrder).length}</dd></div>
                  <div><dt>Average weighed ticket</dt><dd>${orders.length ? (kpis.weighedSales / orders.length).toFixed(2) : "0.00"}</dd></div>
                </dl>
                <button
                  type="button"
                  className="tm-btn tm-btn-primary"
                  style={{ marginTop: 12 }}
                  onClick={() => window.print()}
                >
                  Print Close-Out Sheet
                </button>
              </div>
            </div>
          </section>
        )}

        {/* 5. STAFF & AUDIT */}
        {tab === "staff" && (
          <section className={s.sectionBlock} aria-label="Staff and Audit">
            <StaffManagerPanel
              staff={overview?.staff ?? []}
              onChanged={refreshAll}
            />

            <div className={s.panelCard}>
              <span className={s.label}>Staff Audit Log ({overview?.audit.length ?? 0} entries)</span>
              {!overview?.audit.length ? (
                <p className={s.muted}>No audit entries recorded yet. Counter PIN unlocks, status updates, and staff logins will appear here automatically.</p>
              ) : (
                <div className={s.tableWrap}>
                  <table className={s.table}>
                    <thead>
                      <tr><th>Staff</th><th>Role</th><th>Action</th><th>Target</th><th>When</th></tr>
                    </thead>
                    <tbody>
                      {overview.audit.map((ev) => (
                        <tr key={ev.id}>
                          <td><strong>{ev.staffName}</strong></td>
                          <td>{ev.role}</td>
                          <td><code>{ev.action}</code></td>
                          <td>{ev.target || "—"}</td>
                          <td>{new Date(ev.createdAt).toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        )}

        {/* 6. CUSTOMERS */}
        {tab === "customers" && (
          <section className={s.sectionBlock} aria-label="Customers directory">
            <div className={s.tableWrap}>
              <table className={s.table}>
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Phone</th>
                    <th>Email</th>
                    <th>Orders</th>
                    <th>Stamps</th>
                    <th>Last scheduled</th>
                  </tr>
                </thead>
                <tbody>
                  {mergedCustomers.map((c) => (
                    <tr key={`${c.email}-${c.phone}`}>
                      <td>
                        <strong className={s.productName}>{c.name}</strong>
                        {c.bigCount > 0 && <span className={s.bigInline}> · Big order</span>}
                        {c.verified && <span className={s.verifiedInline}> · ✓ Verified</span>}
                      </td>
                      <td>{c.phone !== "—" ? <a href={`tel:${c.phone.replace(/\D/g, "")}`}>{c.phone}</a> : "—"}</td>
                      <td>{c.email || "—"}</td>
                      <td>{c.orderCount}</td>
                      <td>{c.stamps}</td>
                      <td>{c.lastDate}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* 7. RESTOCK REQUESTS */}
        {tab === "restock" && (
          <section className={s.sectionBlock} aria-label="Restock requests">
            <p className={s.muted}>
              Customers who clicked &ldquo;Please Restock&rdquo; on <Link href="/order" className={s.inlineGold}>/order</Link> waiting for a seasonal or out-of-stock cut to return to the counter.
            </p>
            <div className={s.tableWrap}>
              <table className={s.table}>
                <thead>
                  <tr>
                    <th>Cut / Product</th>
                    <th>Customer</th>
                    <th>Contact</th>
                    <th>Note</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {restockList.map((r) => {
                    const done = r.status === "filled" || Boolean(filledRestock[r.id]);
                    return (
                      <tr key={r.id}>
                        <td>
                          <strong className={s.productName}>{r.productName || r.productId}</strong>
                        </td>
                        <td>{r.customerName || "Shopper"}</td>
                        <td>
                          {r.email || "—"}
                          {r.phone ? <div style={{ fontSize: 12, opacity: 0.75 }}>{r.phone}</div> : null}
                        </td>
                        <td style={{ maxWidth: 260, fontSize: 13 }}>{r.note || "—"}</td>
                        <td><span className={s.pill} data-tone={done ? "green" : "gold"}>{done ? "Notified" : "Pending"}</span></td>
                        <td>
                          <button
                            type="button"
                            className={s.ghostBtnSm}
                            disabled={done}
                            onClick={() => void markRestockFilled(r.id)}
                          >
                            {done ? "✓ Notified" : "Mark Restocked & Notify"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* 8. SUBSCRIBERS & SEGMENTS (Hofherr-style Subscribers, Order Segments & Campaign Builder) */}
        {tab === "subscribers" && (
          <section className={s.sectionBlock} aria-label="Subscribers and segments">
            <SubscribersHubPanel />
          </section>
        )}

        {/* 9. PRINT & SIZES */}
        {tab === "print" && (
          <section className={s.sectionBlock} aria-label="Print and sizes">
            <p className={s.muted}>Print-ready Victorian wood-engraving packaging masters &amp; butcher counter formats. <Link href="/engravings" className={s.inlineGold}>Open full Engraving Library →</Link></p>
            <div className={s.printGrid}>
              {PRINT_TEMPLATES.map((tpl) => (
                <article key={tpl.id} className={s.printCard}>
                  <div className={s.printMedia}>
                    <Image src={tpl.src} alt={tpl.name} fill sizes="340px" />
                  </div>
                  <div className={s.printBody}>
                    <strong className={s.productName}>{tpl.name}</strong>
                    <p className={s.muted}>{tpl.spec}</p>
                    <div className={s.printActions}>
                      <a href={tpl.src} target="_blank" rel="noreferrer">Open Master</a>
                      <a href={tpl.src} download={`${tpl.id}.jpg`}>Download</a>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* 10. PRODUCT IDENTITY (Hofherr-grade Brand, Packaging & Print Hub) */}
        {tab === "identity" && (
          <section className={s.sectionBlock} aria-label="Product identity">
            <ProductIdentityHub />
          </section>
        )}

        {/* 11. GOOGLE SEO (Hofherr-grade Live Editor + SERP Simulator + JSON-LD @graph) */}
        {tab === "seo" && (
          <section className={s.sectionBlock} aria-label="Google SEO Editor and SERP Preview">
            <GoogleSeoPanel />
          </section>
        )}

        {/* 11B. SAFETY & ALERTS */}
        {tab === "safety" && (
          <section className={s.sectionBlock} aria-label="Safety and live alerts">
            <SafetyAlertsPanel onOpenStaff={() => selectTab("staff")} />
          </section>
        )}

        {/* 11C. TRANSACTIONAL EMAILS */}
        {tab === "emails" && (
          <section className={s.sectionBlock} aria-label="Transactional email templates">
            <TransactionalEmailsPanel />
          </section>
        )}

        {/* 11D. SMS TEMPLATES */}
        {tab === "sms" && (
          <section className={s.sectionBlock} aria-label="Automated SMS templates">
            <SmsTemplatesPanel />
          </section>
        )}

        {/* 12. INVENTORY */}
        {tab === "inventory" && (
          <section className={s.sectionBlock} aria-label="Inventory">
            <InventoryManagerClient />
          </section>
        )}
        </div>
      </div>
    </div>
  );
}

function TicketEditor({
  order,
  saving,
  toast,
  onClearToast,
  onPatch,
}: {
  order: ShopOrder;
  saving: boolean;
  toast: string;
  onClearToast: () => void;
  onPatch: (
    id: string,
    patch: { status?: OrderStatus; items?: OrderLine[]; staffNote?: string; customerNotified?: boolean },
    message: string,
  ) => Promise<void>;
}) {
  const [draftItems, setDraftItems] = useState<OrderLine[]>(() => order.items.map((it) => ({ ...it })));
  const [draftStaffNote, setDraftStaffNote] = useState(order.staffNote);
  const [draftNotified, setDraftNotified] = useState(order.customerNotified);

  const draftTotal = calcTicketTotal(draftItems);

  function updateLineField(index: number, field: "actualWeightLb" | "finalPrice", raw: string) {
    const num = raw === "" ? undefined : Number(raw);
    setDraftItems((prev) =>
      prev.map((it, idx) => (idx === index ? { ...it, [field]: Number.isFinite(num) ? num : undefined } : it)),
    );
    onClearToast();
  }

  return (
    <div className={s.ticket}>
      <div className={s.ticketHead}>
        <div>
          <div className={s.ticketTitleRow}>
            <h2 className="display-m">{order.orderNumber}</h2>
            <span className={s.pill} data-tone={ORDER_STATUS_META[order.status].tone}>
              {ORDER_STATUS_META[order.status].label}
            </span>
            {order.bigOrder && <span className={s.bigTag}>★ Big order · {order.guestCount}</span>}
          </div>
          <p className={s.ticketSub}>
            {order.mode === "delivery" ? "Local Delivery" : "Counter Pickup"} · {order.scheduledDate} · {order.scheduledWindow}
          </p>
        </div>
        <button type="button" className={s.ghostBtn} onClick={() => window.print()}>
          Print ticket
        </button>
      </div>

      <div className={s.statusBar}>
        <span className={s.label}>Update status</span>
        <div className={s.statusBtns}>
          {STATUS_BUTTONS.map((st) => (
            <button
              key={st}
              type="button"
              disabled={saving}
              data-active={order.status === st || undefined}
              onClick={() =>
                void onPatch(order.id, { status: st }, `Status set to "${ORDER_STATUS_META[st].label}".`)
              }
            >
              {ORDER_STATUS_META[st].label}
            </button>
          ))}
        </div>
      </div>

      <div className={s.detailGrid}>
        <div className={s.detailBox}>
          <span className={s.label}>Customer</span>
          <strong>{order.customer.name}</strong>
          <a href={`tel:${order.customer.phone.replace(/\D/g, "")}`}>{order.customer.phone}</a>
          {order.customer.email && <span>{order.customer.email}</span>}
          <small>Prefers: {order.customer.reachBy === "email" ? "Email" : "Phone call"}</small>
        </div>

        {order.delivery ? (
          <div className={s.detailBox}>
            <span className={s.label}>Delivery drop-off</span>
            <strong>{order.delivery.town} ({order.delivery.fee})</strong>
            <span>{order.delivery.address}</span>
            {order.delivery.driverNotes && <small>Driver note: {order.delivery.driverNotes}</small>}
          </div>
        ) : (
          <div className={s.detailBox}>
            <span className={s.label}>Pickup window</span>
            <strong>{order.scheduledDate}</strong>
            <span>{order.scheduledWindow} · 624 Arthur Ave</span>
          </div>
        )}
      </div>

      {order.bigOrder && (
        <div className={s.bigBox}>
          <span className={s.label}>Big order / event notes</span>
          <p>
            <strong>{order.guestCount}</strong>
            {order.occasion ? ` · ${order.occasion}` : ""}
          </p>
          {order.bigOrderSummary && <p>{order.bigOrderSummary}</p>}
        </div>
      )}

      {order.butcherNote && (
        <div className={s.customerNote}>
          <span className={s.label}>Customer butcher note</span>
          <p>{order.butcherNote}</p>
        </div>
      )}

      <div className={s.weighSection}>
        <div className={s.weighHead}>
          <span className={s.label}>Cut &amp; weigh sheet</span>
          <strong className={s.weighTotal}>Ticket total: ${draftTotal.toFixed(2)}</strong>
        </div>

        {draftItems.length === 0 ? (
          <p className={s.muted}>Custom bulk list only (no individual counter items).</p>
        ) : (
          <div className={s.weighList}>
            {draftItems.map((item, idx) => (
              <div key={`${item.id}-${idx}`} className={s.weighRow}>
                <div className={s.weighInfo}>
                  <strong className={s.productName}>{item.name}</strong>
                  <span className={s.weighReq}>
                    Ordered: {fmt(item.qty, item.unit)}
                    {item.option ? ` · ${item.option}` : ""}
                  </span>
                  {item.note && <small className={s.weighNote}>Cut note: {item.note}</small>}
                </div>
                <div className={s.weighInputs}>
                  <label>
                    Weighed (lb)
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="0.00"
                      value={item.actualWeightLb ?? ""}
                      onChange={(e) => updateLineField(idx, "actualWeightLb", e.target.value)}
                    />
                  </label>
                  <label>
                    Counter price ($)
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="0.00"
                      value={item.finalPrice ?? ""}
                      onChange={(e) => updateLineField(idx, "finalPrice", e.target.value)}
                    />
                  </label>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <label className={s.staffField}>
        <span className={s.label}>Internal butcher / counter note</span>
        <textarea
          rows={2}
          placeholder="Shelf location, carcass lot, called customer…"
          value={draftStaffNote}
          onChange={(e) => { setDraftStaffNote(e.target.value); onClearToast(); }}
        />
      </label>

      <div className={s.ticketFoot}>
        <label className={s.checkRow}>
          <input
            type="checkbox"
            checked={draftNotified}
            onChange={(e) => { setDraftNotified(e.target.checked); onClearToast(); }}
          />
          Customer called / notified
        </label>
        <button
          type="button"
          className="tm-btn tm-btn-primary"
          disabled={saving}
          onClick={() =>
            void onPatch(
              order.id,
              {
                items: draftItems,
                staffNote: draftStaffNote,
                customerNotified: draftNotified,
              },
              "Saved weights, pricing, and staff notes.",
            )
          }
        >
          {saving ? "Saving…" : "Save ticket"}
        </button>
      </div>
      {toast && <p className={s.toast} role="status">{toast}</p>}
    </div>
  );
}
