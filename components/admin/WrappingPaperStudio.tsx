"use client";

import { useEffect, useMemo, useState } from "react";
import s from "./WrappingPaperStudio.module.css";

export interface PaperColorway {
  id: string;
  name: string;
  subtitle: string;
  ground: string;
  ink: string;
  accent: string;
}

export const PAPER_COLORWAYS: PaperColorway[] = [
  {
    id: "navy-gold-cream",
    name: "Navy & Gold on Aged Cream",
    subtitle: "Signature Thuringer Meats house roll with midnight woodcut ink & antique gold accents",
    ground: "#F2ECE0",
    ink: "#141926",
    accent: "#9C721D",
  },
  {
    id: "crimson-bleached-white",
    name: "Crimson on Bleached White",
    subtitle: "Classic clean butcher freezer paper with crisp smokehouse crimson engraving",
    ground: "#FAF8F5",
    ink: "#8B1E24",
    accent: "#C9962E",
  },
  {
    id: "navy-gold-kraft",
    name: "Navy & Gold on Unbleached Kraft",
    subtitle: "Traditional 40# brown kraft parcel wrap with deep navy ink & dark brass accents",
    ground: "#CFAF84",
    ink: "#141926",
    accent: "#7A5312",
  },
  {
    id: "gold-midnight-navy",
    name: "Gold Foil on Midnight Navy",
    subtitle: "Holiday reserve gift wrap — antique gold woodcuts on rich Midnight Navy stock",
    ground: "#141926",
    ink: "#E2B857",
    accent: "#F2ECE0",
  },
  {
    id: "cream-gold-crimson",
    name: "Cream & Gold on Smokehouse Crimson",
    subtitle: "Signature deep smokehouse crimson ground with parchment cream & warm gold",
    ground: "#7A181D",
    ink: "#F2ECE0",
    accent: "#E2B857",
  },
  {
    id: "charcoal-crimson-white",
    name: "Charcoal & Crimson on White",
    subtitle: "Editorial German broadsheet aesthetic: stark woodcut charcoal ink with crimson accents",
    ground: "#FFFFFF",
    ink: "#1E2028",
    accent: "#9E2B25",
  },
  {
    id: "navy-steakhouse-peach",
    name: "Navy on Steakhouse Peach",
    subtitle: "Classic pink-peach brisket & prime ribeye butcher paper with deep navy engraving",
    ground: "#DDA978",
    ink: "#141926",
    accent: "#8B1E24",
  },
  {
    id: "gold-thuringia-forest",
    name: "Gold & Cream on Thuringia Forest",
    subtitle: "Thüringen heritage pine-green holiday roast roll with antique gold engravings",
    ground: "#1D3A28",
    ink: "#E2B857",
    accent: "#F2ECE0",
  },
  {
    id: "crimson-golden-amber",
    name: "Crimson on Golden Amber",
    subtitle: "Inspired by our brass counter stamps — deep crimson & navy over warm amber gold",
    ground: "#D89A2B",
    ink: "#6E1216",
    accent: "#141926",
  },
  {
    id: "oxblood-crimson-tone",
    name: "Tone-on-Tone Oxblood Crimson",
    subtitle: "Moody smokehouse collector roll with scarlet woodcuts & antique gold scales",
    ground: "#3B0B0D",
    ink: "#C93D33",
    accent: "#E2B857",
  },
  {
    id: "stealth-noir-gold",
    name: "Stealth Black & Antique Gold",
    subtitle: "High-end Prime Reserve dry-aged steak wrap on matte noir paper with metallic gold",
    ground: "#111216",
    ink: "#C9962E",
    accent: "#B8322A",
  },
  {
    id: "cream-sage-pine",
    name: "Cream & Sage on Deep Pine",
    subtitle: "Winter German Metzgerei wrap with crisp parchment engravings on deep forest pine",
    ground: "#13261C",
    ink: "#F2ECE0",
    accent: "#8FB89A",
  },
];

