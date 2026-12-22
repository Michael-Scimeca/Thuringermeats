"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import type { AudienceSegment, SubscriberRow } from "@/app/api/admin/newsletter/route";
import { menu } from "@/lib/order";
import { shop } from "@/lib/site";
import s from "./SubscribersHubPanel.module.css";

type SubTab = "subscribers" | "builder" | "social";
type EmailTheme = "midnight" | "thuringia" | "cream";

interface EmailHighlight {
  id: string;
  tag: string;
  title: string;
  note: string;
}

interface CampaignTemplate {
  id: string;
  label: string;
  theme: EmailTheme;
  subject: string;
  previewText: string;
  headline: string;
  body: string;
  ctaLabel: string;
  ctaUrl: string;
  psNote: string;
  quickItems: string;
  highlights: Omit<EmailHighlight, "id">[];
}

const TEMPLATES: CampaignTemplate[] = [
  {
    id: "tuesday-block",
    label: "Tue · Butcher Block Drop",
    theme: "midnight",
    subject: "Fresh on the Block: Hand-Cut USDA Prime Steaks & Smoked Thuringer",
    previewText: "Cut to your exact thickness at 624 Arthur Ave in Arlington Heights — order online before Friday rush.",
    headline: "Fresh on the Block This Week",
    body: "Hi neighbor,\n\nTuesday morning means fresh USDA Prime primals and warm batches of our house-smoked Thuringer sausage hitting the counter at 624 Arthur Ave.\n\nOrder online anytime for Arlington Heights pickup or Mon–Thu refrigerated van delivery — every steak is trimmed to your exact thickness at no extra charge.",
    ctaLabel: "Order Online for Pickup →",
    ctaUrl: "/order",
    psNote: "Feeding a crowd? Use our Big Order form or call (847) 253-4111 and we'll trim and wrap everything together.",
    quickItems: "Bone-In Ribeye, Smoked Thuringer, Filet Mignon",
    highlights: [
      { tag: "★ Butcher Reserve", title: "Hand-Cut USDA Prime Bone-In Ribeye", note: "Cut to your exact inch thickness at the block, zero upcharge." },
      { tag: "🔥 House Recipe Since 1973", title: "Homemade Smoked Thuringer & Knackwurst", note: "Small-batch German sausages smoked right in our Arlington Heights shop." },
      { tag: "⚡ Easy Weeknight", title: "Triple Play Gourmet Burgers", note: "Chuck, brisket & short rib ground fresh daily — never frozen." },
    ],
  },
  {
    id: "van-delivery",
    label: "Wed · Local Van Delivery",
    theme: "thuringia",
    subject: "Refrigerated Van Delivery Around Arlington Heights (Mon–Thu)",
    previewText: "Order at least 1 day ahead — delivery starts at $5 with a $50 minimum across 8 Northwest Suburbs.",
    headline: "We Deliver Right to Your Door",
    body: "Hi neighbor,\n\nBusy week? Our Thermo King refrigerated van runs Monday through Thursday across Arlington Heights, Mount Prospect, Palatine, Rolling Meadows, Buffalo Grove, Prospect Heights, Wheeling, and Elk Grove Village.\n\nJust order at least 1 day in advance online or by phone, pick your delivery window, and we'll call to confirm exact weight before our driver heads out.",
    ctaLabel: "Schedule Local Delivery →",
    ctaUrl: "/delivery",
    psNote: "Delivery fees start at $5 within 2 miles ($50 minimum before tax). Questions? Call (847) 253-4111.",
    quickItems: "Ribeye, Smoked Thuringer, German Potato Salad",
    highlights: [
      { tag: "🚐 Mon – Thu Fleet", title: "Chilled Counter-to-Doorstep Delivery", note: "Packed cold directly from our 624 Arthur Ave walk-in cooler." },
      { tag: "🥩 Zero Online Guessing", title: "Pay Only for Exact Scale Weight", note: "We cut, weigh, and call to confirm your ticket before delivery." },
      { tag: "🎉 Big Cookout Packs", title: "Party & Event Delivery Available", note: "Tell us your guest count and occasion right on the delivery page." },
    ],
  },
  {
    id: "weekend-grill",
    label: "Thu · Weekend Grill Push",
    theme: "midnight",
    subject: "Weekend Grill Forecast: Lock In Your Steaks & Brats Before Saturday",
    previewText: "Reserve your cuts online today and breeze past the Saturday morning counter rush.",
    headline: "Lock In Your Weekend Cuts",
    body: "Hi neighbor,\n\nSaturday morning is our busiest rush at 624 Arthur Ave — and our thick-cut prime ribeyes, marinated skirts, and homemade bratwurst go fast.\n\nReserve your order online today so our butchers can trim and pack it fresh for your pickup window.",
    ctaLabel: "Reserve Weekend Cuts →",
    ctaUrl: "/order",
    psNote: "Not sure how many pounds to order per guest? Try our interactive Butcher Cut Guide & Portion Calculator at thuringermeats.com/cut-guide.",
    quickItems: "Bone-In Ribeye, Black Forest Bratwurst, Triple Play Burger",
    highlights: [
      { tag: "★ Grill Showstopper", title: "Thick-Cut Prime Ribeye & NY Strip", note: "Tell us 1.25\" or 1.5\" thick in your cut notes — we trim it fresh." },
      { tag: "🔥 German Tradition", title: "Black Forest & Sheboygan Bratwurst", note: "Pair with our house German Potato Salad and Cooked Sauerkraut." },
      { tag: "📋 Free Butcher Tool", title: "Portion Calculator & Pull Temps", note: "Exact lbs per guest and target internal temperatures." },
    ],
  },
  {
    id: "holiday-roasts",
    label: "Holiday · Rib Roasts & Turduckens",
    theme: "cream",
    subject: "Holiday Roast Pre-Orders: Standing Rib Roasts & Boneless Turduckens",
    previewText: "Reserve your Christmas or New Year centerpiece cut early — trimmed, tied & frenched by hand.",
    headline: "Reserve Your Holiday Centerpiece",
    body: "Hi neighbor,\n\nHoliday week fills up quickly at Thuringer Meats. Whether you're hosting 8 or 40, reserve your USDA Prime Standing Rib Roast, whole beef tenderloin, or boneless Turducken early so our butchers can set your exact weight aside.\n\nCheck our holiday hours before planning your pickup — we're here to help make your family table unforgettable.",
    ctaLabel: "Reserve Holiday Big Order →",
    ctaUrl: "/order/complete?big=1",
    psNote: "Need gift ideas for a steak lover? Pick up a Thuringer Meats Gift Certificate in shop or have us mail one via USPS.",
    quickItems: "Standing Rib Roast, Filet Mignon, Smoked Thuringer",
    highlights: [
      { tag: "★ Holiday Favorite", title: "Bone-In Standing Rib Roast (Tied & Frenched)", note: "Cut by exact rib count and seasoned to order." },
      { tag: "🎁 Gift Ready", title: "Thuringer Meats Gift Certificates", note: "Available in any amount for counter pickup or USPS mail." },
    ],
  },
];

