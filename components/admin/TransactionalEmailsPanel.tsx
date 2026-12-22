"use client";

import Link from "next/link";
import { useState } from "react";
import {
  EMAIL_ADDRESSES,
  EMAIL_DNS_RECORDS,
  EMAIL_DOMAIN,
  EMAIL_ROLLOUT_STEPS,
  MARKETING_SUBDOMAIN,
  SENDING_SUBDOMAIN,
} from "@/lib/email-plan";
import { shop } from "@/lib/site";
import s from "./AdminSubPanels.module.css";

interface EmailTemplate {
  id: string;
  code: string;
  label: string;
  badge: string;
  description: string;
  subject: string;
  preheader: string;
  heading: string;
  body: string[];
  ctaLabel: string;
  ctaHref: string;
}

const TEMPLATES: EmailTemplate[] = [
  {
    id: "welcome",
    code: "01",
    label: "Welcome Email",
    badge: "NEW ACCOUNT",
    description: "Sent immediately when a shopper registers an account at Thuringer Meats.",
    subject: "Welcome to Thuringer Meats — Arlington Heights Butchers Since 1973",
    preheader: "Your counter profile, saved cuts, and delivery preferences are ready.",
    heading: "Welcome to the counter, Sarah.",
    body: [
      "Thanks for creating your Thuringer Meats account. You can now reorder your favorite cuts in one click, save your delivery address around Arlington Heights, and track every ticket as our butchers trim and weigh it.",
      "Stop by 624 Arthur Ave Mon–Fri 9am–5pm or Sat 9am–4pm, or schedule Mon–Thu refrigerated van delivery.",
    ],
    ctaLabel: "Browse the Counter",
    ctaHref: "/order",
  },
  {
    id: "verify",
    code: "02",
    label: "Verify Email",
    badge: "AUTH · SIGN UP",
    description: "Sent on registration with a 24-hour signed verification link.",
    subject: "Confirm your email address — Thuringer Meats",
    preheader: "Click once to verify your Thuringer Meats account.",
    heading: "Confirm your email address",
    body: [
      "Please verify your email address so we can send order confirmations, weighed ticket alerts, and restock notifications.",
      "This link expires in 24 hours. If you didn't create an account, you can safely ignore this message.",
    ],
    ctaLabel: "Verify Email Address",
    ctaHref: "/verify-email",
  },
  {
    id: "reset",
    code: "03",
    label: "Reset Password",
    badge: "AUTH · RECOVERY",
    description: "Sent from Forgot Password with a 1-hour secure recovery link.",
    subject: "Reset your Thuringer Meats password",
    preheader: "1-hour password reset link for your account.",
    heading: "Reset your password",
    body: [
      "We received a request to reset the password for your Thuringer Meats account.",
      "Use the button below within the next 60 minutes to choose a new password.",
    ],
    ctaLabel: "Choose New Password",
    ctaHref: "/reset-password",
  },
  {
    id: "order-confirmed",
    code: "04",
    label: "Order Confirmed",
    badge: "CHECKOUT RECEIPT",
    description: "Itemized cut list, pickup or delivery window, and weigh-at-counter notice.",
    subject: "Order #TM-1042 received — Thuringer Meats",
    preheader: "Our butchers have your cut list for 624 Arthur Ave.",
    heading: "We've got your order, #TM-1042",
    body: [
      "2× Bone-In Ribeye (1.5\" thick) · 3 lb Homemade Smoked Thuringer · 4× Triple Play Burgers.",
      "Because every cut is trimmed fresh to order, exact pricing is finalized on our counter scale. We'll notify you as soon as it's wrapped and ready.",
    ],
    ctaLabel: "Track Order Status",
    ctaHref: "/account",
  },
  {
    id: "order-ready",
    code: "05",
    label: "Order Ready for Pickup",
    badge: "PICKUP ALERT",
    description: "Sent automatically alongside SMS when staff mark a ticket Weighed & Ready.",
    subject: "Your Thuringer Meats order #TM-1042 is weighed & ready!",
    preheader: "Ready at 624 Arthur Ave, Arlington Heights — pay at pickup.",
    heading: "Cut, weighed & wrapped for pickup",
    body: [
      "Your cuts are packed and waiting in our cooler at 624 Arthur Ave, Arlington Heights, IL 60005.",
      "Weighed ticket total: $128.45. Pay at the counter when you pick up — call (847) 253-4111 if you're running late.",
    ],
    ctaLabel: "View Ticket Details",
    ctaHref: "/account",
  },
  {
    id: "restock",
    code: "06",
    label: "Restock Alert Filled",
    badge: "BACK IN STOCK",
    description: "Sent when staff mark a customer's requested seasonal cut back in the case.",
    subject: "Back in the butcher case: Bone-In Cowboy Ribeye",
    preheader: "Freshly trimmed cuts are back at Thuringer Meats.",
    heading: "Your requested cut is back!",
    body: [
      "Good news — Bone-In Cowboy Ribeye is freshly cut and back in our Arlington Heights display case today.",
      "Reserve yours online for counter pickup or Mon–Thu local delivery before it sells through.",
    ],
    ctaLabel: "Reserve Now",
    ctaHref: "/order",
  },
  {
    id: "newsletter",
    code: "07",
    label: "Weekly Butcher Dispatch",
    badge: "NEWSLETTER",
    description: "Sent when a shopper opts into weekly specials & holiday roast reminders.",
    subject: "You're on the Thuringer Meats Butcher List",
    preheader: "First dibs on holiday standing rib roasts, smoked specials & recipes.",
    heading: "Welcome to the Butcher List",
    body: [
      "You'll receive our seasonal standing rib roast and boneless turducken pre-order openings, plus fresh smokehouse specials from 624 Arthur Ave.",
    ],
    ctaLabel: "See Weekly Specials",
    ctaHref: "/specials",
  },
  {
    id: "final-receipt",
    code: "08",
    label: "Final Weighed Receipt",
    badge: "PICKUP SETTLED",
    description: "Itemized scale-weight receipt logged after counter settlement or delivery drop-off.",
    subject: "Final Receipt for Order #TM-1042 — Thuringer Meats",
    preheader: "Thank you for supporting your neighborhood butcher since 1973.",
    heading: "Thank you for shopping local!",
    body: [
      "Scale-verified weights: Bone-In Ribeye (2.42 lb) · Smoked Thuringer (3.08 lb) · Triple Play Burgers (4 pk). Total settled: $128.45.",
      "Need cooking temps or pan-sauce ideas? Check our Butcher Cut Guide & Recipes anytime.",
    ],
    ctaLabel: "Open Cut Guide",
    ctaHref: "/cut-guide",
  },
];

