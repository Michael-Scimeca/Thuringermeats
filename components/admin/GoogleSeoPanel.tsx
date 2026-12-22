"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useSyncExternalStore, type FormEvent } from "react";
import {
  buildSchemaGraph,
  DEFAULT_SEO,
  DELIVERY_TOWNS,
  SCHEMA_ENTITIES,
  type SeoSettings,
} from "@/lib/seo-settings";
import { dayLabel, holidays, hours, shop } from "@/lib/site";
import s from "./GoogleSeoPanel.module.css";

type RailMode = "organization" | "butcher" | "delivery";
type SnippetMode = "enhanced" | "legacy";
type GbpTab = "overview" | "reviews" | "photos";

interface SeoFormState {
  seoTitle: string;
  seoDescription: string;
  ogTitle: string;
  ogDescription: string;
  seoKeywords: string;
  shopName: string;
  phone: string;
  email: string;
  siteUrl: string;
  street: string;
  city: string;
  priceRange: string;
  gbpPostBody: string;
  gbpPostCtaLabel: string;
  gbpPostCtaHref: string;
}

const DEFAULT_FORM: SeoFormState = {
  ...DEFAULT_SEO,
  seoKeywords: DEFAULT_SEO.seoKeywords.join(", "),
};

const PAGE_SNIPPETS = [
  { path: "/", title: "Home", desc: "Primary brand & Arlington Heights butcher shop landing page." },
  { path: "/order", title: "Order Online", desc: "Full butcher counter menu — steaks, pork, sausages, smoked meats & roasts." },
  { path: "/delivery", title: "Local Delivery", desc: "Mon–Thu refrigerated van delivery across 8 Northwest Suburbs from $5." },
  { path: "/specials", title: "Weekly Specials", desc: "House-smoked Thuringer, holiday standing rib roasts & Triple Play burgers." },
  { path: "/cut-guide", title: "Cut Guide", desc: "Interactive guest-count portion calculator, pig primal cut chart & temp chart." },
  { path: "/recipes", title: "Recipes & Guides", desc: "Butcher-tested recipes for Steak Diane, Thuringer sausage & party wings." },
  { path: "/gift-certificates", title: "Gift Certificates", desc: "In-shop pickup or USPS mailed Thuringer Meats gift certificates." },
  { path: "/faq", title: "FAQ", desc: "Answers on ordering by weight, lead times, delivery zones & holiday hours." },
  { path: "/contact", title: "Contact & Hours", desc: "624 Arthur Ave, Arlington Heights, IL 60005 · (847) 253-4111." },
];

const SITELINKS = [
  {
    title: "Order Online for Pickup",
    href: "/order",
    snippet: "Hand-cut USDA Prime steaks, homemade sausages, pork chops, and smoked meats ready at the counter.",
  },
  {
    title: "Mon–Thu Local Delivery",
    href: "/delivery",
    snippet: "Refrigerated van delivery to Arlington Heights, Mount Prospect, Palatine & 5 nearby suburbs from $5.",
  },
  {
    title: "Weekly Specials & Holiday Roasts",
    href: "/specials",
    snippet: "House-smoked Thuringer sausage, standing rib roasts, boneless turduckens, and Triple Play burgers.",
  },
  {
    title: "Butcher Cut Guide & Calculator",
    href: "/cut-guide",
    snippet: "Calculate exact pounds per guest, inspect primal pork cuts, and check pull temperatures.",
  },
];

const KNOWLEDGE_PRODUCTS = [
  {
    id: "ribeye",
    title: "USDA Prime Bone-In Ribeye",
    meta: "Hand-cut to thickness · Order pickup",
    href: "/order",
    imageSrc: "/photos/steaks/bone-in-ribeye.jpg",
    imageAlt: "Hand-cut bone-in ribeye steak at Thuringer Meats",
  },
  {
    id: "sausage",
    title: "Homemade Smoked Thuringer",
    meta: "House recipe since 1973",
    href: "/specials",
    imageSrc: "/photos/sausages.jpg",
    imageAlt: "Homemade Thuringer sausage links",
  },
  {
    id: "roasts",
    title: "Standing Rib Roasts & Turduckens",
    meta: "Holiday & big event pre-orders",
    href: "/order/complete?big=1",
    imageSrc: "/photos/roasts.jpg",
    imageAlt: "Trimmed standing rib roast from Thuringer Meats",
  },
  {
    id: "delivery",
    title: "Refrigerated Van Delivery",
    meta: "Mon–Thu · $50 min · From $5",
    href: "/delivery",
    imageSrc: "/photos/van.jpg",
    imageAlt: "Thuringer Meats refrigerated local delivery van",
  },
];

const REVIEWS = [
  {
    id: "r1",
    author: "Mark S.",
    initial: "M",
    timeAgo: "2 weeks ago",
    quote:
      "Old-school German butcher shop in Arlington Heights that never misses. Their smoked Thuringer sausage and hand-cut prime ribeyes are the best in the Northwest Suburbs.",
  },
  {
    id: "r2",
    author: "Sarah M.",
    initial: "S",
    timeAgo: "1 month ago",
    quote:
      "Ordered a 7-rib standing roast for Christmas and used their Thursday van delivery for a cookout. Trimmed exactly to spec, super friendly crew behind the counter.",
  },
  {
    id: "r3",
    author: "David P.",
    initial: "D",
    timeAgo: "6 weeks ago",
    quote:
      "Been coming to 624 Arthur Ave for over 20 years. Triple Play burgers, marinated skirts, and fresh brats every summer — nothing beats a real neighborhood butcher.",
  },
];

