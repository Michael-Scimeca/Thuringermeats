"use client";

import { useEffect, useState } from "react";
import {
  CATEGORY_ICON_PRESETS,
  categoryIconSettings,
  categoryIconVars,
  DEFAULT_CATEGORY_ICON_SETTINGS,
  type CategoryIconSettings,
} from "@/lib/category-icons";
import s from "./CategoryIconTuner.module.css";

function applyCategoryIconVars(settings: CategoryIconSettings) {
  const root = document.documentElement;
  const vars = categoryIconVars(settings);
  for (const [k, v] of Object.entries(vars)) {
    root.style.setProperty(k, v);
  }
}

function ColorRow({
  label,
  value,
  disabled = false,
  onChange,
}: {
  label: string;
  value: string;
  disabled?: boolean;
  onChange: (hex: string) => void;
}) {
  const [draft, setDraft] = useState(value);
  const [focused, setFocused] = useState(false);
  const shown = focused ? draft : value;

  return (
    <div className={s.colorRow} data-disabled={disabled || undefined}>
      <span>{label}</span>
      <div className={s.colorInputs}>
        <input
          type="color"
          value={value}
          disabled={disabled}
          aria-label={label}
          onChange={(e) => onChange(e.target.value)}
        />
        <input
          type="text"
          className={s.hexInput}
          value={shown}
          disabled={disabled}
          maxLength={7}
          spellCheck={false}
          aria-label={`${label} hex`}
          onFocus={() => {
            setDraft(value);
            setFocused(true);
          }}
          onBlur={() => {
            setFocused(false);
            const trimmed = draft.trim();
            if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) onChange(trimmed.toLowerCase());
          }}
          onChange={(e) => {
            const v = e.target.value;
            setDraft(v);
            if (/^#[0-9a-fA-F]{6}$/.test(v.trim())) onChange(v.trim().toLowerCase());
          }}
        />
      </div>
    </div>
  );
}

export function CategoryIconTuner({
  showControls = false,
}: {
  showControls?: boolean;
}) {
  const [settings, setSettings] = useState<CategoryIconSettings>(categoryIconSettings);
  const [open, setOpen] = useState(false);
  const [saveMsg, setSaveMsg] = useState("");

  useEffect(() => {
    applyCategoryIconVars(settings);
  }, [settings]);

  function update<K extends keyof CategoryIconSettings>(key: K, val: CategoryIconSettings[K]) {
    setSettings((prev) => ({ ...prev, [key]: val }));
    setSaveMsg("");
  }

  async function saveToSite() {
    setSaveMsg("Saving…");
    try {
      const res = await fetch("/api/category-icon-settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      if (!res.ok) throw new Error();
      setSaveMsg("Saved to lib/category-icon-settings.json");
    } catch {
      setSaveMsg("Could not save (dev server only).");
    }
  }

  if (!showControls) return null;

  return (
    <>
      {!open && (
        <button
          type="button"
          className={`tm-tune-open ${s.openBtn}`}
          onClick={() => setOpen(true)}
        >
          🎨 Icon Colors
        </button>
      )}

      {open && (
        <aside className={`tm-tune ${s.panel}`} aria-label="Category SVG icon style controls">
          <header>
            <h2>🎨 Category SVG Icons</h2>
            <button type="button" onClick={() => setOpen(false)}>Close</button>
          </header>

          <fieldset>
            <legend>1-Click Color Presets</legend>
            <div className={s.presetGrid}>
              {CATEGORY_ICON_PRESETS.map((p) => (
                <button
                  key={p.name}
                  type="button"
                  className={s.presetBtn}
                  onClick={() => {
                    setSettings((prev) => ({ ...prev, ...p.vals }));
                    setSaveMsg("");
                  }}
                >
                  <span
                    className={s.presetDot}
                    style={{
                      background: p.vals.bgTransparent ? "transparent" : p.vals.bgColor,
                      borderColor: p.vals.borderColor,
                    }}
                  >
                    <i style={{ background: p.vals.inkColor }} />
                  </span>
                  <span>{p.name}</span>
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend>Default Circle &amp; SVG Colors</legend>
            <label className={s.checkRow}>
              <input
                type="checkbox"
                checked={settings.bgTransparent}
                onChange={(e) => update("bgTransparent", e.target.checked)}
              />
              <span>Transparent circle (hide background fill)</span>
            </label>
            <ColorRow
              label="Circle Background"
              value={settings.bgColor}
              disabled={settings.bgTransparent}
              onChange={(hex) => update("bgColor", hex)}
            />
            <ColorRow
              label="SVG Engraving Color"
              value={settings.inkColor}
              onChange={(hex) => update("inkColor", hex)}
            />
            <ColorRow
              label="Border Ring Color"
              value={settings.borderColor}
              onChange={(hex) => update("borderColor", hex)}
            />
          </fieldset>

          <fieldset>
            <legend>Selected / Active Category State</legend>
            <label className={s.checkRow}>
              <input
                type="checkbox"
                checked={settings.activeBgTransparent}
                onChange={(e) => update("activeBgTransparent", e.target.checked)}
              />
              <span>Transparent active circle</span>
            </label>
            <ColorRow
              label="Active Circle BG"
              value={settings.activeBgColor}
              disabled={settings.activeBgTransparent}
              onChange={(hex) => update("activeBgColor", hex)}
            />
            <ColorRow
              label="Active SVG Color"
              value={settings.activeInkColor}
              onChange={(hex) => update("activeInkColor", hex)}
            />
            <ColorRow
              label="Active Border Ring"
              value={settings.activeBorderColor}
              onChange={(hex) => update("activeBorderColor", hex)}
            />
          </fieldset>

          <fieldset>
            <legend>Size, Scale &amp; Shape</legend>
            <label className={s.sliderRow}>
              <span>Circle Size</span>
              <b>{settings.sizePx}px</b>
              <input
                type="range"
                min={28}
                max={68}
                step={1}
                value={settings.sizePx}
                onChange={(e) => update("sizePx", Number(e.target.value))}
              />
            </label>
            <label className={s.sliderRow}>
              <span>SVG Icon Scale</span>
              <b>{settings.iconScalePct}%</b>
              <input
                type="range"
                min={55}
                max={120}
                step={1}
                value={settings.iconScalePct}
                onChange={(e) => update("iconScalePct", Number(e.target.value))}
              />
            </label>
            <label className={s.sliderRow}>
              <span>Border Thickness</span>
              <b>{settings.borderWidthPx.toFixed(1)}px</b>
              <input
                type="range"
                min={0}
                max={4}
                step={0.5}
                value={settings.borderWidthPx}
                onChange={(e) => update("borderWidthPx", Number(e.target.value))}
              />
            </label>
            <label className={s.sliderRow}>
              <span>Corner Radius (Square ↔ Circle)</span>
              <b>{settings.radiusPct}%</b>
              <input
                type="range"
                min={0}
                max={50}
                step={2}
                value={settings.radiusPct}
                onChange={(e) => update("radiusPct", Number(e.target.value))}
              />
            </label>
          </fieldset>

          <div className={s.footBtns}>
            <button type="button" className={s.primaryBtn} onClick={() => void saveToSite()}>
              Save to Site
            </button>
            <button
              type="button"
              className={s.ghostBtn}
              onClick={() => {
                setSettings(DEFAULT_CATEGORY_ICON_SETTINGS);
                setSaveMsg("Reset to defaults.");
              }}
            >
              Reset
            </button>
          </div>
          {saveMsg && <p className="tm-tune-status" role="status">{saveMsg}</p>}
        </aside>
      )}
    </>
  );
}