export function TransactionalEmailsPanel() {
  const [section, setSection] = useState<"all" | "plan" | "templates">("all");
  const [activeId, setActiveId] = useState<string>("all");
  const [testTo, setTestTo] = useState("sarah@example.com");
  const [sending, setSending] = useState(false);
  const [copiedHost, setCopiedHost] = useState("");
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const visible = activeId === "all" ? TEMPLATES : TEMPLATES.filter((t) => t.id === activeId);

  function copyValue(key: string, value: string) {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedHost(key);
    window.setTimeout(() => setCopiedHost((prev) => (prev === key ? "" : prev)), 2000);
  }

  async function sendTest(tpl: EmailTemplate) {
    setSending(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/comms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "test_email",
          to: testTo,
          templateId: tpl.id,
          subject: tpl.subject,
          bodyText: `${tpl.heading}\n\n${tpl.body.join("\n\n")}`,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string; error?: string };
      if (!res.ok || !data.ok) throw new Error(data.error);
      setFeedback({ ok: true, text: data.message ?? "Logged test email to Dev Outbox." });
    } catch {
      setFeedback({ ok: false, text: "Could not send test email." });
    } finally {
      setSending(false);
    }
  }

  return (
    <div className={s.stack}>
      {/* Sub-view switcher */}
      <div className={s.filterPills}>
        <button
          type="button"
          className={s.pillBtn}
          data-active={section === "all" || undefined}
          onClick={() => setSection("all")}
        >
          Overview (Plan + Templates)
        </button>
        <button
          type="button"
          className={s.pillBtn}
          data-active={section === "plan" || undefined}
          onClick={() => setSection("plan")}
        >
          Email Setup Plan &amp; DNS
        </button>
        <button
          type="button"
          className={s.pillBtn}
          data-active={section === "templates" || undefined}
          onClick={() => setSection("templates")}
        >
          Transactional Templates ({TEMPLATES.length})
        </button>
      </div>

      {/* HOW EMAIL WILL BE SET UP — ARCHITECTURE & ROLLOUT PLAN */}
      {(section === "all" || section === "plan") && (
        <section className={s.card} aria-labelledby="email-plan-heading">
          <div className={s.cardHead}>
            <div>
              <h2 id="email-plan-heading" className={s.cardTitle}>How email will be set up</h2>
              <p className={s.muted}>
                This is the plan for Thuringer Meats&apos; email — from the website&apos;s order emails on{" "}
                <code>{SENDING_SUBDOMAIN}</code> to every employee&apos;s inbox on <code>{EMAIL_DOMAIN}</code>. It
                describes what will be set up before DNS cutover. None of it is live yet.
              </p>
            </div>
            <span className={s.badgeWarn}>Planned · Not Live Yet</span>
          </div>

          <div className={s.planTableWrap}>
            <table className={s.planTable}>
              <thead>
                <tr>
                  <th>Address</th>
                  <th>Purpose</th>
                  <th>Where it is used on the site</th>
                  <th>Routing</th>
                </tr>
              </thead>
              <tbody>
                {EMAIL_ADDRESSES.map((row) => {
                  const [local] = row.address.split("@");
                  return (
                    <tr key={row.address}>
                      <td>
                        <strong className={s.planAddr}>{local}@</strong>
                        <span className={s.planDomain}>@{row.address.split("@")[1]}</span>
                      </td>
                      <td>{row.purpose}</td>
                      <td className={s.planWhere}>{row.whereUsed}</td>
                      <td>
                        <span className={s.planRouteBadge}>{row.mailboxType}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <ol className={s.planSteps}>
            {EMAIL_ROLLOUT_STEPS.map((step) => (
              <li key={step.num} className={s.planStepRow}>
                <span className={s.planStepNum}>{step.num}</span>
                <h3 className={s.planStepTitle}>{step.title}</h3>
                <p className={s.planStepBody}>{step.body}</p>
              </li>
            ))}
          </ol>

          {/* DNS & Resend Verification Blueprint */}
          <div className={s.dnsBlock}>
            <div className={s.cardHead}>
              <div>
                <h3 className={s.dnsHeading}>DNS Records Ready for Cutover ({EMAIL_DOMAIN})</h3>
                <p className={s.muted}>
                  Root domain routes staff mail via Google Workspace; transactional orders send via Resend on{" "}
                  <code>{SENDING_SUBDOMAIN}</code> and newsletters via <code>{MARKETING_SUBDOMAIN}</code>.
                </p>
              </div>
              <span className={s.badgeOk}>Reply-To: orders@{EMAIL_DOMAIN}</span>
            </div>

            <div className={s.tableWrap}>
              <table className={s.table}>
                <thead>
                  <tr>
                    <th>Type</th>
                    <th>Host</th>
                    <th>Value</th>
                    <th>Purpose</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {EMAIL_DNS_RECORDS.map((rec) => {
                    const key = `${rec.type}-${rec.host}`;
                    return (
                      <tr key={key}>
                        <td><strong className={s.goldText}>{rec.type}</strong></td>
                        <td><code>{rec.host}</code></td>
                        <td><code className={s.dnsVal}>{rec.value}</code></td>
                        <td className={s.muted}>{rec.purpose}</td>
                        <td>
                          <button
                            type="button"
                            className={s.ghostBtn}
                            onClick={() => copyValue(key, rec.value)}
                          >
                            {copiedHost === key ? "Copied ✓" : "Copy"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {(section === "all" || section === "templates") && (
        <>
          <section className={s.card}>
            <div className={s.cardHead}>
              <div>
                <h2 className={s.cardTitle}>Automated Transactional Emails ({TEMPLATES.length})</h2>
                <p className={s.muted}>
                  Preview every customer lifecycle email sent by Thuringer Meats and fire test copies straight into the{" "}
                  <Link href="/dev/outbox" className={s.inlineGold}>Dev Email Outbox →</Link>
                </p>
              </div>
              <div className={s.testBar}>
                <input
                  type="email"
                  className={s.input}
                  value={testTo}
                  onChange={(e) => setTestTo(e.target.value)}
                  placeholder="Recipient email…"
                  aria-label="Test email recipient"
                />
              </div>
            </div>

            <div className={s.filterPills}>
              <button
                type="button"
                className={s.pillBtn}
                data-active={activeId === "all" || undefined}
                onClick={() => setActiveId("all")}
              >
                All ({TEMPLATES.length})
              </button>
              {TEMPLATES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={s.pillBtn}
                  data-active={activeId === t.id || undefined}
                  onClick={() => setActiveId(t.id)}
                >
                  {t.code} · {t.label}
                </button>
              ))}
            </div>

            {feedback && <div className={feedback.ok ? s.bannerOk : s.bannerErr}>{feedback.text}</div>}
          </section>

          <div className={s.emailGrid}>
            {visible.map((tpl) => (
              <article key={tpl.id} className={s.emailCard}>
                <div className={s.emailCardTop}>
                  <div>
                    <span className={s.stepBadge}>{tpl.code} · {tpl.badge}</span>
                    <h3 className={s.emailTitle}>{tpl.label}</h3>
                    <p className={s.muted}>{tpl.description}</p>
                  </div>
                  <button
                    type="button"
                    className={s.ghostBtn}
                    disabled={sending}
                    onClick={() => void sendTest(tpl)}
                  >
                    Send Test
                  </button>
                </div>

                <div className={s.emailMeta}>
                  <div><strong>Subject:</strong> {tpl.subject}</div>
                  <div><strong>Preview:</strong> {tpl.preheader}</div>
                </div>

                <div className={s.emailCanvas}>
                  <div className={s.emailBrandBar}>
                    <span>THURINGER MEATS</span>
                    <small>EST. 1973 · ARLINGTON HEIGHTS</small>
                  </div>
                  <div className={s.emailCanvasBody}>
                    <h4>{tpl.heading}</h4>
                    {tpl.body.map((p, i) => (
                      <p key={i}>{p}</p>
                    ))}
                    <Link href={tpl.ctaHref} className={s.emailCta}>
                      {tpl.ctaLabel}
                    </Link>
                  </div>
                  <div className={s.emailCanvasFoot}>
                    {shop.name} · {shop.street}, {shop.city} · {shop.phone}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