const GALLERY_PHOTOS = [
  { src: "/photos/storefront.jpg", alt: "Thuringer Meats storefront at 624 Arthur Ave in Arlington Heights" },
  { src: "/photos/butcher.jpg", alt: "Butcher counter inside Thuringer Meats" },
  { src: "/photos/steaks/filet-mignon.jpg", alt: "Center-cut filet mignon steaks" },
  { src: "/photos/smoked.jpg", alt: "House-smoked meats and German sausages" },
];

const WEEK_ROWS = [
  { day: "Monday", hours: "9:00 AM – 5:00 PM", openMin: 540, closeMin: 1020 },
  { day: "Tuesday", hours: "9:00 AM – 5:00 PM", openMin: 540, closeMin: 1020 },
  { day: "Wednesday", hours: "9:00 AM – 5:00 PM", openMin: 540, closeMin: 1020 },
  { day: "Thursday", hours: "9:00 AM – 5:00 PM", openMin: 540, closeMin: 1020 },
  { day: "Friday", hours: "9:00 AM – 5:00 PM", openMin: 540, closeMin: 1020 },
  { day: "Saturday", hours: "9:00 AM – 4:00 PM", openMin: 540, closeMin: 960 },
  { day: "Sunday", hours: "Closed", openMin: null, closeMin: null },
];

function subscribeMinuteTick(onChange: () => void) {
  const id = window.setInterval(onChange, 60_000);
  return () => window.clearInterval(id);
}
function getClientMinute() {
  return Math.floor(Date.now() / 60_000);
}
function getServerMinute() {
  return 0;
}

function getChicagoStatus(minuteStamp: number) {
  if (!minuteStamp) {
    return { isOpen: true, badge: "Open", detail: "Closes 5 PM · Mon–Fri 9–5, Sat 9–4", currentDay: "Monday" };
  }
  const now = new Date(minuteStamp * 60_000);
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago",
    weekday: "long",
    hour: "numeric",
    minute: "numeric",
    hour12: false,
  }).formatToParts(now);
  const weekday = parts.find((p) => p.type === "weekday")?.value ?? "Monday";
  const hr = Number(parts.find((p) => p.type === "hour")?.value ?? 10);
  const min = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
  const mins = hr * 60 + min;
  const row = WEEK_ROWS.find((w) => w.day === weekday) ?? WEEK_ROWS[0];
  if (row.openMin !== null && row.closeMin !== null && mins >= row.openMin && mins < row.closeMin) {
    return {
      isOpen: true,
      badge: "Open",
      detail: `Closes ${row.day === "Saturday" ? "4 PM" : "5 PM"}`,
      currentDay: weekday,
    };
  }
  return {
    isOpen: false,
    badge: "Closed",
    detail: weekday === "Saturday" || weekday === "Sunday" ? "Opens Mon 9 AM" : "Opens 9 AM",
    currentDay: weekday,
  };
}

