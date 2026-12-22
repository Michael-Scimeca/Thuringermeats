"use client";

import { useEffect, useState } from "react";
import { DEFAULT_COMMS, type SmsSettings } from "@/lib/comms-settings";
import s from "./AdminSubPanels.module.css";

const TOKENS = ["{name}", "{orderNumber}", "{mode}", "{pickupTime}", "{total}", "{address}"];

function renderSample(template: string) {
  const vars: Record<string, string> = {
    name: "Sarah",
    orderNumber: "#TM-1042",
    mode: "counter pickup",
    pickupTime: "Tomorrow · 2:00 PM – 5:00 PM",
    total: "$128.45",
    address: "112 N Vail Ave, Arlington Heights",
  };
  return template
    .replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

export function SmsTemplatesPanel() {
  const [sms, setSms] = useState<SmsSettings>(DEFAULT_COMMS.sms);
  const [configured, setConfigured] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testPhone, setTestPhone] = useState("(847) 555-0142");
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/comms", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { sms?: SmsSettings; services?: { smsProvider?: { configured?: boolean } } } | null) => {
        if (!active) return;
        if (data?.sms) setSms({ ...DEFAULT_COMMS.sms, ...data.sms });
        setConfigured(Boolean(data?.services?.smsProvider?.configured));
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleSave() {
    setSaving(true);
    setStatus(null);
    try {
      const res = await fetch("/api/admin/comms", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sms }),
      });
      if (!res.ok) throw new Error();
      setStatus({ ok: true, text: "Saved SMS templates ✓ — Future order texts will use your updated copy." });
    } catch {
      setStatus({ ok: false, text: "Could not save SMS templates." });
    } finally {
      setSaving(false);
    }
  }

  async function sendTest(templateId: keyof SmsSettings) {
    setStatus(null);
    try {
      const res = await fetch("/api/admin/comms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "test_sms",
          to: testPhone,
          templateId,
          bodyText: renderSample(sms[templateId]),
        }),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string };
      if (!res.ok || !data.ok) throw new Error();
      setStatus({ ok: true, text: data.message ?? "Logged test SMS." });
    } catch {
      setStatus({ ok: false, text: "Could not send test SMS." });
    }
  }

  const cards: { key: keyof SmsSettings; step: string; title: string }[] = [
    { key: "orderConfirmed", step: "1 · Sent Instantly on Checkout", title: "Order Confirmed Text" },
    { key: "orderReady", step: "2 · Sent When Marked Ready", title: "Order Ready for Pickup Text" },
    { key: "deliveryEnRoute", step: "3 · Mon–Thu Van Dispatch", title: "Delivery Van En Route Text" },
  ];

  return (
    <div className={s.stack}>
      <section className={s.card}>
        <div className={s.cardHead}>
          <div>
            <h2 className={s.cardTitle}>Automated Order Text Messages (SMS)</h2>
            <p className={s.muted}>
              Edit the exact SMS messages sent when a customer places an order, when their cuts are weighed &amp; ready,
              and when the refrigerated delivery van heads out.
            </p>
          </div>
          <div className={s.headBtns}>
            <span className={configured ? s.badgeOk : s.badgeWarn}>
              {configured ? "● SMS Provider Live" : "○ Dry-Run Mode (Dev Outbox)"}
            </span>
            <button
              type="button"
              className={s.ghostBtn}
              onClick={() => setSms(DEFAULT_COMMS.sms)}
              disabled={saving}
            >
              Reset Defaults
            </button>
            <button
              type="button"
              className="tm-btn tm-btn-primary"
              onClick={() => void handleSave()}
              disabled={saving || loading}
            >
              {saving ? "Saving…" : "Save Changes"}
            </button>
          </div>
        </div>

        <div className={s.testBar}>
          <label className={s.inlineField}>
            <span>Test phone number:</span>
            <input
              type="tel"
              className={s.input}
              value={testPhone}
              onChange={(e) => setTestPhone(e.target.value)}
            />
          </label>
          <div className={s.tokenRow}>
            <span>Tokens:</span>
            {TOKENS.map((t) => (
              <code key={t} className={s.tokenChip}>{t}</code>
            ))}
          </div>
        </div>

        {status && <div className={status.ok ? s.bannerOk : s.bannerErr}>{status.text}</div>}
      </section>

      <div className={s.smsGrid}>
        {cards.map((c) => {
          const preview = renderSample(sms[c.key]);
          const segments = Math.max(1, Math.ceil(preview.length / 160));
          return (
            <article key={c.key} className={s.card}>
              <div className={s.cardHead}>
                <div>
                  <span className={s.stepBadge}>{c.step}</span>
                  <h3 className={s.emailTitle}>{c.title}</h3>
                </div>
                <button type="button" className={s.ghostBtn} onClick={() => void sendTest(c.key)}>
                  Send Test SMS
                </button>
              </div>

              <textarea
                rows={4}
                className={s.textarea}
                value={sms[c.key]}
                onChange={(e) => setSms((prev) => ({ ...prev, [c.key]: e.target.value }))}
                disabled={loading || saving}
              />

              <div className={s.smsPreviewBox}>
                <div className={s.smsPreviewMeta}>
                  <span>Live Customer Preview</span>
                  <span>{preview.length} chars · {segments} SMS {segments === 1 ? "segment" : "segments"}</span>
                </div>
                <div className={s.smsBubble}>{preview}</div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