const QUICK_DESTINATIONS = [
  { label: "Order Counter", url: "/order" },
  { label: "Local Delivery", url: "/delivery" },
  { label: "Weekly Specials", url: "/specials" },
  { label: "Big Orders", url: "/order/complete?big=1" },
  { label: "Cut Guide", url: "/cut-guide" },
  { label: "Recipes", url: "/recipes" },
];

const GBP_LINKS = [
  {
    id: "gbp-order",
    label: "Google Business Profile — Order Online URL",
    url: "https://thuringermeats.com/order?utm_source=google&utm_medium=gbp&utm_campaign=order_online",
  },
  {
    id: "gbp-delivery",
    label: "Google Business Profile — Local Delivery URL",
    url: "https://thuringermeats.com/delivery?utm_source=google&utm_medium=gbp&utm_campaign=local_delivery",
  },
  {
    id: "gbp-specials",
    label: "Google Business Profile — Weekly Specials Post URL",
    url: "https://thuringermeats.com/specials?utm_source=google&utm_medium=gbp&utm_campaign=weekly_specials",
  },
];

export function SubscribersHubPanel() {
  const [subTab, setSubTab] = useState<SubTab>("subscribers");
  const [subscribers, setSubscribers] = useState<SubscriberRow[]>([]);
  const [totalCustomers, setTotalCustomers] = useState(0);
  const [segments, setSegments] = useState<AudienceSegment[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters & subscriber management
  const [search, setSearch] = useState("");
  const [listFilter, setListFilter] = useState<"all" | "repeat" | "withCut">("all");
  const [itemFilter, setItemFilter] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [selectedSegment, setSelectedSegment] = useState<AudienceSegment | null>(null);

  // Campaign Builder state
  const [theme, setTheme] = useState<EmailTheme>(TEMPLATES[0].theme);
  const [subject, setSubject] = useState(TEMPLATES[0].subject);
  const [previewText, setPreviewText] = useState(TEMPLATES[0].previewText);
  const [headline, setHeadline] = useState(TEMPLATES[0].headline);
  const [body, setBody] = useState(TEMPLATES[0].body);
  const [ctaLabel, setCtaLabel] = useState(TEMPLATES[0].ctaLabel);
  const [ctaUrl, setCtaUrl] = useState(TEMPLATES[0].ctaUrl);
  const [psNote, setPsNote] = useState(TEMPLATES[0].psNote);
  const [quickItems, setQuickItems] = useState(TEMPLATES[0].quickItems);
  const [highlights, setHighlights] = useState<EmailHighlight[]>(() =>
    TEMPLATES[0].highlights.map((h, i) => ({ ...h, id: `hl-${i}` })),
  );
  const [showQr, setShowQr] = useState(true);
  const [cutSearch, setCutSearch] = useState("");
  const [testEmail, setTestEmail] = useState("sarah@example.com");
  const [confirmSend, setConfirmSend] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [copiedId, setCopiedId] = useState("");

  const loadData = useCallback(async (keyword = "") => {
    try {
      const qs = keyword.trim() ? `?item=${encodeURIComponent(keyword.trim())}` : "";
      const res = await fetch(`/api/admin/newsletter${qs}`, { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as {
        subscribers: SubscriberRow[];
        totalCustomers: number;
        segments: AudienceSegment[];
      };
      setSubscribers(data.subscribers ?? []);
      setTotalCustomers(data.totalCustomers ?? 0);
      setSegments(data.segments ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => {
      void loadData(itemFilter);
    }, 200);
    return () => window.clearTimeout(t);
  }, [itemFilter, loadData]);

  const filteredSubs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return subscribers.filter((sub) => {
      if (listFilter === "repeat" && sub.orderCount < 2) return false;
      if (listFilter === "withCut" && !sub.favoriteCut) return false;
      if (!q) return true;
      return `${sub.name} ${sub.email} ${sub.phone} ${sub.favoriteCut}`.toLowerCase().includes(q);
    });
  }, [subscribers, search, listFilter]);

  const allCuts = useMemo(() => {
    const q = cutSearch.trim().toLowerCase();
    return menu
      .flatMap((c) => c.items.map((i) => ({ id: i.id, name: i.name, cat: c.name })))
      .filter((i) => !q || `${i.name} ${i.cat}`.toLowerCase().includes(q))
      .slice(0, 16);
  }, [cutSearch]);

  const quickList = useMemo(
    () =>
      quickItems
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean),
    [quickItems],
  );

  function toggleQuickCut(name: string) {
    const exists = quickList.some((x) => x.toLowerCase() === name.toLowerCase());
    const next = exists ? quickList.filter((x) => x.toLowerCase() !== name.toLowerCase()) : [...quickList, name];
    setQuickItems(next.join(", "));
  }

  function applyTemplate(tpl: CampaignTemplate) {
    setTheme(tpl.theme);
    setSubject(tpl.subject);
    setPreviewText(tpl.previewText);
    setHeadline(tpl.headline);
    setBody(tpl.body);
    setCtaLabel(tpl.ctaLabel);
    setCtaUrl(tpl.ctaUrl);
    setPsNote(tpl.psNote);
    setQuickItems(tpl.quickItems);
    setHighlights(tpl.highlights.map((h, i) => ({ ...h, id: `hl-${tpl.id}-${i}` })));
    setConfirmSend(false);
    setFeedback(null);
  }

  async function handleAddSubscriber(e: FormEvent) {
    e.preventDefault();
    if (!newEmail.trim()) return;
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "add_subscriber", email: newEmail.trim() }),
      });
      const json = (await res.json()) as { ok?: boolean; message?: string; error?: string };
      if (!res.ok) throw new Error(json.error);
      setNewEmail("");
      setFeedback({ ok: true, text: json.message ?? "Subscriber added." });
      await loadData(itemFilter);
    } catch (err) {
      setFeedback({ ok: false, text: err instanceof Error ? err.message : "Could not add subscriber." });
    } finally {
      setBusy(false);
    }
  }

  async function handleRemoveSubscriber(email: string) {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "remove_subscriber", email }),
      });
      const json = (await res.json()) as { ok?: boolean; message?: string; error?: string };
      if (!res.ok) throw new Error(json.error);
      setFeedback({ ok: true, text: json.message ?? "Unsubscribed." });
      await loadData(itemFilter);
    } catch {
      setFeedback({ ok: false, text: "Could not remove subscriber." });
    } finally {
      setBusy(false);
    }
  }

  function exportCsv() {
    const headers = ["Name", "Email", "Phone", "Favorite Cut", "Orders", "Source", "Joined"];
    const rows = filteredSubs.map((r) => [r.name, r.email, r.phone, r.favoriteCut, r.orderCount, r.source, r.createdAt]);
    const csv = [headers, ...rows].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `thuringer-subscribers-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const targetRecipients = selectedSegment ? selectedSegment.emails : subscribers.map((x) => x.email);
  const fullCtaUrl = `https://thuringermeats.com${ctaUrl.startsWith("/") ? ctaUrl : `/${ctaUrl}`}${
    quickList.length ? `${ctaUrl.includes("?") ? "&" : "?"}quick=${encodeURIComponent(quickList.join(","))}` : ""
  }`;
  const qrSrc = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&margin=6&bgcolor=ffffff&color=141926&data=${encodeURIComponent(fullCtaUrl)}`;

  async function sendTest() {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "send_test",
          to: testEmail,
          subject,
          headline,
          bodyText: body,
          ctaUrl: fullCtaUrl,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; message?: string; error?: string };
      if (!res.ok) throw new Error(json.error);
      setFeedback({ ok: true, text: json.message ?? "Test email sent." });
    } catch (err) {
      setFeedback({ ok: false, text: err instanceof Error ? err.message : "Could not send test." });
    } finally {
      setBusy(false);
    }
  }

  async function sendBroadcast() {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "send_broadcast",
          recipients: targetRecipients,
          segmentLabel: selectedSegment ? selectedSegment.label : "All Subscribers",
          subject,
          headline,
          bodyText: body,
          ctaUrl: fullCtaUrl,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; message?: string; error?: string };
      if (!res.ok) throw new Error(json.error);
      setConfirmSend(false);
      setFeedback({ ok: true, text: json.message ?? "Broadcast queued." });
    } catch (err) {
      setFeedback({ ok: false, text: err instanceof Error ? err.message : "Could not send broadcast." });
    } finally {
      setBusy(false);
    }
  }

  function copyText(id: string, value: string) {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(""), 1800);
  }

  const socialCaption = `${headline}\n\n${highlights.map((h) => `${h.tag}: ${h.title} — ${h.note}`).join("\n")}\n\n📍 ${shop.street}, ${shop.city}\n📞 ${shop.phone}\n🥩 Order online: https://thuringermeats.com${ctaUrl}\n\n#ThuringerMeats #ArlingtonHeights #ButcherShop #USDAPrime #SmokedThuringer`;

  const optInRate = totalCustomers > 0 ? Math.round((subscribers.length / totalCustomers) * 100) : 0;
  const repeatCount = subscribers.filter((x) => x.orderCount >= 2).length;

  return (
    <div className={s.wrap}>
      {/* KPI Row */}
      <div className={s.kpiGrid}>
        <div className={s.kpiCard}>
          <span>Active Subscribers</span>
          <strong className={s.goldVal}>{subscribers.length}</strong>
        </div>
        <div className={s.kpiCard}>
          <span>Customer Opt-In Rate</span>
          <strong>{optInRate}% <small>({subscribers.length}/{totalCustomers})</small></strong>
        </div>
        <div className={s.kpiCard}>
          <span>Repeat Buyers (2+)</span>
          <strong className={s.greenVal}>{repeatCount}</strong>
        </div>
        <div className={s.kpiCard}>
          <span>Targeted Audience</span>
          <strong>{targetRecipients.length} <small>{selectedSegment ? selectedSegment.label : "All"}</small></strong>
        </div>
      </div>

      {/* Sub-navigation (Hofherr 3-section Outreach Hub) */}
      <nav className={s.subTabs} aria-label="Subscribers and Outreach sections">
        <button type="button" className={s.subTab} data-active={subTab === "subscribers" || undefined} onClick={() => setSubTab("subscribers")}>
          👥 Subscribers &amp; Order Segments ({subscribers.length})
        </button>
        <button type="button" className={s.subTab} data-active={subTab === "builder" || undefined} onClick={() => setSubTab("builder")}>
          ✉️ Newsletter Campaign Builder
        </button>
        <button type="button" className={s.subTab} data-active={subTab === "social" || undefined} onClick={() => setSubTab("social")}>
          📣 Social Post &amp; GBP Tracking Links
        </button>
      </nav>

      {feedback && <div className={feedback.ok ? s.bannerOk : s.bannerErr} role="status">{feedback.text}</div>}

      {/* SUB-TAB 1: SUBSCRIBERS & ORDER-HISTORY SEGMENTS */}
      {subTab === "subscribers" && (
        <div className={s.stack}>
          {/* Order-History Audience Segments Card */}
          <section className={s.card}>
            <div className={s.cardHead}>
              <div>
                <h2>🎯 Order-History Audience Segments</h2>
                <p className={s.muted}>
                  Target campaigns by what shoppers actually ordered (e.g. prime steaks, smoked Thuringer, local
                  delivery, big orders) — unsubscribes auto-excluded.
                </p>
              </div>
              <input
                type="search"
                className={s.searchInput}
                placeholder='Filter buyers by cut (e.g. "ribeye", "thuringer")…'
                value={itemFilter}
                onChange={(e) => setItemFilter(e.target.value)}
                aria-label="Filter buyers by past purchased cut"
              />
            </div>

            <div className={s.segGrid} role="group" aria-label="Audience segments">
              <button
                type="button"
                className={s.segChip}
                data-active={selectedSegment === null || undefined}
                onClick={() => setSelectedSegment(null)}
              >
                <span>All Newsletter Subscribers</span>
                <em>{subscribers.length}</em>
              </button>
              {segments.map((seg) => (
                <button
                  key={seg.id}
                  type="button"
                  title={seg.desc}
                  className={s.segChip}
                  data-active={selectedSegment?.id === seg.id || undefined}
                  onClick={() => setSelectedSegment(seg)}
                >
                  <span>{seg.label}</span>
                  <em>{seg.count}</em>
                </button>
              ))}
            </div>

            <div className={s.segFooter}>
              <span className={s.muted}>
                Active target: <strong>{selectedSegment ? selectedSegment.label : "All Newsletter Subscribers"}</strong> (
                {targetRecipients.length} recipients)
              </span>
              <button type="button" className="tm-btn tm-btn-primary" onClick={() => setSubTab("builder")}>
                Compose Campaign for This Audience →
              </button>
            </div>
          </section>

          {/* Subscriber Directory + Add Subscriber */}
          <section className={s.card}>
            <div className={s.cardHead}>
              <div>
                <h2>Subscriber Directory ({filteredSubs.length})</h2>
                <p className={s.muted}>Add test or walk-in emails, filter by loyalty, or export CSV.</p>
              </div>
              <form className={s.addForm} onSubmit={handleAddSubscriber}>
                <input
                  type="email"
                  className={s.input}
                  placeholder="Add subscriber email…"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  required
                />
                <button type="submit" className="tm-btn tm-btn-primary" disabled={busy}>
                  + Add
                </button>
                <button type="button" className={s.ghostBtn} onClick={exportCsv} disabled={!filteredSubs.length}>
                  ⬇ CSV
                </button>
              </form>
            </div>

            <div className={s.filterRow}>
              <input
                type="search"
                className={s.searchInput}
                placeholder="Search name, email, phone, or favorite cut…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <div className={s.pillRow}>
                {(
                  [
                    ["all", "All"],
                    ["repeat", "Repeat (2+ orders)"],
                    ["withCut", "Has Favorite Cut"],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    className={s.pillBtn}
                    data-active={listFilter === key || undefined}
                    onClick={() => setListFilter(key)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className={s.tableWrap}>
              <table className={s.table}>
                <thead>
                  <tr>
                    <th>Subscriber</th>
                    <th>Phone</th>
                    <th>Favorite Cut</th>
                    <th>Orders</th>
                    <th>Source</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan={6} className={s.muted}>Loading subscribers…</td></tr>
                  ) : filteredSubs.length === 0 ? (
                    <tr><td colSpan={6} className={s.muted}>No matching subscribers yet. Add one above to test!</td></tr>
                  ) : (
                    filteredSubs.map((sub) => (
                      <tr key={sub.email}>
                        <td>
                          <strong className={s.goldVal}>{sub.name}</strong>
                          <span className={s.subEmail}>{sub.email}</span>
                        </td>
                        <td>{sub.phone || "—"}</td>
                        <td>{sub.favoriteCut || "—"}</td>
                        <td>{sub.orderCount}</td>
                        <td>{sub.source}</td>
                        <td>
                          <button
                            type="button"
                            className={s.miniDanger}
                            disabled={busy}
                            onClick={() => void handleRemoveSubscriber(sub.email)}
                          >
                            Unsubscribe
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* SUB-TAB 2: NEWSLETTER CAMPAIGN BUILDER WITH LIVE PREVIEW + QR */}
      {subTab === "builder" && (
        <div className={s.builderGrid}>
          {/* Left: Campaign Editor */}
          <div className={s.card}>
            <div className={s.cardHead}>
              <div>
                <h2>Weekly Butcher Dispatch Composer</h2>
                <p className={s.muted}>
                  Targeting: <strong>{selectedSegment ? selectedSegment.label : "All Subscribers"}</strong> (
                  {targetRecipients.length} recipients)
                </p>
              </div>
            </div>

            <div className={s.pillRow}>
              {TEMPLATES.map((tpl) => (
                <button key={tpl.id} type="button" className={s.pillBtn} onClick={() => applyTemplate(tpl)}>
                  {tpl.label}
                </button>
              ))}
            </div>

            <div className={s.themeRow}>
              <span className={s.fieldLabel}>Email Theme:</span>
              {(
                [
                  ["midnight", "Midnight & Gold"],
                  ["thuringia", "🌲 Thuringia Forest"],
                  ["cream", "Butcher Paper Cream"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={s.pillBtn}
                  data-active={theme === id || undefined}
                  onClick={() => setTheme(id)}
                >
                  {label}
                </button>
              ))}
            </div>

            <label className={s.field}>
              <span>Subject Line</span>
              <input className={s.input} value={subject} onChange={(e) => setSubject(e.target.value)} />
            </label>

            <div className={s.twoCol}>
              <label className={s.field}>
                <span>Inbox Preview Text</span>
                <input className={s.input} value={previewText} onChange={(e) => setPreviewText(e.target.value)} />
              </label>
              <label className={s.field}>
                <span>Hero Headline</span>
                <input className={s.input} value={headline} onChange={(e) => setHeadline(e.target.value)} />
              </label>
            </div>

            <label className={s.field}>
              <span>Message Body</span>
              <textarea rows={5} className={s.textarea} value={body} onChange={(e) => setBody(e.target.value)} />
            </label>

            {/* Feature Highlight Cards */}
            <div className={s.highlightsEditor}>
              <div className={s.cardHead}>
                <span className={s.fieldLabel}>Featured Cut Callouts ({highlights.length})</span>
                <button
                  type="button"
                  className={s.ghostBtn}
                  onClick={() =>
                    setHighlights((prev) => [
                      ...prev,
                      { id: `hl-${Date.now()}`, tag: "★ Butcher Pick", title: "", note: "" },
                    ])
                  }
                >
                  + Add Highlight
                </button>
              </div>
              {highlights.map((h) => (
                <div key={h.id} className={s.hlRow}>
                  <input
                    className={s.input}
                    value={h.tag}
                    placeholder="Badge"
                    onChange={(e) =>
                      setHighlights((p) => p.map((x) => (x.id === h.id ? { ...x, tag: e.target.value } : x)))
                    }
                  />
                  <input
                    className={s.input}
                    value={h.title}
                    placeholder="Cut title"
                    onChange={(e) =>
                      setHighlights((p) => p.map((x) => (x.id === h.id ? { ...x, title: e.target.value } : x)))
                    }
                  />
                  <input
                    className={s.input}
                    value={h.note}
                    placeholder="Short butcher note"
                    onChange={(e) =>
                      setHighlights((p) => p.map((x) => (x.id === h.id ? { ...x, note: e.target.value } : x)))
                    }
                  />
                  <button
                    type="button"
                    className={s.miniDanger}
                    onClick={() => setHighlights((p) => p.filter((x) => x.id !== h.id))}
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>

            {/* CTA & Quick Destinations */}
            <div className={s.twoCol}>
              <label className={s.field}>
                <span>CTA Button Label</span>
                <input className={s.input} value={ctaLabel} onChange={(e) => setCtaLabel(e.target.value)} />
              </label>
              <label className={s.field}>
                <span>Destination Path</span>
                <input className={s.input} value={ctaUrl} onChange={(e) => setCtaUrl(e.target.value)} />
              </label>
            </div>
            <div className={s.pillRow}>
              {QUICK_DESTINATIONS.map((d) => (
                <button
                  key={d.url}
                  type="button"
                  className={s.pillBtn}
                  data-active={ctaUrl === d.url || undefined}
                  onClick={() => setCtaUrl(d.url)}
                >
                  {d.label}
                </button>
              ))}
            </div>

            {/* Quick-Order QR Cuts */}
            <div className={s.qrConfig}>
              <div className={s.cardHead}>
                <label className={s.checkInline}>
                  <input type="checkbox" checked={showQr} onChange={(e) => setShowQr(e.target.checked)} />
                  <span>Include Scannable Quick-Order QR Code</span>
                </label>
                <input
                  type="search"
                  className={s.input}
                  placeholder="Pick cuts for QR…"
                  value={cutSearch}
                  onChange={(e) => setCutSearch(e.target.value)}
                />
              </div>
              <div className={s.pillRow}>
                {allCuts.map((c) => {
                  const active = quickList.some((x) => x.toLowerCase() === c.name.toLowerCase());
                  return (
                    <button
                      key={c.id}
                      type="button"
                      className={s.pillBtn}
                      data-active={active || undefined}
                      onClick={() => toggleQuickCut(c.name)}
                    >
                      {active ? "✓ " : "+ "}{c.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <label className={s.field}>
              <span>P.S. Note</span>
              <input className={s.input} value={psNote} onChange={(e) => setPsNote(e.target.value)} />
            </label>

            {/* Test & Broadcast Controls */}
            <div className={s.sendBox}>
              <div className={s.addForm}>
                <input
                  type="email"
                  className={s.input}
                  value={testEmail}
                  onChange={(e) => setTestEmail(e.target.value)}
                  placeholder="Test recipient email…"
                />
                <button type="button" className={s.ghostBtn} disabled={busy} onClick={() => void sendTest()}>
                  Send Test to Outbox
                </button>
                <Link href="/dev/outbox" className={s.ghostBtn}>Open Outbox →</Link>
              </div>

              {!confirmSend ? (
                <button
                  type="button"
                  className="tm-btn tm-btn-primary"
                  disabled={busy || targetRecipients.length === 0}
                  onClick={() => setConfirmSend(true)}
                >
                  Send Broadcast to {targetRecipients.length} Recipient{targetRecipients.length === 1 ? "" : "s"}…
                </button>
              ) : (
                <div className={s.confirmRow}>
                  <span>Confirm sending &ldquo;{subject}&rdquo; to {targetRecipients.length} people?</span>
                  <button type="button" className="tm-btn tm-btn-primary" disabled={busy} onClick={() => void sendBroadcast()}>
                    ✓ Confirm &amp; Send Now
                  </button>
                  <button type="button" className={s.ghostBtn} onClick={() => setConfirmSend(false)}>
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Right: Live Branded Email Preview */}
          <aside className={s.previewSticky} aria-label="Live email preview">
            <div className={s.previewChrome}>
              <span><strong>Subject:</strong> {subject}</span>
              <small>{previewText}</small>
            </div>
            <div className={s.emailCanvas} data-theme={theme}>
              <div className={s.emailHeader}>
                <strong>THURINGER MEATS</strong>
                <span>ARLINGTON HEIGHTS · BUTCHERS SINCE 1973</span>
              </div>
              <div className={s.emailBody}>
                <h3>{headline}</h3>
                {body.split("\n\n").map((para, i) => (
                  <p key={i}>{para}</p>
                ))}

                {highlights.length > 0 && (
                  <div className={s.emailHighlights}>
                    {highlights.map((h) => (
                      <div key={h.id} className={s.emailHlCard}>
                        <em>{h.tag}</em>
                        <strong>{h.title}</strong>
                        <p>{h.note}</p>
                      </div>
                    ))}
                  </div>
                )}

                <a href={ctaUrl} className={s.emailCtaBtn}>
                  {ctaLabel}
                </a>

                {showQr && (
                  <div className={s.emailQrBox}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={qrSrc} alt="Quick order QR code" width={110} height={110} />
                    <div>
                      <strong>Scan to Order on Phone</strong>
                      <p>{quickList.length ? `Featured: ${quickList.join(" · ")}` : "Opens Thuringer Meats counter directly."}</p>
                    </div>
                  </div>
                )}

                {psNote && <p className={s.emailPs}><strong>P.S.</strong> {psNote}</p>}
              </div>
              <div className={s.emailFoot}>
                {shop.name} · {shop.street}, {shop.city} · {shop.phone} · Unsubscribe anytime
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* SUB-TAB 3: SOCIAL POST & GBP TRACKING LINKS */}
      {subTab === "social" && (
        <div className={s.twoCol}>
          <section className={s.card}>
            <h2>📍 Google Business Profile Tracking Links</h2>
            <p className={s.muted}>
              Paste into Google Business Profile → Website / Order Online / Updates so Google clicks are tracked
              cleanly.
            </p>
            <div className={s.stack}>
              {GBP_LINKS.map((link) => (
                <div key={link.id} className={s.gbpRow}>
                  <div>
                    <strong>{link.label}</strong>
                    <code>{link.url}</code>
                  </div>
                  <button type="button" className={s.ghostBtn} onClick={() => copyText(link.id, link.url)}>
                    {copiedId === link.id ? "Copied ✓" : "Copy Link"}
                  </button>
                </div>
              ))}
            </div>
          </section>

          <section className={s.card}>
            <div className={s.cardHead}>
              <div>
                <h2>📣 Ready-to-Post Facebook &amp; Instagram Caption</h2>
                <p className={s.muted}>Auto-generated from your current Weekly Butcher Dispatch draft.</p>
              </div>
              <button type="button" className="tm-btn tm-btn-primary" onClick={() => copyText("social", socialCaption)}>
                {copiedId === "social" ? "Caption Copied ✓" : "Copy Caption"}
              </button>
            </div>
            <pre className={s.captionPre}>{socialCaption}</pre>
          </section>
        </div>
      )}
    </div>
  );
}

