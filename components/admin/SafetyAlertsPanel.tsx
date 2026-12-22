"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { DEFAULT_COMMS, type SafetyChecklistState } from "@/lib/comms-settings";
import s from "./AdminSubPanels.module.css";

interface SafetyPayload {
  checkedAt: string;
  safetyChecklist: SafetyChecklistState;
  services: {
    postgres: { ok: boolean; ms: number };
    ordersStore: { ok: boolean; ms: number };
    emailOutbox: { ok: boolean; count: number; liveProvider: boolean };
    smsProvider: { configured: boolean };
  };
  security: {
    activeStaffCount: number;
    recentPinFailures: number;
    sessionSecretSet: boolean;
    godModeDevOnly: boolean;
  };
  sensitiveEvents: {
    id: number;
    staffName: string;
    role: string;
    action: string;
    target: string | null;
    createdAt: string;
  }[];
}

const CHECKLIST_ITEMS: { key: keyof Omit<SafetyChecklistState, "updatedAt" | "updatedBy">; label: string; help: string }[] = [
  { key: "privateRepoDone", label: "GitHub Repository Private & Protected", help: "Source code & customer order routes kept private." },
  { key: "ownerAdminPinDone", label: "Owner Admin Password & Counter PIN Configured", help: "Dedicated owner account created via /admin/login." },
  { key: "domainAutoRenewDone", label: "thuringermeats.com Auto-Renew & Transfer Lock On", help: "Prevents accidental domain expiration." },
  { key: "holidayHoursChecked", label: "Christmas & New Year Hours Verified in lib/site.ts", help: "Synced to Header popup, Contact page, and Google JSON-LD." },
  { key: "scaleCalibrationDone", label: "Butcher Counter Scale Check Completed", help: "Monthly tare & calibration check for exact weighed tickets." },
  { key: "dailyBackupExported", label: "Weekly Customer & Order Backup Downloaded", help: "Keep an offline JSON snapshot for accounting and emergencies." },
];

