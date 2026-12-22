"use client";

import Image from "next/image";
import { useState } from "react";
import { normalizeHex } from "@/lib/backgrounds";
import {
  defaultVanSettings,
  vanFilterCss,
  vanGroundBgCss,
  type VanSettings,
} from "@/lib/van-settings";
import d from "./delivery.module.css";

function HexField({
  value,
  label,
  onChange,
}: {
  value: string;
  label: string;
  onChange: (hex: string) => void;
}) {
  const [draft, setDraft] = useState(value);
  const [focused, setFocused] = useState(false);
  const shown = focused ? draft : value;

  return (
    <input
      type="text"
      className="tm-bg-hex"
      aria-label={`${label} hex`}
      value={shown}
      maxLength={7}
      spellCheck={false}
      onFocus={() => {
        setDraft(value);
        setFocused(true);
      }}
      onBlur={() => {
        setFocused(false);
        const clean = normalizeHex(draft, value);
        setDraft(clean);
        if (clean !== value) onChange(clean);
      }}
      onChange={(e) => {
        const next = e.target.value;
        setDraft(next);
        if (/^#?[0-9a-f]{6}$/i.test(next.trim())) {
          onChange(normalizeHex(next, value));
        }
      }}
    />
  );
}

function RangeRow({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (n: number) => void;
}) {
  return (
    <label>
      {label}
      <input
        type="number"
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      <input
        type="range"
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}

/** Delivery hero van cutout with live dev-only UI controls for size, position, drop shadow, and ground shadow. */
export function DeliveryVan({
  saved,
  showControls = false,
}: {
  saved: VanSettings;
  showControls?: boolean;
}) {
  const [settings, setSettings] = useState<VanSettings>(saved);
  const [lastSaved, setLastSaved] = useState<VanSettings>(saved);
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState("");

  function update(patch: Partial<VanSettings>) {
    setSettings((prev) => ({ ...prev, ...patch }));
    setStatus("");
  }

  async function save() {
    setStatus("Saving…");
    try {
      const res = await fetch("/api/van-settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      if (!res.ok) throw new Error();
      const persisted = (await res.json()) as VanSettings;
      setSettings(persisted);
      setLastSaved(persisted);
      setStatus("Saved to lib/van-settings.json.");
    } catch {
      setStatus("Could not save. Is the dev server running?");
    }
  }

  const transformParts = [
    `translate(${settings.offsetX}px, ${settings.offsetY}px)`,
    settings.flip ? "scaleX(-1)" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <>
      <div className={d.vanStage}>
        <div
          className={d.vanBox}
          style={{
            width: `${settings.widthPct}%`,
            transform: transformParts,
          }}
        >
          {settings.groundEnabled && settings.groundOpacity > 0 && (
            <span
              className={d.vanGround}
              aria-hidden="true"
              style={{
                width: `${settings.groundWidth}%`,
                height: `${settings.groundHeight}px`,
                bottom: `${settings.groundY}px`,
                background: vanGroundBgCss(settings),
                filter: `blur(${settings.groundBlur}px)`,
              }}
            />
          )}
          <Image
            className={d.van}
            src="/photos/van-cutout-v2.png"
            alt="The Thuringer Meats refrigerated delivery van"
            width={2000}
            height={1125}
            sizes="(max-width: 900px) 100vw, 50vw"
            loading="eager"
            style={{
              maxHeight: `${settings.maxHeight}px`,
              filter: vanFilterCss(settings),
            }}
          />
        </div>
      </div>

      {showControls && !open && (
        <button
          className={`tm-tune-open ${d.vanTuneOpen}`}
          type="button"
          onClick={() => setOpen(true)}
        >
          Van size &amp; shadow
        </button>
      )}

      {showControls && open && (
        <aside className="tm-tune" aria-label="Van size and shadow controls">
          <header>
            <h2>Van image</h2>
            <button type="button" onClick={() => setOpen(false)}>Close</button>
          </header>

          <fieldset>
            <legend>Size &amp; position</legend>
            <RangeRow
              label="Width (%)"
              value={settings.widthPct}
              min={40}
              max={160}
              onChange={(v) => update({ widthPct: v })}
            />
            <RangeRow
              label="Max height (px)"
              value={settings.maxHeight}
              min={160}
              max={760}
              step={4}
              onChange={(v) => update({ maxHeight: v })}
            />
            <RangeRow
              label="Shift X (px)"
              value={settings.offsetX}
              min={-160}
              max={160}
              onChange={(v) => update({ offsetX: v })}
            />
            <RangeRow
              label="Shift Y (px)"
              value={settings.offsetY}
              min={-160}
              max={160}
              onChange={(v) => update({ offsetY: v })}
            />
            <label className="tm-tune-check">
              <input
                type="checkbox"
                checked={settings.flip}
                onChange={(e) => update({ flip: e.target.checked })}
              />
              Flip horizontal
            </label>
          </fieldset>

          <fieldset>
            <legend>Drop shadow</legend>
            <label className="tm-tune-check">
              <input
                type="checkbox"
                checked={settings.shadowEnabled}
                onChange={(e) => update({ shadowEnabled: e.target.checked })}
              />
              Show drop shadow
            </label>
            {settings.shadowEnabled && (
              <>
                <div className="tm-bg-row">
                  <div className="tm-bg-meta">
                    <span className="tm-bg-name">Color</span>
                  </div>
                  <div className="tm-bg-inputs">
                    <input
                      type="color"
                      className="tm-bg-swatch"
                      aria-label="Drop shadow color"
                      value={settings.shadowColor}
                      onChange={(e) => update({ shadowColor: normalizeHex(e.target.value, settings.shadowColor) })}
                    />
                    <HexField
                      value={settings.shadowColor}
                      label="Drop shadow"
                      onChange={(hex) => update({ shadowColor: hex })}
                    />
                  </div>
                </div>
                <RangeRow
                  label="Opacity"
                  value={settings.shadowOpacity}
                  min={0}
                  max={1}
                  step={0.05}
                  onChange={(v) => update({ shadowOpacity: v })}
                />
                <RangeRow
                  label="Offset X (px)"
                  value={settings.shadowX}
                  min={-50}
                  max={50}
                  onChange={(v) => update({ shadowX: v })}
                />
                <RangeRow
                  label="Offset Y (px)"
                  value={settings.shadowY}
                  min={-30}
                  max={80}
                  onChange={(v) => update({ shadowY: v })}
                />
                <RangeRow
                  label="Blur (px)"
                  value={settings.shadowBlur}
                  min={0}
                  max={100}
                  onChange={(v) => update({ shadowBlur: v })}
                />
              </>
            )}
          </fieldset>

          <fieldset>
            <legend>Ground shadow (under tires)</legend>
            <label className="tm-tune-check">
              <input
                type="checkbox"
                checked={settings.groundEnabled}
                onChange={(e) => update({ groundEnabled: e.target.checked })}
              />
              Show ground shadow
            </label>
            {settings.groundEnabled && (
              <>
                <RangeRow
                  label="Opacity"
                  value={settings.groundOpacity}
                  min={0}
                  max={1}
                  step={0.05}
                  onChange={(v) => update({ groundOpacity: v })}
                />
                <RangeRow
                  label="Width (%)"
                  value={settings.groundWidth}
                  min={30}
                  max={120}
                  onChange={(v) => update({ groundWidth: v })}
                />
                <RangeRow
                  label="Height (px)"
                  value={settings.groundHeight}
                  min={6}
                  max={80}
                  onChange={(v) => update({ groundHeight: v })}
                />
                <RangeRow
                  label="Blur (px)"
                  value={settings.groundBlur}
                  min={0}
                  max={60}
                  onChange={(v) => update({ groundBlur: v })}
                />
                <RangeRow
                  label="Vertical offset (px)"
                  value={settings.groundY}
                  min={-50}
                  max={50}
                  onChange={(v) => update({ groundY: v })}
                />
              </>
            )}
          </fieldset>

          <div className="tm-tune-actions">
            <button className="primary" type="button" onClick={save}>Save</button>
            <button
              type="button"
              onClick={() => {
                setSettings(lastSaved);
                setStatus("Reverted to last saved.");
              }}
            >
              Undo
            </button>
            <button
              type="button"
              onClick={() => {
                setSettings(defaultVanSettings);
                setStatus("Reset to defaults (click Save to keep).");
              }}
            >
              Reset
            </button>
          </div>
          <p className="tm-tune-status" role="status">{status}</p>
        </aside>
      )}
    </>
  );
}
