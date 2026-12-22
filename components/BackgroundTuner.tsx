"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  backgroundFields,
  backgroundPresets,
  deriveSurfaceShades,
  isLightHex,
  normalizeHex,
  normalizePathname,
  resolvePageBackground,
  sitePages,
  type BackgroundColorKey,
  type BackgroundPalette,
  type BackgroundSettings,
  type NavShadow,
  type ThemeMode,
} from "@/lib/backgrounds";
import { applyBackgroundToDocument } from "./BackgroundSync";

function HexInput({ value, label, onChange }: { value: string; label: string; onChange: (hex: string) => void }) {
  const [draft, setDraft] = useState(value);
  const [focused, setFocused] = useState(false);

  const shown = focused ? draft : value;

  return (
    <input
      type="text"
      className="tm-bg-hex"
      aria-label={`${label} hex color`}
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

function palettesEqual(a: BackgroundPalette, b: BackgroundPalette): boolean {
  return (
    a.theme === b.theme &&
    a.surface === b.surface &&
    a.surfaceRaised === b.surfaceRaised &&
    a.header === b.header &&
    a.footer === b.footer &&
    a.line === b.line &&
    a.borderAccent === b.borderAccent &&
    a.inputInk === b.inputInk &&
    a.inputPlaceholder === b.inputPlaceholder
  );
}

/** Development-only panel: live background color controls for all pages or any individual page, saved to lib/background-settings.json. */
export function BackgroundTuner({ saved }: { saved: BackgroundSettings }) {
  const pathname = normalizePathname(usePathname());
  const router = useRouter();

  const [open, setOpen] = useState(false);
  const [settings, setSettings] = useState<BackgroundSettings>(saved);
  const [lastSaved, setLastSaved] = useState<BackgroundSettings>(saved);
  const [scope, setScope] = useState<"all" | "page">("all");
  const [previewShadow, setPreviewShadow] = useState(false);
  const [status, setStatus] = useState("");

  const hasPageOverride = Boolean(settings.pages[pathname]);
  const editedPalette: BackgroundPalette =
    scope === "page" ? settings.pages[pathname] ?? settings.default : settings.default;
  const livePalette = resolvePageBackground(settings, pathname);

  useEffect(() => {
    applyBackgroundToDocument(livePalette, settings.navShadow);
  }, [livePalette, settings.navShadow]);

  useEffect(() => {
    if (open && previewShadow) document.documentElement.dataset.previewShadow = "true";
    else delete document.documentElement.dataset.previewShadow;
    return () => {
      delete document.documentElement.dataset.previewShadow;
    };
  }, [open, previewShadow]);

  const pageOptions = sitePages.some((p) => p.path === pathname)
    ? sitePages
    : [...sitePages, { path: pathname, label: pathname }];

  const currentPageLabel = pageOptions.find((p) => p.path === pathname)?.label ?? pathname;
  const overridePaths = Object.keys(settings.pages);

  function updatePalette(updater: (current: BackgroundPalette) => BackgroundPalette) {
    setSettings((prev) => {
      if (scope === "all") {
        return { ...prev, default: updater(prev.default) };
      }
      const base = prev.pages[pathname] ?? prev.default;
      return { ...prev, pages: { ...prev.pages, [pathname]: updater(base) } };
    });
    setStatus("");
  }

  function setColor(key: BackgroundColorKey, rawHex: string) {
    const hex = normalizeHex(rawHex, editedPalette[key]);
    updatePalette((curr) => ({
      ...curr,
      [key]: hex,
      ...(key === "surface" ? { theme: isLightHex(hex) ? "light" : "dark" } : {}),
    }));
  }

  function setTheme(theme: ThemeMode) {
    updatePalette((curr) => ({ ...curr, theme }));
  }

  function updateNavShadow(patch: Partial<NavShadow>) {
    setSettings((prev) => ({ ...prev, navShadow: { ...prev.navShadow, ...patch } }));
    setStatus("");
  }

  function applyPreset(palette: BackgroundPalette) {
    updatePalette(() => ({ ...palette }));
  }

  function matchCardsToPage() {
    updatePalette((curr) => ({ ...curr, ...deriveSurfaceShades(curr.surface) }));
    setStatus("Matched cards and borders to the page color.");
  }

  function clearPageOverride(targetPath: string) {
    setSettings((prev) => {
      const nextPages = { ...prev.pages };
      delete nextPages[targetPath];
      return { ...prev, pages: nextPages };
    });
    setStatus("This page now uses the All pages colors.");
  }

  function clearAllOverrides() {
    setSettings((prev) => ({ ...prev, pages: {} }));
    setScope("all");
    setStatus("Cleared all per-page overrides.");
  }

  async function save() {
    setStatus("Saving…");
    try {
      const r = await fetch("/api/background-settings", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(settings),
      });
      if (!r.ok) {
        setStatus("Could not save. Is the dev server running?");
        return;
      }
      const persisted = (await r.json()) as BackgroundSettings;
      setSettings(persisted);
      setLastSaved(persisted);
      router.refresh();
      setStatus(
        scope === "page" && persisted.pages[pathname]
          ? `Saved. ${currentPageLabel} now has its own background colors.`
          : "Saved. These background colors are now live across the site.",
      );
    } catch {
      setStatus("Could not save. Is the dev server running?");
    }
  }

  if (!open) {
    return (
      <button className="tm-tune-open tm-bg-open" type="button" onClick={() => setOpen(true)}>
        <i className="tm-bg-dot" style={{ background: livePalette.surface }} aria-hidden="true" />
        Backgrounds
      </button>
    );
  }

  return (
    <aside className="tm-tune tm-tune-left" aria-label="Background color controls">
      <header>
        <h2>Backgrounds</h2>
        <button type="button" onClick={() => setOpen(false)}>Close</button>
      </header>

      <fieldset>
        <legend>Apply to</legend>
        <div className="tm-tune-seg">
          <button type="button" aria-pressed={scope === "all"} onClick={() => setScope("all")}>
            All pages
          </button>
          <button type="button" aria-pressed={scope === "page"} onClick={() => setScope("page")}>
            This page
          </button>
        </div>
        <label className="tm-bg-select-row">
          <span>Page</span>
          <select
            value={pathname}
            onChange={(e) => {
              const target = e.target.value;
              if (target !== pathname) router.push(target);
            }}
          >
            {pageOptions.map((p) => (
              <option key={p.path} value={p.path}>
                {p.label} ({p.path}){settings.pages[p.path] ? " • custom" : ""}
              </option>
            ))}
          </select>
        </label>
        {scope === "all" && hasPageOverride && (
          <div className="tm-bg-note">
            <span>{currentPageLabel} has custom colors, so it won&apos;t show All pages edits until reset.</span>
            <button type="button" onClick={() => clearPageOverride(pathname)}>Use default here</button>
          </div>
        )}
        {scope === "page" && (
          <div className="tm-bg-note">
            {hasPageOverride ? (
              <>
                <span>Custom colors active on {currentPageLabel}.</span>
                <button type="button" onClick={() => clearPageOverride(pathname)}>Reset to All pages</button>
              </>
            ) : (
              <span>Inheriting All pages. Change any color below to customize only {currentPageLabel}.</span>
            )}
          </div>
        )}
      </fieldset>

      <fieldset>
        <legend>Presets</legend>
        <div className="tm-bg-presets">
          {backgroundPresets.map((preset) => (
            <button
              key={preset.name}
              type="button"
              aria-pressed={palettesEqual(editedPalette, preset.palette)}
              onClick={() => applyPreset(preset.palette)}
            >
              <span className="tm-bg-swatch" aria-hidden="true">
                <i style={{ background: preset.palette.surface }} />
                <i style={{ background: preset.palette.surfaceRaised }} />
              </span>
              {preset.name}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend>Colors</legend>
        <div className="tm-bg-fields">
          {backgroundFields.map((field) => (
            <div key={field.key} className="tm-bg-row">
              <div className="tm-bg-label">
                <span>{field.label}</span>
                <small>{field.hint}</small>
              </div>
              <input
                type="color"
                className="tm-bg-picker"
                aria-label={`${field.label} color picker`}
                value={editedPalette[field.key]}
                onChange={(e) => setColor(field.key, e.target.value)}
              />
              <HexInput
                value={editedPalette[field.key]}
                label={field.label}
                onChange={(hex) => setColor(field.key, hex)}
              />
            </div>
          ))}
        </div>
        <button className="tm-bg-helper" type="button" onClick={matchCardsToPage}>
          Match cards &amp; borders to page color
        </button>
      </fieldset>

      <fieldset>
        <legend>Nav bar shadow</legend>
        <label className="tm-tune-check">
          <input
            type="checkbox"
            checked={settings.navShadow.enabled}
            onChange={(e) => updateNavShadow({ enabled: e.target.checked })}
          />
          Show shadow when scrolling
        </label>
        {settings.navShadow.enabled && (
          <>
            <label className="tm-tune-check">
              <input
                type="checkbox"
                checked={previewShadow}
                onChange={(e) => setPreviewShadow(e.target.checked)}
              />
              Preview shadow at top of page
            </label>
            <div className="tm-bg-row" style={{ marginTop: "var(--space-2)" }}>
              <div className="tm-bg-label">
                <span>Shadow color</span>
              </div>
              <input
                type="color"
                className="tm-bg-picker"
                aria-label="Nav shadow color picker"
                value={settings.navShadow.color}
                onChange={(e) => updateNavShadow({ color: normalizeHex(e.target.value, settings.navShadow.color) })}
              />
              <HexInput
                value={settings.navShadow.color}
                label="Nav shadow"
                onChange={(hex) => updateNavShadow({ color: hex })}
              />
            </div>
            <label>
              Opacity (%)
              <input
                type="number"
                value={Math.round(settings.navShadow.opacity * 100)}
                min={0}
                max={100}
                step={1}
                onChange={(e) => updateNavShadow({ opacity: Math.min(1, Math.max(0, Number(e.target.value) / 100)) })}
              />
              <input
                type="range"
                value={Math.round(settings.navShadow.opacity * 100)}
                min={0}
                max={100}
                step={1}
                onChange={(e) => updateNavShadow({ opacity: Number(e.target.value) / 100 })}
              />
            </label>
            <label>
              Vertical offset (px)
              <input
                type="number"
                value={settings.navShadow.y}
                min={0}
                max={40}
                step={1}
                onChange={(e) => updateNavShadow({ y: Number(e.target.value) })}
              />
              <input
                type="range"
                value={settings.navShadow.y}
                min={0}
                max={40}
                step={1}
                onChange={(e) => updateNavShadow({ y: Number(e.target.value) })}
              />
            </label>
            <label>
              Blur (px)
              <input
                type="number"
                value={settings.navShadow.blur}
                min={0}
                max={80}
                step={1}
                onChange={(e) => updateNavShadow({ blur: Number(e.target.value) })}
              />
              <input
                type="range"
                value={settings.navShadow.blur}
                min={0}
                max={80}
                step={1}
                onChange={(e) => updateNavShadow({ blur: Number(e.target.value) })}
              />
            </label>
            <label>
              Spread (px)
              <input
                type="number"
                value={settings.navShadow.spread}
                min={-20}
                max={30}
                step={1}
                onChange={(e) => updateNavShadow({ spread: Number(e.target.value) })}
              />
              <input
                type="range"
                value={settings.navShadow.spread}
                min={-20}
                max={30}
                step={1}
                onChange={(e) => updateNavShadow({ spread: Number(e.target.value) })}
              />
            </label>
          </>
        )}
      </fieldset>

      <fieldset>
        <legend>Text contrast</legend>
        <div className="tm-tune-seg">
          <button type="button" aria-pressed={editedPalette.theme === "dark"} onClick={() => setTheme("dark")}>
            Light text
          </button>
          <button type="button" aria-pressed={editedPalette.theme === "light"} onClick={() => setTheme("light")}>
            Dark text
          </button>
        </div>
      </fieldset>

      <div className="tm-tune-actions">
        <button className="primary" type="button" onClick={save}>Save</button>
        <button
          type="button"
          onClick={() => {
            setSettings(lastSaved);
            setStatus("Back to the last saved version.");
          }}
        >
          Undo changes
        </button>
        <button
          type="button"
          onClick={() => {
            navigator.clipboard.writeText(JSON.stringify(settings, null, 2));
            setStatus("Copied the color settings.");
          }}
        >
          Copy JSON
        </button>
        {overridePaths.length > 0 && (
          <button type="button" onClick={clearAllOverrides}>
            Clear {overridePaths.length} page {overridePaths.length === 1 ? "override" : "overrides"}
          </button>
        )}
      </div>

      <p className="tm-tune-status" role="status">{status}</p>
    </aside>
  );
}

