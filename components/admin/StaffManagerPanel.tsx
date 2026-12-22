"use client";

import { useState, type FormEvent } from "react";
import s from "./AdminSubPanels.module.css";

export interface StaffRow {
  id: string;
  name: string;
  username: string;
  email: string | null;
  role: string;
  active: boolean;
  createdAt: string;
}

const ROLES = [
  { value: "owner", label: "Owner (Full admin, backups, staff, refunds)" },
  { value: "manager", label: "Manager (Staff, customers, refunds, audit log)" },
  { value: "employee", label: "Employee (Counter orders, weighing, pickup & POS)" },
  { value: "butcher", label: "Butcher (Counter orders, weighing & cutting)" },
  { value: "cashier", label: "Cashier (Pickup counter & checkout)" },
] as const;

export function StaffManagerPanel({
  staff,
  onChanged,
}: {
  staff: StaffRow[];
  onChanged: () => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<string>("employee");
  const [pin, setPin] = useState("");
  const [password, setPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, username, email, role, pin, password }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string; staff?: StaffRow };
      if (!res.ok || !data.ok) {
        setFeedback({ ok: false, text: data.error ?? "Could not add staff member." });
        return;
      }
      setFeedback({
        ok: true,
        text: `Created ${data.staff?.name} (@${data.staff?.username}) with role "${data.staff?.role}".`,
      });
      setName("");
      setUsername("");
      setEmail("");
      setPin("");
      setPassword("");
      await onChanged();
    } catch {
      setFeedback({ ok: false, text: "Network error creating staff member." });
    } finally {
      setSaving(false);
    }
  }

  async function updateMember(id: string, patch: { role?: string; active?: boolean }) {
    setFeedback(null);
    const res = await fetch("/api/admin/staff", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...patch }),
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok || !data.ok) {
      setFeedback({ ok: false, text: data.error ?? "Could not update staff member." });
      return;
    }
    await onChanged();
  }

  return (
    <div className={s.stack}>
      <section className={s.card}>
        <div className={s.cardHead}>
          <div>
            <h2 className={s.cardTitle}>Active Staff Roster ({staff.length})</h2>
            <p className={s.muted}>
              Manage owners, managers, and counter employees. Each staff member signs in at <code>/admin/login</code>{" "}
              and unlocks the counter with their unique 4–6 digit PIN.
            </p>
          </div>
        </div>

        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead>
              <tr>
                <th>Name</th>
                <th>Username</th>
                <th>Role</th>
                <th>Email</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {staff.length === 0 ? (
                <tr>
                  <td colSpan={6} className={s.muted}>No staff records in Postgres yet. Add one below.</td>
                </tr>
              ) : (
                staff.map((st) => (
                  <tr key={st.id}>
                    <td><strong className={s.goldText}>{st.name}</strong></td>
                    <td><code>@{st.username}</code></td>
                    <td>
                      <select
                        className={s.input}
                        value={st.role}
                        aria-label={`Role for ${st.name}`}
                        onChange={(e) => void updateMember(st.id, { role: e.target.value })}
                      >
                        {ROLES.map((r) => (
                          <option key={r.value} value={r.value}>
                            {r.value.toUpperCase()}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>{st.email || "—"}</td>
                    <td>
                      <span className={st.active ? s.badgeOk : s.badgeWarn}>
                        {st.active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className={s.ghostBtn}
                        onClick={() => void updateMember(st.id, { active: !st.active })}
                      >
                        {st.active ? "Deactivate" : "Reactivate"}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <form className={s.card} onSubmit={handleCreate}>
        <div>
          <h2 className={s.cardTitle}>Add Staff / Employee</h2>
          <p className={s.muted}>
            Employees get access to the Pickup &amp; Pay Counter, Walk-In POS, and Live Order Queue while owner/manager-only
            actions (staff management, refunds, full backup) remain protected.
          </p>
        </div>

        <div className={s.gridThree}>
          <label className={s.field}>
            <span>Full Name *</span>
            <input className={s.input} value={name} onChange={(e) => setName(e.target.value)} required placeholder="e.g. Alex Counter" />
          </label>
          <label className={s.field}>
            <span>Staff Username *</span>
            <input className={s.input} value={username} onChange={(e) => setUsername(e.target.value)} required placeholder="e.g. alex" />
          </label>
          <label className={s.field}>
            <span>Role *</span>
            <select className={s.input} value={role} onChange={(e) => setRole(e.target.value)}>
              {ROLES.map((r) => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </select>
          </label>
        </div>

        <div className={s.gridThree}>
          <label className={s.field}>
            <span>Counter PIN (4–6 digits) *</span>
            <input className={s.input} inputMode="numeric" pattern="\d{4,6}" value={pin} onChange={(e) => setPin(e.target.value)} required placeholder="e.g. 2468" />
          </label>
          <label className={s.field}>
            <span>Email (optional)</span>
            <input type="email" className={s.input} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="alex@thuringermeats.com" />
          </label>
          <label className={s.field}>
            <span>Password (optional)</span>
            <input type="password" className={s.input} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="8+ chars for email login" />
          </label>
        </div>

        {feedback && <div className={feedback.ok ? s.bannerOk : s.bannerErr}>{feedback.text}</div>}

        <div>
          <button type="submit" className="tm-btn tm-btn-primary" disabled={saving}>
            {saving ? "Adding…" : "Add Staff Account"}
          </button>
        </div>
      </form>
    </div>
  );
}