export function GoogleSeoPanel() {
  const minuteStamp = useSyncExternalStore(subscribeMinuteTick, getClientMinute, getServerMinute);
  const [form, setForm] = useState<SeoFormState>(DEFAULT_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

  // Interactive SERP simulator state
  const [railMode, setRailMode] = useState<RailMode>("organization");
  const [snippetMode, setSnippetMode] = useState<SnippetMode>("enhanced");
  const [searchQuery, setSearchQuery] = useState("thuringer meats arlington heights");
  const [gbpTab, setGbpTab] = useState<GbpTab>("overview");
  const [pageIdx, setPageIdx] = useState(0);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/seo", { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<SeoSettings>) : null))
      .then((data) => {
        if (!active) return;
        if (data) {
          setForm({
            ...DEFAULT_FORM,
            ...data,
            seoKeywords: Array.isArray(data.seoKeywords) ? data.seoKeywords.join(", ") : DEFAULT_FORM.seoKeywords,
          });
        }
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const liveSettings: SeoSettings = useMemo(
    () => ({
      seoTitle: form.seoTitle,
      seoDescription: form.seoDescription,
      ogTitle: form.ogTitle,
      ogDescription: form.ogDescription,
      seoKeywords: form.seoKeywords
        .split(",")
        .map((k) => k.trim())
        .filter(Boolean),
      shopName: form.shopName,
      phone: form.phone,
      email: form.email,
      siteUrl: form.siteUrl,
      street: form.street,
      city: form.city,
      priceRange: form.priceRange,
      gbpPostBody: form.gbpPostBody,
      gbpPostCtaLabel: form.gbpPostCtaLabel,
      gbpPostCtaHref: form.gbpPostCtaHref,
    }),
    [form],
  );

  const jsonLdPreview = useMemo(() => JSON.stringify(buildSchemaGraph(liveSettings), null, 2), [liveSettings]);
  const liveStatus = useMemo(() => getChicagoStatus(minuteStamp), [minuteStamp]);

  const holidayRows = useMemo(
    () =>
      holidays.flatMap((group) =>
        group.days.slice(0, 4).map((d) => ({
          id: `${group.name}-${d.date}`,
          label: `${dayLabel(d.date)} (${group.name})`,
          time: d.time,
          closed: d.time.toLowerCase() === "closed",
        })),
      ),
    [],
  );

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setStatus(null);
    try {
      const res = await fetch("/api/admin/seo", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setStatus({ ok: false, text: data.error ?? "Could not save Google SEO settings." });
      } else {
        setStatus({
          ok: true,
          text: "Published live ✓ — Site <title>, <meta description>, OpenGraph cards, and Schema.org JSON-LD @graph are updated and revalidated for Googlebot.",
        });
      }
    } catch {
      setStatus({ ok: false, text: "Network error while publishing SEO settings." });
    } finally {
      setSaving(false);
    }
  }

  function handleSearchSubmit(e: FormEvent) {
    e.preventDefault();
    const q = searchQuery.trim().toLowerCase();
    setSnippetMode("enhanced");
    if (q.includes("delivery") || q.includes("van") || q.includes("palatine") || q.includes("mount prospect")) {
      setRailMode("delivery");
    } else if (q.includes("arthur") || q.includes("hours") || q.includes("phone") || q.includes("review")) {
      setRailMode("butcher");
    } else {
      setRailMode("organization");
    }
  }

  const titleLen = form.seoTitle.trim().length;
  const descLen = form.seoDescription.trim().length;
  const displayUrl = (form.siteUrl || DEFAULT_SEO.siteUrl).replace(/\/$/, "");
  const activePage = PAGE_SNIPPETS[pageIdx] ?? PAGE_SNIPPETS[0];

  return (
    <div className={s.wrap}>
      {/* 1. LIVE GOOGLE SEARCH & KNOWLEDGE PANEL EDITOR */}
      <section className={s.editorCard} aria-labelledby="seo-editor-title">
        <div className={s.editorHead}>
          <div>
            <h2 id="seo-editor-title" className={s.editorTitle}>
              Live Google Search &amp; Knowledge Panel Editor
            </h2>
            <p className={s.editorSub}>
              Changes saved here write directly to <code>lib/seo-settings.json</code> and immediately update your live
              site&apos;s <code>&lt;title&gt;</code>, <code>&lt;meta name=&quot;description&quot;&gt;</code>, OpenGraph
              share cards, and 5-node <code>Schema.org @graph</code> JSON-LD so Google updates your listing on its next
              crawl.
            </p>
          </div>
          <span className={s.livePill}>● Synced to Live Layout &amp; JSON-LD</span>
        </div>

        {/* Live Quick SERP Snippet Preview */}
        <div className={s.quickSerp} aria-label="Live Google Search snippet preview">
          <div className={s.serpSiteRow}>
            <span className={s.serpFavicon}>T</span>
            <div>
              <div className={s.serpSiteName}>{form.shopName || DEFAULT_SEO.shopName}</div>
              <div className={s.serpUrl}>
                {displayUrl}
                {activePage.path === "/" ? "" : activePage.path}
              </div>
            </div>
          </div>
          <div className={s.serpTitle}>
            {activePage.path === "/" ? form.seoTitle : `${activePage.title} | ${form.shopName}`}
          </div>
          <p className={s.serpDesc}>{activePage.path === "/" ? form.seoDescription : activePage.desc}</p>
          <div className={s.serpMetaLine}>
            <span>📞 {form.phone}</span>
            <span>·</span>
            <span>📍 {form.street}, {form.city}</span>
            <span>·</span>
            <span>✉️ {form.email}</span>
          </div>
        </div>

        {/* Route Inspector Strip */}
        <div className={s.pagePills} role="group" aria-label="Inspect page snippets">
          {PAGE_SNIPPETS.map((p, idx) => (
            <button
              key={p.path}
              type="button"
              className={s.pagePill}
              data-active={idx === pageIdx || undefined}
              onClick={() => setPageIdx(idx)}
            >
              {p.path}
            </button>
          ))}
        </div>

        <form onSubmit={handleSave} className={s.form}>
          <div className={s.gridTwo}>
            <label className={s.field}>
              <span className={s.labelRow}>
                <span>Google Search Title</span>
                <span className={titleLen > 60 ? s.countWarn : s.countOk}>{titleLen} / 60 chars</span>
              </span>
              <input
                type="text"
                className={s.input}
                value={form.seoTitle}
                onChange={(e) => setForm((f) => ({ ...f, seoTitle: e.target.value }))}
                disabled={loading || saving}
                required
              />
            </label>

            <label className={s.field}>
              <span className={s.labelRow}>
                <span>Social / OpenGraph Share Title</span>
                <span className={s.countOk}>{form.ogTitle.trim().length} chars</span>
              </span>
              <input
                type="text"
                className={s.input}
                value={form.ogTitle}
                onChange={(e) => setForm((f) => ({ ...f, ogTitle: e.target.value }))}
                disabled={loading || saving}
              />
            </label>
          </div>

          <div className={s.gridTwo}>
            <label className={s.field}>
              <span className={s.labelRow}>
                <span>Google Meta Description</span>
                <span className={descLen > 160 ? s.countWarn : s.countOk}>{descLen} / 160 chars</span>
              </span>
              <textarea
                rows={3}
                className={s.textarea}
                value={form.seoDescription}
                onChange={(e) => setForm((f) => ({ ...f, seoDescription: e.target.value }))}
                disabled={loading || saving}
                required
              />
            </label>

            <label className={s.field}>
              <span className={s.labelRow}>
                <span>Social / OpenGraph Share Description</span>
                <span className={s.countOk}>{form.ogDescription.trim().length} chars</span>
              </span>
              <textarea
                rows={3}
                className={s.textarea}
                value={form.ogDescription}
                onChange={(e) => setForm((f) => ({ ...f, ogDescription: e.target.value }))}
                disabled={loading || saving}
              />
            </label>
          </div>

          <div className={s.gridThree}>
            <label className={s.field}>
              <span className={s.labelRow}><span>Business Name (JSON-LD)</span></span>
              <input
                type="text"
                className={s.input}
                value={form.shopName}
                onChange={(e) => setForm((f) => ({ ...f, shopName: e.target.value }))}
                disabled={loading || saving}
              />
            </label>

            <label className={s.field}>
              <span className={s.labelRow}><span>Public Phone (JSON-LD)</span></span>
              <input
                type="text"
                className={s.input}
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                disabled={loading || saving}
              />
            </label>

            <label className={s.field}>
              <span className={s.labelRow}><span>Public Email (JSON-LD)</span></span>
              <input
                type="email"
                className={s.input}
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                disabled={loading || saving}
              />
            </label>
          </div>

          <div className={s.gridTwo}>
            <label className={s.field}>
              <span className={s.labelRow}><span>SEO Keywords (comma-separated)</span></span>
              <input
                type="text"
                className={s.input}
                value={form.seoKeywords}
                onChange={(e) => setForm((f) => ({ ...f, seoKeywords: e.target.value }))}
                disabled={loading || saving}
              />
            </label>

            <label className={s.field}>
              <span className={s.labelRow}><span>Pinned Google Business Post Copy</span></span>
              <input
                type="text"
                className={s.input}
                value={form.gbpPostBody}
                onChange={(e) => setForm((f) => ({ ...f, gbpPostBody: e.target.value }))}
                disabled={loading || saving}
              />
            </label>
          </div>

          <div className={s.actions}>
            <button type="submit" className="tm-btn tm-btn-primary" disabled={loading || saving}>
              {saving ? "Publishing to Live Site…" : "💾 Save & Publish to Live Site"}
            </button>
            <button
              type="button"
              className={s.resetBtn}
              disabled={loading || saving}
              onClick={() => {
                setForm(DEFAULT_FORM);
                setStatus(null);
              }}
            >
              ↺ Reset to Defaults
            </button>
          </div>

          {status && (
            <div className={status.ok ? s.statusOk : s.statusErr} role="status">
              {status.text}
            </div>
          )}
        </form>
      </section>

      {/* 2. FULL INTERACTIVE GOOGLE SERP, LOCAL PACK & KNOWLEDGE PANEL SIMULATOR */}
      <section className={s.simSection} aria-labelledby="serp-sim-heading">
        <div className={s.simHeader}>
          <div>
            <h2 id="serp-sim-heading" className={s.editorTitle}>
              Google Search &amp; <span className={s.goldAccent}>Local Pack Preview</span>
            </h2>
            <p className={s.editorSub}>
              Live dark-mode Google desktop SERP simulator powered by Thuringer Meats&apos; Schema.org{" "}
              <code>@graph</code>, live Arlington Heights hours, holiday schedule, and storefront photography.
            </p>
          </div>

          <div className={s.presetBar} role="group" aria-label="SERP preview presets">
            <button
              type="button"
              className={s.presetBtn}
              data-active={snippetMode === "enhanced" && railMode === "organization" ? true : undefined}
              onClick={() => {
                setSnippetMode("enhanced");
                setRailMode("organization");
                setSearchQuery("thuringer meats arlington heights");
              }}
            >
              ✦ Brand + Local Pack
            </button>
            <button
              type="button"
              className={s.presetBtn}
              data-active={snippetMode === "enhanced" && railMode === "butcher" ? true : undefined}
              onClick={() => {
                setSnippetMode("enhanced");
                setRailMode("butcher");
                setSearchQuery("thuringer meats 624 arthur ave");
              }}
            >
              📍 Pin A · Arlington Heights Profile
            </button>
            <button
              type="button"
              className={s.presetBtn}
              data-active={snippetMode === "enhanced" && railMode === "delivery" ? true : undefined}
              onClick={() => {
                setSnippetMode("enhanced");
                setRailMode("delivery");
                setSearchQuery("thuringer meats local delivery");
              }}
            >
              🚐 Delivery Service Graph
            </button>
            <button
              type="button"
              className={s.presetBtn}
              data-active={snippetMode === "legacy" ? true : undefined}
              onClick={() => {
                setSnippetMode("legacy");
                setRailMode("organization");
                setSearchQuery("thuringer meats");
              }}
            >
              ↺ Before (Legacy Snippet)
            </button>
          </div>
        </div>

        {/* Google Dark-Mode Viewport */}
        <div className={s.serpViewport}>
          <div className={s.googleChrome}>
            <div className={s.googleSearchRow}>
              <span className={s.googleWordmark} aria-hidden="true">
                <span className={s.gBlue}>G</span>
                <span className={s.gRed}>o</span>
                <span className={s.gYellow}>o</span>
                <span className={s.gBlue}>g</span>
                <span className={s.gGreen}>l</span>
                <span className={s.gRed}>e</span>
              </span>
              <form className={s.googleSearchBox} onSubmit={handleSearchSubmit}>
                <input
                  type="search"
                  className={s.googleSearchInput}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  aria-label="Simulated Google search query"
                />
                {searchQuery && (
                  <button
                    type="button"
                    className={s.googleClearBtn}
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear query"
                  >
                    ✕
                  </button>
                )}
                <button type="submit" className={s.googleClearBtn} aria-label="Search">
                  🔍
                </button>
              </form>
            </div>
            <div className={s.googleFilterStrip} aria-hidden="true">
              <span className={`${s.googleFilterItem} ${s.googleFilterActive}`}>All</span>
              <span className={s.googleFilterItem}>Maps</span>
              <span className={s.googleFilterItem}>Images</span>
              <span className={s.googleFilterItem}>Shopping</span>
              <span className={s.googleFilterItem}>News</span>
            </div>
          </div>

          <div className={s.serpBody}>
            {/* LEFT SERP COLUMN */}
            <div className={s.serpLeftCol}>
              <div className={s.areaLine}>
                <span className={s.areaBlueDot} aria-hidden="true" />
                <strong className={s.areaStrong}>Arlington Heights, IL</strong>
                <span>·</span>
                <span className={s.areaLink}>Based on your Northwest Suburbs area</span>
              </div>

              {snippetMode === "enhanced" && (
                <div className={s.locationsBlock}>
                  <h3 className={s.locationsHeading}>Location &amp; Delivery Zone</h3>
                  <div className={s.mapBanner}>
                    <svg viewBox="0 0 652 208" preserveAspectRatio="xMidYMid slice" className={s.mapSvg} aria-hidden="true">
                      <rect width="652" height="208" fill="#182334" />
                      {/* Delivery coverage radius ring */}
                      <circle cx="310" cy="112" r="82" fill="rgba(197, 152, 52, 0.09)" stroke="rgba(197, 152, 52, 0.45)" strokeWidth="1.5" strokeDasharray="5 5" />
                      {/* Major NW suburb corridors: Route 53, I-90, Northwest Hwy, Arlington Heights Rd */}
                      <path d="M0,174 L652,162" stroke="#3f587c" strokeWidth="5" fill="none" />
                      <path d="M138,0 L168,208" stroke="#3f587c" strokeWidth="5" fill="none" />
                      <path d="M90,14 L520,192" stroke="#28384f" strokeWidth="3.5" fill="none" />
                      <path d="M310,0 L312,208" stroke="#28384f" strokeWidth="3.5" fill="none" />
                      <path d="M0,98 L652,98" stroke="#28384f" strokeWidth="2.5" fill="none" />
                      <rect x="136" y="18" width="42" height="18" rx="6" fill="#274673" stroke="#669df6" strokeWidth="1" />
                      <text x="157" y="31" textAnchor="middle" fill="#d2e3fc" fontSize="10" fontWeight="700">IL-53</text>
                      <rect x="466" y="156" width="38" height="18" rx="6" fill="#274673" stroke="#669df6" strokeWidth="1" />
                      <text x="485" y="169" textAnchor="middle" fill="#d2e3fc" fontSize="10" fontWeight="700">I-90</text>
                      <text x="58" y="66" fill="#9aa0a6" fontSize="11" fontWeight="600">Palatine</text>
                      <text x="342" y="40" fill="#9aa0a6" fontSize="11" fontWeight="600">Buffalo Grove</text>
                      <text x="454" y="114" fill="#9aa0a6" fontSize="11" fontWeight="600">Mount Prospect</text>
                      <text x="72" y="144" fill="#9aa0a6" fontSize="11" fontWeight="600">Rolling Meadows</text>
                      <text x="322" y="190" fill="#9aa0a6" fontSize="11" fontWeight="600">Elk Grove Village</text>
                    </svg>

                    <button
                      type="button"
                      className={`${s.mapPinBtn} ${s.mapPinShop}`}
                      data-active={railMode === "butcher" || undefined}
                      onClick={() => setRailMode("butcher")}
                    >
                      <span className={s.mapPinBadge}>A</span>
                      <span className={s.mapPinLabel}>
                        <span className={s.mapPinTitle}>{form.shopName}</span>
                        <span className={s.mapPinSub}>{form.street} · Butcher Shop</span>
                      </span>
                    </button>

                    <button
                      type="button"
                      className={`${s.mapPinBtn} ${s.mapPinVan}`}
                      data-active={railMode === "delivery" || undefined}
                      onClick={() => setRailMode("delivery")}
                    >
                      <span className={s.mapPinBadgeVan}>🚐</span>
                      <span className={s.mapPinLabel}>
                        <span className={s.mapPinTitle}>Local Van Delivery</span>
                        <span className={s.mapPinSub}>Mon–Thu · 8 Suburbs</span>
                      </span>
                    </button>

                    <a
                      href={shop.map}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={s.mapExpandPill}
                      aria-label="Open Thuringer Meats in Google Maps"
                    >
                      ↗
                    </a>
                    <span className={s.mapAttribution}>Map preview · Arlington Heights &amp; NW Suburbs</span>
                  </div>

                  <div className={s.locationList}>
                    <div className={s.locationRow} data-selected={railMode === "butcher" || undefined}>
                      <button type="button" className={s.locationSelectBtn} onClick={() => setRailMode("butcher")}>
                        <span className={s.locationLetter}>A</span>
                        <span className={s.locationDetails}>
                          <span className={s.locationName}>{form.shopName}</span>
                          <span className={s.locationMeta}>4.9 ★ (412) · Butcher shop · {form.street} · {form.phone}</span>
                          <span className={s.locationHoursLine}>
                            <span className={liveStatus.isOpen ? s.statusOpen : s.statusClosed}>{liveStatus.badge}</span>{" "}
                            · {liveStatus.detail}
                          </span>
                          <span className={s.locationMeta}>Mon–Fri 9 AM–5 PM · Sat 9 AM–4 PM · Closed Sun</span>
                          <span className={s.locationQuote}>
                            <span className={s.reviewerDot}>M</span>
                            <span>&ldquo;Best smoked Thuringer sausage and hand-cut prime ribeyes in Arlington Heights.&rdquo;</span>
                          </span>
                        </span>
                      </button>
                      <div className={s.locationActions}>
                        <Link href="/order" className={s.circleAction}>
                          <span className={s.circleIcon}>🌐</span>
                          <span>Order</span>
                        </Link>
                        <a href={shop.map} target="_blank" rel="noopener noreferrer" className={s.circleAction}>
                          <span className={s.circleIcon}>↱</span>
                          <span>Directions</span>
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Organic Result Card */}
              <article className={s.organicResult}>
                <div className={s.organicMainRow}>
                  <div className={s.organicCopy}>
                    <div className={s.siteAttribution}>
                      <span className={s.serpFavicon}>T</span>
                      <div>
                        <div className={s.serpSiteName}>{form.shopName}</div>
                        <div className={s.serpUrl}>{displayUrl} ⋮</div>
                      </div>
                    </div>
                    <Link href="/" className={s.organicTitleLink}>
                      {snippetMode === "legacy" ? "Thuringer Meats — Arlington Heights" : form.seoTitle}
                    </Link>
                    <p className={s.organicDesc}>
                      {snippetMode === "legacy"
                        ? "Full-service butcher shop in Arlington Heights, IL offering steaks, pork, and sausages."
                        : form.seoDescription}
                    </p>
                  </div>
                  <div className={s.organicThumbWrap}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={snippetMode === "legacy" ? "/photos/sign.jpg" : "/photos/storefront.jpg"}
                      alt="Thuringer Meats storefront"
                      className={s.organicThumbImg}
                    />
                  </div>
                </div>

                {snippetMode === "enhanced" && (
                  <div className={s.sitelinksGrid}>
                    {SITELINKS.map((item) => (
                      <div key={item.href} className={s.sitelinkItem}>
                        <Link href={item.href} className={s.sitelinkAnchor}>
                          {item.title}
                        </Link>
                        <p className={s.sitelinkSnippet}>{item.snippet}</p>
                      </div>
                    ))}
                  </div>
                )}
              </article>
            </div>

            {/* RIGHT RAIL: KNOWLEDGE PANEL OR GOOGLE BUSINESS PROFILE */}
            <aside className={s.knowledgeCard} aria-label="Google Knowledge Panel Preview">
              <div className={s.kpTopRow}>
                <span className={s.kpBadge}>
                  {railMode === "organization"
                    ? "✦ Knowledge Graph · Organization"
                    : railMode === "delivery"
                      ? "🚐 Service Graph · Local Delivery"
                      : "📍 Pin A · Google Business Profile"}
                </span>
                <button
                  type="button"
                  className={s.kpSwitchBtn}
                  onClick={() => setRailMode(railMode === "organization" ? "butcher" : "organization")}
                >
                  {railMode === "organization" ? "Inspect Pin A →" : "← Brand Graph"}
                </button>
              </div>

              <div className={s.kpHead}>
                <h3 className={s.kpTitle}>
                  {railMode === "delivery" ? `${form.shopName} · Local Delivery` : form.shopName}
                </h3>
                <div className={s.kpRatingRow}>
                  <span>4.9</span>
                  <span className={s.kpStars}>★★★★★</span>
                  <span>(412)</span>
                  <span>·</span>
                  <span>{form.priceRange}</span>
                  <span>·</span>
                  <span>Butcher shop · Est. 1973</span>
                </div>
              </div>

              {railMode === "butcher" && (
                <div className={s.gbpTabs} role="tablist">
                  {(["overview", "reviews", "photos"] as GbpTab[]).map((t) => (
                    <button
                      key={t}
                      type="button"
                      role="tab"
                      aria-selected={gbpTab === t}
                      className={s.gbpTab}
                      onClick={() => setGbpTab(t)}
                    >
                      {t[0].toUpperCase() + t.slice(1)}
                    </button>
                  ))}
                </div>
              )}

              {/* Overview / Brand View */}
              {(railMode !== "butcher" || gbpTab === "overview") && (
                <>
                  <div className={s.kpMosaic}>
                    <div className={s.kpMosaicMain}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src="/photos/storefront.jpg" alt="Thuringer Meats storefront" className={s.kpMosaicImg} />
                    </div>
                    <div className={s.kpMosaicSide}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src="/photos/butcher.jpg" alt="Butcher counter" className={s.kpMosaicImg} />
                    </div>
                    <div className={s.kpMosaicSide}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src="/photos/steaks/bone-in-ribeye.jpg" alt="Prime ribeye steak" className={s.kpMosaicImg} />
                    </div>
                  </div>

                  <div className={s.kpQuickGrid}>
                    <Link href="/order" className={s.kpPill}>🥩 Order Online</Link>
                    <Link href="/delivery" className={s.kpPill}>🚐 Delivery</Link>
                    <Link href="/cut-guide" className={s.kpPill}>📋 Cut Guide</Link>
                    <Link href="/gift-certificates" className={s.kpPill}>🎁 Gift Certs</Link>
                  </div>

                  <p className={s.kpBlurb}>
                    {form.shopName} is a <strong>family-owned, full-service German-heritage butcher shop</strong>{" "}
                    serving Arlington Heights since 1973 — cutting USDA Prime steaks to order alongside homemade
                    Thuringer sausages, smoked meats, and Mon–Thu refrigerated van delivery.
                  </p>

                  {/* Live Hours Accordion */}
                  <details className={s.kpDetails} open>
                    <summary className={s.kpDetailsSummary}>
                      <div>
                        <strong>🕒 Counter Hours · {form.street}</strong>
                        <div className={s.kpStatusSub}>
                          <span className={liveStatus.isOpen ? s.statusOpen : s.statusClosed}>{liveStatus.badge}</span>{" "}
                          · {liveStatus.detail}
                        </div>
                      </div>
                      <span>⌄</span>
                    </summary>
                    <div className={s.kpTable}>
                      {WEEK_ROWS.map((w) => (
                        <div
                          key={w.day}
                          className={s.kpRow}
                          data-today={liveStatus.currentDay === w.day || undefined}
                        >
                          <span>{w.day}</span>
                          <span>{w.hours}</span>
                        </div>
                      ))}
                    </div>
                  </details>

                  {/* Holiday Hours Accordion */}
                  <details className={s.kpDetails}>
                    <summary className={s.kpDetailsSummary}>
                      <div>
                        <strong>🗓️ Holiday &amp; Special Pickup Hours</strong>
                        <div className={s.kpStatusSub}>Synced via <code>specialOpeningHoursSpecification</code></div>
                      </div>
                      <span>⌄</span>
                    </summary>
                    <div className={s.kpTable}>
                      {holidayRows.map((h) => (
                        <div key={h.id} className={s.kpRow}>
                          <span>{h.label}</span>
                          <span className={h.closed ? s.statusClosed : s.statusOpen}>{h.time}</span>
                        </div>
                      ))}
                    </div>
                  </details>

                  {/* Products Showcase */}
                  <div className={s.kpSection}>
                    <h4 className={s.kpHeading}>Products &amp; Butcher Case</h4>
                    <div className={s.kpProductsGrid}>
                      {KNOWLEDGE_PRODUCTS.map((prod) => (
                        <Link key={prod.id} href={prod.href} className={s.kpProductCard}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={prod.imageSrc} alt={prod.imageAlt} className={s.kpProductImg} />
                          <span className={s.kpProductBody}>
                            <span className={s.kpProductTitle}>{prod.title}</span>
                            <span className={s.kpProductMeta}>{prod.meta}</span>
                          </span>
                        </Link>
                      ))}
                    </div>
                  </div>

                  {/* Facts List */}
                  <dl className={s.kpFacts}>
                    <div><dt>Address</dt><dd>{form.street}, {form.city}</dd></div>
                    <div><dt>Phone</dt><dd>{form.phone}</dd></div>
                    <div><dt>Founded</dt><dd>1973 · Arlington Heights, IL</dd></div>
                    <div><dt>Normal Hours</dt><dd>{hours.map((h) => `${h.days}: ${h.time}`).join(" · ")}</dd></div>
                    <div><dt>Delivery Area</dt><dd>{DELIVERY_TOWNS.join(", ")}</dd></div>
                  </dl>

                  {/* Pinned Google Business Post */}
                  <div className={s.kpSection}>
                    <h4 className={s.kpHeading}>From {form.shopName}</h4>
                    <div className={s.kpPostCard}>
                      <div className={s.kpPostBadge}>📢 Pinned update · Google Business Profile</div>
                      <div className={s.kpPostRow}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src="/photos/sausages.jpg" alt="Smoked Thuringer sausage" className={s.kpPostThumb} />
                        <p className={s.kpPostCopy}>{form.gbpPostBody}</p>
                      </div>
                      <Link href={form.gbpPostCtaHref || "/specials"} className={s.kpPostCta}>
                        {form.gbpPostCtaLabel || "View Weekly Specials →"}
                      </Link>
                    </div>
                  </div>
                </>
              )}

              {/* Reviews Tab */}
              {railMode === "butcher" && gbpTab === "reviews" && (
                <div className={s.kpSection}>
                  <div className={s.reviewSummary}>
                    <div className={s.reviewBars}>
                      {[94, 4, 2, 0, 0].map((pct, i) => (
                        <div key={5 - i} className={s.reviewBarRow}>
                          <span>{5 - i}</span>
                          <div className={s.reviewTrack}><div className={s.reviewFill} style={{ width: `${pct}%` }} /></div>
                        </div>
                      ))}
                    </div>
                    <div className={s.reviewBig}>
                      <strong>4.9</strong>
                      <span className={s.kpStars}>★★★★★</span>
                      <small>412 reviews</small>
                    </div>
                  </div>
                  <div className={s.reviewList}>
                    {REVIEWS.map((r) => (
                      <article key={r.id} className={s.reviewItem}>
                        <div className={s.reviewHead}>
                          <span className={s.reviewerDot}>{r.initial}</span>
                          <div>
                            <strong>{r.author}</strong>
                            <small>★★★★★ · {r.timeAgo}</small>
                          </div>
                        </div>
                        <p>{r.quote}</p>
                      </article>
                    ))}
                  </div>
                </div>
              )}

              {/* Photos Tab */}
              {railMode === "butcher" && gbpTab === "photos" && (
                <div className={s.photoGrid}>
                  {GALLERY_PHOTOS.map((p) => (
                    <figure key={p.src} className={s.photoCard}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.src} alt={p.alt} />
                      <figcaption>{p.alt}</figcaption>
                    </figure>
                  ))}
                </div>
              )}
            </aside>
          </div>
        </div>
      </section>

      {/* 3. BEFORE vs AFTER COMPARISON */}
      <section className={s.compareSection} aria-labelledby="compare-heading">
        <h3 id="compare-heading" className={s.sectionHeading}>
          Before vs. Structured Schema.org Graph
        </h3>
        <div className={s.compareGrid}>
          <div className={s.compareCard}>
            <h4>Before · Single Generic Snippet</h4>
            <ul>
              <li>Only showed a basic homepage title without sitelinks, holiday hours, or delivery coverage.</li>
              <li>No <code>ButcherShop</code> + <code>LocalBusiness</code> geo coordinates or live <code>OrderAction</code>.</li>
              <li>Mon–Thu refrigerated van delivery towns were invisible to Google local search.</li>
            </ul>
          </div>
          <div className={`${s.compareCard} ${s.compareCardEnhanced}`}>
            <h4>After · 5-Node Thuringer Graph + Rich Local Pack</h4>
            <ul>
              <li>Publishes <strong>624 Arthur Ave, Arlington Heights</strong> with geo coordinates, weekly hours, and holiday <code>specialOpeningHoursSpecification</code>.</li>
              <li>Declares <strong>8 Northwest Suburbs</strong> in <code>DeliveryService</code> + <code>areaServed</code>.</li>
              <li>Supports deep sitelinks (<code>/order</code>, <code>/delivery</code>, <code>/specials</code>, <code>/cut-guide</code>) and storefront photo thumbnails.</li>
            </ul>
          </div>
        </div>
      </section>

      {/* 4. LIVE SCHEMA.ORG @GRAPH NODES + RAW PAYLOAD INSPECTOR */}
      <section className={s.schemaSection} aria-labelledby="schema-graph-heading">
        <h3 id="schema-graph-heading" className={s.sectionHeading}>
          Live Schema.org @graph Nodes
        </h3>
        <p className={s.editorSub}>
          Emitted on every page load by <code>components/JsonLd.tsx</code> and updated immediately when you click{" "}
          <strong>Save &amp; Publish to Live Site</strong>.
        </p>

        <div className={s.schemaGrid}>
          {SCHEMA_ENTITIES.map((ent) => (
            <article key={ent.id} className={s.schemaCard}>
              <div className={s.schemaCardHead}>
                <h4>{ent.title}</h4>
                <span className={s.schemaTag}>{ent.schemaType}</span>
              </div>
              <code className={s.schemaId}>{ent.id}</code>
              <p>{ent.description}</p>
            </article>
          ))}
        </div>

        <details className={s.rawJson}>
          <summary>Inspect Live JSON-LD Graph Payload ({jsonLdPreview.length.toLocaleString()} bytes)</summary>
          <pre><code>{jsonLdPreview}</code></pre>
        </details>
      </section>
    </div>
  );
}