export function SafetyAlertsPanel({ onOpenStaff }: { onOpenStaff: () => void }) {
  const [data, setData] = useState<SafetyPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [checklist, setChecklist] = useState<SafetyChecklistState>(DEFAULT_COMMS.safetyChecklist);
  const [alertEmail, setAlertEmail] = useState("orders@thuringermeats.com");
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/comms", { cache: "no-store" });
      if (res.ok) {
        const json = (await res.json()) as SafetyPayload;
        setData(json);
        if (json.safetyChecklist) setChecklist(json.safetyChecklist);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/comms", { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<SafetyPayload>) : null))
      .then((json) => {
        if (!active) return;
        if (json) {
          setData(json);
          if (json.safetyChecklist) setChecklist(json.safetyChecklist);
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

  async function toggleCheck(key: keyof Omit<SafetyChecklistState, "updatedAt" | "updatedBy">) {
    const next = { ...checklist, [key]: !checklist[key] };
    setChecklist(next);
    await fetch("/api/admin/comms", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ safetyChecklist: { [key]: next[key] } }),
    });
  }

  async function sendTestAlert() {
    setNotice(null);
    const res = await fetch("/api/admin/comms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "test_alert", to: alertEmail }),
    });
    const json = (await res.json()) as { ok?: boolean; message?: string };
    setNotice({ ok: Boolean(json.ok), text: json.message ?? "Safety test alert logged." });
  }

  async function downloadBackup() {
    const [ordersRes, ovRes, seoRes] = await Promise.all([
      fetch("/api/orders", { cache: "no-store" }),
      fetch("/api/admin/overview", { cache: "no-store" }),
      fetch("/api/admin/seo", { cache: "no-store" }),
    ]);
    const payload = {
      exportedAt: new Date().toISOString(),
      shop: "Thuringer Meats",
      orders: ordersRes.ok ? await ordersRes.json() : [],
      overview: ovRes.ok ? await ovRes.json() : null,
      seo: seoRes.ok ? await seoRes.json() : null,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `thuringer-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    await toggleCheck("dailyBackupExported");
    setNotice({ ok: true, text: "Downloaded full JSON backup (orders, customers, staff, audit & SEO)." });
  }

  const completedCount = CHECKLIST_ITEMS.filter((i) => checklist[i.key]).length;

  return (
    <div className={s.stack}>
      {/* Live Service Health */}
      <section className={s.card}>
        <div className={s.cardHead}>
          <div>
            <h2 className={s.cardTitle}>Live System Health &amp; Safety Monitors</h2>
            <p className={s.muted}>
              Real-time status for Postgres accounts/audit DB, order tickets, email/SMS providers, and counter security.
            </p>
          </div>
          <div className={s.headBtns}>
            <button type="button" className={s.ghostBtn} onClick={() => void load()}>
              ↻ Re-check
            </button>
            <button type="button" className="tm-btn tm-btn-primary" onClick={() => void downloadBackup()}>
              ⬇ Export JSON Backup
            </button>
          </div>
        </div>

        <div className={s.healthGrid}>
          <div className={s.healthTile}>
            <span>Postgres Database (PGlite)</span>
            <strong className={s.textGreen}>
              {loading ? "Checking…" : data?.services.postgres.ok ? `● Online (${data.services.postgres.ms}ms)` : "Offline"}
            </strong>
          </div>
          <div className={s.healthTile}>
            <span>Active Staff Accounts</span>
            <strong>{data?.security.activeStaffCount ?? 0}</strong>
          </div>
          <div className={s.healthTile}>
            <span>Recent PIN / Sign-in Failures</span>
            <strong className={(data?.security.recentPinFailures ?? 0) > 3 ? s.textWarn : s.textGreen}>
              {data?.security.recentPinFailures ?? 0}
            </strong>
          </div>
          <div className={s.healthTile}>
            <span>Email Outbox / Provider</span>
            <strong>
              {data?.services.emailOutbox.liveProvider ? "● Resend Live" : `○ Dev Outbox (${data?.services.emailOutbox.count ?? 0})`}
            </strong>
          </div>
        </div>

        <div className={s.testBar}>
          <label className={s.inlineField}>
            <span>Owner Alert Email:</span>
            <input type="email" className={s.input} value={alertEmail} onChange={(e) => setAlertEmail(e.target.value)} />
          </label>
          <button type="button" className={s.ghostBtn} onClick={() => void sendTestAlert()}>
            Send Test Safety Alert
          </button>
          <button type="button" className={s.ghostBtn} onClick={onOpenStaff}>
            Open Staff &amp; Audit →
          </button>
          <Link href="/dev/outbox" className={s.ghostBtn}>
            Inspect Outbox →
          </Link>
        </div>

        {notice && <div className={notice.ok ? s.bannerOk : s.bannerErr}>{notice.text}</div>}
      </section>

      {/* Owner Readiness Checklist */}
      <section className={s.card}>
        <div className={s.cardHead}>
          <div>
            <h2 className={s.cardTitle}>
              Owner Readiness Checklist ({completedCount}/{CHECKLIST_ITEMS.length})
            </h2>
            <p className={s.muted}>
              Saved directly to <code>lib/comms-settings.json</code>.
              {checklist.updatedBy && checklist.updatedAt
                ? ` Last updated by ${checklist.updatedBy} on ${new Date(checklist.updatedAt).toLocaleString()}.`
                : ""}
            </p>
          </div>
        </div>
        <ul className={s.checkList}>
          {CHECKLIST_ITEMS.map((item) => (
            <li key={item.key}>
              <label className={s.checkRow}>
                <input
                  type="checkbox"
                  checked={checklist[item.key]}
                  onChange={() => void toggleCheck(item.key)}
                />
                <div>
                  <strong>{item.label}</strong>
                  <p>{item.help}</p>
                </div>
              </label>
            </li>
          ))}
        </ul>
      </section>

      {/* Recent Sensitive Audit Events */}
      <section className={s.card}>
        <h2 className={s.cardTitle}>Recent Security &amp; Audit Events</h2>
        {!data?.sensitiveEvents.length ? (
          <p className={s.muted}>No audit events logged yet.</p>
        ) : (
          <div className={s.tableWrap}>
            <table className={s.table}>
              <thead>
                <tr><th>Staff</th><th>Role</th><th>Action</th><th>Target</th><th>When</th></tr>
              </thead>
              <tbody>
                {data.sensitiveEvents.map((ev) => (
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
      </section>
    </div>
  );
}
