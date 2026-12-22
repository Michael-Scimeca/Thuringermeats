"use client";

import { useEffect, useState } from "react";
import { alignOptions, ornamentOptions, logoControls, logoValue, logoVar, type LogoSettings } from "@/lib/logo-lockup";

/** Development-only panel: sliders for the header logo, shown live, saved to lib/logo-settings.json. */
export function LogoTuner({ saved }: { saved: LogoSettings }) {
  const [open, setOpen] = useState(false);
  const [s, setS] = useState(saved);
  const [phone, setPhone] = useState(false);
  const [status, setStatus] = useState("");

  useEffect(() => {
    for (const el of document.querySelectorAll<HTMLElement>(".tm-logo")) {
      for (const [k, v] of Object.entries(s)) el.style.setProperty(logoVar(k as keyof LogoSettings), logoValue(k as keyof LogoSettings, v));
      el.dataset.orn = s.ornament;
      el.style.zoom = phone ? String(s.phoneScale) : "";
    }
  }, [s, phone]);

  const set = (key: keyof LogoSettings, value: number | string) => { setS((p) => ({ ...p, [key]: value })); setStatus(""); };

  async function save() {
    setStatus("Saving…");
    const r = await fetch("/api/logo-settings", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(s) });
    setStatus(r.ok ? "Saved. This is now the logo on every page." : "Could not save. Is the dev server running?");
  }

  if (!open) return <button className="tm-tune-open" type="button" onClick={() => setOpen(true)}>Logo</button>;

  return (
    <aside className="tm-tune" aria-label="Logo controls">
      <header>
        <h2>Logo</h2>
        <button type="button" onClick={() => setOpen(false)}>Close</button>
      </header>
      <fieldset>
        <legend>Line up</legend>
        <div className="tm-tune-seg">
          {alignOptions.map((o) => (
            <button key={o.value} type="button" aria-pressed={s.align === o.value} onClick={() => set("align", o.value)}>{o.label}</button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>Beside MEATS</legend>
        <div className="tm-tune-seg tm-tune-wrap">
          {ornamentOptions.map((o) => (
            <button key={o.value} type="button" aria-pressed={s.ornament === o.value} onClick={() => set("ornament", o.value)}>{o.label}</button>
          ))}
        </div>
      </fieldset>
      {logoControls.map((g) => (
        <fieldset key={g.group}>
          <legend>{g.group}</legend>
          {g.items.map((c) => (
            <label key={c.key}>
              {c.label}
              <input type="number" value={s[c.key]} min={c.min} max={c.max} step={c.step} onChange={(e) => set(c.key, Number(e.target.value))} />
              <input type="range" value={s[c.key]} min={c.min} max={c.max} step={c.step} onChange={(e) => set(c.key, Number(e.target.value))} />
            </label>
          ))}
          {g.group === "Phone" && (
            <label className="tm-tune-check"><input type="checkbox" checked={phone} onChange={(e) => setPhone(e.target.checked)} /> Preview the phone size here</label>
          )}
        </fieldset>
      ))}
      <div className="tm-tune-actions">
        <button className="primary" type="button" onClick={save}>Save</button>
        <button type="button" onClick={() => { setS(saved); setStatus("Back to the last saved version."); }}>Undo changes</button>
        <button type="button" onClick={() => { navigator.clipboard.writeText(JSON.stringify(s, null, 2)); setStatus("Copied the numbers."); }}>Copy numbers</button>
      </div>
      <p className="tm-tune-status" role="status">{status}</p>
    </aside>
  );
}