function recolorTileSvg(baseSvg: string, cw: PaperColorway): string {
  // Two-pass token swap so ink/accent colors matching base ground never collide
  const tokenized = baseSvg
    .replace(/#F2ECE0/gi, "__TM_GROUND__")
    .replace(/#141926/gi, "__TM_INK__")
    .replace(/#9C721D/gi, "__TM_ACCENT__")
    .replace(/#C9962E/gi, "__TM_ACCENT__");

  return tokenized
    .replace(/__TM_GROUND__/g, cw.ground)
    .replace(/__TM_INK__/g, cw.ink)
    .replace(/__TM_ACCENT__/g, cw.accent);
}

export function WrappingPaperStudio() {
  const [baseSvg, setBaseSvg] = useState<string>("");
  const [activeId, setActiveId] = useState<string>(PAPER_COLORWAYS[0].id);
  const [tileSize, setTileSize] = useState<number>(300);
  const [copiedHex, setCopiedHex] = useState<string>("");
  const [exportingJpg, setExportingJpg] = useState<boolean>(false);

  useEffect(() => {
    let alive = true;
    fetch("/identity/svg/01-wrapping-paper-tile.svg")
      .then((r) => (r.ok ? r.text() : ""))
      .then((txt) => {
        if (alive && txt) setBaseSvg(txt);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  // Build cached Blob URLs for all 12 colorways once the base vector tile loads
  const tileUrls = useMemo(() => {
    const map: Record<string, string> = {};
    if (!baseSvg || typeof window === "undefined") return map;
    for (const cw of PAPER_COLORWAYS) {
      const svgText = recolorTileSvg(baseSvg, cw);
      const blob = new Blob([svgText], { type: "image/svg+xml;charset=utf-8" });
      map[cw.id] = URL.createObjectURL(blob);
    }
    return map;
  }, [baseSvg]);

  useEffect(() => {
    return () => {
      for (const url of Object.values(tileUrls)) {
        URL.revokeObjectURL(url);
      }
    };
  }, [tileUrls]);

  const active = PAPER_COLORWAYS.find((c) => c.id === activeId) ?? PAPER_COLORWAYS[0];
  const activeUrl = tileUrls[active.id];

  function copyHex(hex: string) {
    navigator.clipboard?.writeText(hex).catch(() => {});
    setCopiedHex(hex);
    window.setTimeout(() => setCopiedHex(""), 1400);
  }

  function downloadSvg() {
    if (!baseSvg) return;
    const svgText = recolorTileSvg(baseSvg, active);
    const blob = new Blob([svgText], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `thuringer-butcher-paper-${active.id}.svg`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function downloadJpg() {
    if (!baseSvg || exportingJpg) return;
    setExportingJpg(true);
    try {
      const svgText = recolorTileSvg(baseSvg, active);
      const blob = new Blob([svgText], { type: "image/svg+xml;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const img = new window.Image();
      img.decoding = "async";
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("SVG render failed"));
        img.src = url;
      });
      const size = 2400; // 8" x 8" at 300 DPI / 18" repeat print ready
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.fillStyle = active.ground;
        ctx.fillRect(0, 0, size, size);
        ctx.drawImage(img, 0, 0, size, size);
        const jpgUrl = canvas.toDataURL("image/jpeg", 0.94);
        const a = document.createElement("a");
        a.href = jpgUrl;
        a.download = `thuringer-butcher-paper-${active.id}-2400px.jpg`;
        document.body.appendChild(a);
        a.click();
        a.remove();
      }
      URL.revokeObjectURL(url);
    } finally {
      setExportingJpg(false);
    }
  }

  return (
    <div className={s.studio}>
      {/* Hero Active Colorway Card (Hofherr-style 2-column split) */}
      <div className={s.heroCard}>
        <div
          className={s.heroPreview}
          style={{
            backgroundColor: active.ground,
            backgroundImage: activeUrl ? `url("${activeUrl}")` : undefined,
            backgroundSize: `${tileSize}px ${tileSize}px`,
          }}
          role="img"
          aria-label={`${active.name} seamless butcher wrapping paper preview`}
        >
          {!activeUrl && <span className={s.loadingBadge}>Loading vector tile…</span>}
        </div>

        <div className={s.heroInfo}>
          <div>
            <p className={s.heroKicker}>SEAMLESS 18&quot; × 18&quot; VECTOR REPEAT · 2-COLOR SPOT INK</p>
            <h3 className={s.heroTitle}>{active.name}</h3>
            <p className={s.heroSub}>{active.subtitle}</p>
          </div>

          <div className={s.specTable}>
            {[
              { label: "Paper Stock Ground", hex: active.ground },
              { label: "Engraving Contour & Logo", hex: active.ink },
              { label: "Scale, Rule & Stamp Accent", hex: active.accent },
            ].map((row) => (
              <button
                key={row.label}
                type="button"
                className={s.specRow}
                onClick={() => copyHex(row.hex)}
                title="Click to copy hex code"
              >
                <span>{row.label}</span>
                <span className={s.specVal}>
                  <i style={{ background: row.hex }} />
                  <code>{copiedHex === row.hex ? "COPIED" : row.hex}</code>
                </span>
              </button>
            ))}
          </div>

          <label className={s.scaleRow}>
            <span>Preview Repeat Scale</span>
            <b>{tileSize}px</b>
            <input
              type="range"
              min={160}
              max={480}
              step={10}
              value={tileSize}
              onChange={(e) => setTileSize(Number(e.target.value))}
            />
          </label>

          <div className={s.downloadRow}>
            <button
              type="button"
              className="tm-btn tm-btn-primary"
              onClick={downloadSvg}
              disabled={!baseSvg}
            >
              ⬇ Download Vector .SVG
            </button>
            <button
              type="button"
              className={s.jpgBtn}
              onClick={downloadJpg}
              disabled={!baseSvg || exportingJpg}
            >
              {exportingJpg ? "Rendering 2400px JPG…" : "⬇ Print-Ready .JPG"}
            </button>
          </div>
        </div>
      </div>

      {/* 12-Colorway Visual Thumbnail Grid */}
      <div className={s.grid} role="listbox" aria-label="Wrapping paper colorways">
        {PAPER_COLORWAYS.map((cw) => {
          const isSelected = cw.id === active.id;
          const url = tileUrls[cw.id];
          return (
            <button
              key={cw.id}
              type="button"
              role="option"
              aria-selected={isSelected}
              className={s.card}
              data-active={isSelected || undefined}
              onClick={() => setActiveId(cw.id)}
            >
              <span
                className={s.thumb}
                style={{
                  backgroundColor: cw.ground,
                  backgroundImage: url ? `url("${url}")` : undefined,
                }}
              />
              <span className={s.cardBody}>
                <strong>{cw.name}</strong>
                <span>{cw.subtitle}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
