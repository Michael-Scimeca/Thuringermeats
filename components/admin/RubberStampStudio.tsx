"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import s from "./RubberStampStudio.module.css";

interface StampDiePreset {
  id: string;
  name: string;
  shape: "circle" | "rect";
  defaultEmblemId: string;
  topText: string;
  bottomText: string;
  centerMain: string;
  centerSub: string;
  flankLeft: string;
  flankRight: string;
  spec: string;
}

const STAMP_DIES: StampDiePreset[] = [
  {
    id: "provenance-seal",
    name: "Circular Butcher Provenance Seal",
    shape: "circle",
    defaultEmblemId: "steer",
    topText: "THURINGER MEATS",
    bottomText: "ARLINGTON HEIGHTS, IL",
    centerMain: "HAND CUT",
    centerSub: "FULL SERVICE BUTCHER",
    flankLeft: "EST.",
    flankRight: "1973",
    spec: 'Ø 2.50" Turned Walnut & Brass Handle · Scalloped Ring',
  },
  {
    id: "thuringia-heritage",
    name: "Thüringen to Arlington Heights Heritage",
    shape: "circle",
    defaultEmblemId: "hog",
    topText: "GERMAN-STYLE METZGEREI",
    bottomText: "THURINGER MEATS · IL",
    centerMain: "SINCE 1973",
    centerSub: "FAMILY OWNED",
    flankLeft: "EST.",
    flankRight: "1973",
    spec: 'Ø 2.50" Turned Walnut & Brass Handle · Heritage Seal',
  },
  {
    id: "rocker-since-1973",
    name: "Arlington Heights · Since 1973 Rocker Die",
    shape: "rect",
    defaultEmblemId: "cleaver",
    topText: "THURINGER MEATS",
    bottomText: "624 ARTHUR AVE · ARLINGTON HEIGHTS, IL",
    centerMain: "HAND CUT TO ORDER",
    centerSub: "· FULL SERVICE BUTCHER · EST. 1973 ·",
    flankLeft: "",
    flankRight: "",
    spec: '3.50" × 1.60" Curved Walnut Rocker Stamp · Parcel & Bag Die',
  },
  {
    id: "usda-prime-rect",
    name: "USDA Prime · Hand Cut Inspection",
    shape: "rect",
    defaultEmblemId: "steer",
    topText: "USDA PRIME",
    bottomText: "THURINGER MEATS · EST. 1973",
    centerMain: "· HAND CUT ·",
    centerSub: "DRY-AGED & TRIMMED FRESH DAILY",
    flankLeft: "",
    flankRight: "",
    spec: '3.50" × 1.60" Curved Walnut Rocker Stamp · Butcher Inspection',
  },
  {
    id: "smokehouse-seal",
    name: "Hardwood Smokehouse Reserve Seal",
    shape: "circle",
    defaultEmblemId: "sausages",
    topText: "THURINGER SMOKEHOUSE",
    bottomText: "SMOKED IN-HOUSE DAILY",
    centerMain: "HARDWOOD",
    centerSub: "SMOKED",
    flankLeft: "EST.",
    flankRight: "1973",
    spec: 'Ø 2.50" Turned Walnut Stamp · Smokehouse & Sausage Wrap',
  },
  {
    id: "poultry-seal",
    name: "All-Natural Free-Range Poultry Stamp",
    shape: "circle",
    defaultEmblemId: "rooster",
    topText: "ALL-NATURAL POULTRY",
    bottomText: "THURINGER MEATS · IL",
    centerMain: "FRESH DAILY",
    centerSub: "NEVER FROZEN",
    flankLeft: "EST.",
    flankRight: "1973",
    spec: 'Ø 2.50" Turned Walnut Stamp · Poultry & Holiday Bird Tag',
  },
  {
    id: "delivery-van-die",
    name: "Mon–Thu Refrigerated Delivery Die",
    shape: "rect",
    defaultEmblemId: "cleaver",
    topText: "CHILLED DELIVERY",
    bottomText: "THURINGER MEATS · (847) 253-4111",
    centerMain: "· MON–THU VAN ·",
    centerSub: "PACKED COLD · DIRECT FROM THE COUNTER",
    flankLeft: "",
    flankRight: "",
    spec: '3.50" × 1.60" Curved Walnut Rocker Stamp · Delivery Boxes',
  },
  {
    id: "holiday-roast-seal",
    name: "Holiday Standing Rib Roast Reserve",
    shape: "circle",
    defaultEmblemId: "cleaver",
    topText: "HOLIDAY ROAST RESERVE",
    bottomText: "TIED & FRENCHED TO ORDER",
    centerMain: "RESERVED",
    centerSub: "CUT TO ORDER",
    flankLeft: "EST.",
    flankRight: "1973",
    spec: 'Ø 2.50" Turned Walnut Stamp · Thanksgiving & Christmas Parcels',
  },
];

const EMBLEM_OPTIONS = [
  { id: "steer", label: "Prime Steer", src: "/identity/svg/06-sticker-beef-steer.svg", scale: 1.05 },
  { id: "hog", label: "Berkshire Hog", src: "/identity/svg/07-sticker-pork-hog.svg", scale: 1.02 },
  { id: "rooster", label: "Poultry Rooster", src: "/identity/svg/08-sticker-poultry-rooster.svg", scale: 0.92 },
  { id: "sausages", label: "Smoked Sausages", src: "/identity/svg/09-sticker-sausage-smokehouse.svg", scale: 0.96 },
  { id: "cleaver", label: "Crossed Cleaver", src: "/identity/svg/10-sticker-butcher-cleaver.svg", scale: 0.95 },
] as const;

const INK_PADS = [
  { id: "crimson", label: "Smokehouse Crimson", hex: "#8B1E24" },
  { id: "navy", label: "Midnight Navy", hex: "#141926" },
  { id: "forest", label: "Thuringia Forest", hex: "#1D3A28" },
  { id: "gold", label: "Antique Brass", hex: "#8A6216" },
  { id: "charcoal", label: "Woodcut Black", hex: "#1B1C20" },
] as const;

function buildScallopedPath(cx: number, cy: number, rOuter: number, rInner: number, lobes = 44): string {
  const pts: [number, number][] = [];
  const steps = lobes * 2;
  for (let i = 0; i < steps; i++) {
    const ang = (2 * Math.PI * i) / steps;
    const r = i % 2 === 0 ? rOuter : rInner;
    pts.push([cx + r * Math.cos(ang), cy + r * Math.sin(ang)]);
  }
  const d: string[] = [];
  for (let i = 0; i < steps; i++) {
    const p0 = pts[i];
    const p1 = pts[(i + 1) % steps];
    const mx = (p0[0] + p1[0]) / 2;
    const my = (p0[1] + p1[1]) / 2;
    if (i === 0) {
      const prev = pts[steps - 1];
      d.push(`M ${((prev[0] + p0[0]) / 2).toFixed(2)},${((prev[1] + p0[1]) / 2).toFixed(2)}`);
    }
    d.push(`Q ${p0[0].toFixed(2)},${p0[1].toFixed(2)} ${mx.toFixed(2)},${my.toFixed(2)}`);
  }
  d.push("Z");
  return d.join(" ");
}

const SCALLOP_RING_D = buildScallopedPath(300, 300, 282, 266, 46);

function extractMotifGroup(svgText: string): string {
  const m = svgText.match(/<g transform="translate\(250\.0,152\.0\)[\s\S]*?<\/g>\s*<\/g>/);
  return m ? m[0] : "";
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function RubberStampStudio({
  onZoomBoard,
}: {
  onZoomBoard?: () => void;
}) {
  const [dieId, setDieId] = useState<string>(STAMP_DIES[0].id);
  const [emblemId, setEmblemId] = useState<string>(STAMP_DIES[0].defaultEmblemId);
  const [inkId, setInkId] = useState<string>(INK_PADS[0].id);
  const [topText, setTopText] = useState<string>(STAMP_DIES[0].topText);
  const [bottomText, setBottomText] = useState<string>(STAMP_DIES[0].bottomText);
  const [centerMain, setCenterMain] = useState<string>(STAMP_DIES[0].centerMain);
  const [centerSub, setCenterSub] = useState<string>(STAMP_DIES[0].centerSub);
  const [motifMap, setMotifMap] = useState<Record<string, string>>({});

  useEffect(() => {
    let alive = true;
    Promise.all(
      EMBLEM_OPTIONS.map(async (opt) => {
        try {
          const res = await fetch(opt.src);
          if (!res.ok) return [opt.id, ""] as const;
          const txt = await res.text();
          return [opt.id, extractMotifGroup(txt)] as const;
        } catch {
          return [opt.id, ""] as const;
        }
      }),
    ).then((entries) => {
      if (!alive) return;
      const next: Record<string, string> = {};
      for (const [id, markup] of entries) {
        if (markup) next[id] = markup;
      }
      setMotifMap(next);
    });
    return () => {
      alive = false;
    };
  }, []);

  const activeDie = STAMP_DIES.find((d) => d.id === dieId) ?? STAMP_DIES[0];
  const activeEmblem = EMBLEM_OPTIONS.find((e) => e.id === emblemId) ?? EMBLEM_OPTIONS[0];
  const activeInk = INK_PADS.find((i) => i.id === inkId) ?? INK_PADS[0];

  function selectDie(die: StampDiePreset) {
    setDieId(die.id);
    setEmblemId(die.defaultEmblemId);
    setTopText(die.topText);
    setBottomText(die.bottomText);
    setCenterMain(die.centerMain);
    setCenterSub(die.centerSub);
  }

  const recoloredMotif = useMemo(() => {
    const raw = motifMap[activeEmblem.id];
    if (!raw) return "";
    return raw.replace(/#141926/gi, activeInk.hex);
  }, [motifMap, activeEmblem.id, activeInk.hex]);

  const liveSvgMarkup = useMemo(() => {
    const ink = activeInk.hex;
    const tTop = escapeXml(topText);
    const tBot = escapeXml(bottomText);
    const tMain = escapeXml(centerMain);
    const tSub = escapeXml(centerSub);

    if (activeDie.shape === "circle") {
      const emblemScale = activeEmblem.scale;
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="600" height="600">
  <defs>
    <path id="tmStampTopArc" d="M 88,300 A 212,212 0 1,1 512,300"/>
    <path id="tmStampBotArc" d="M 522,300 A 222,222 0 1,1 78,300"/>
  </defs>
  <path d="${SCALLOP_RING_D}" fill="none" stroke="${ink}" stroke-width="11" stroke-linejoin="round"/>
  <circle cx="300" cy="300" r="248" fill="none" stroke="${ink}" stroke-width="3.2"/>
  <circle cx="300" cy="300" r="176" fill="none" stroke="${ink}" stroke-width="3"/>
  <circle cx="300" cy="300" r="167" fill="none" stroke="${ink}" stroke-width="1.4" stroke-dasharray="5 4"/>
  <text fill="${ink}" font-family="Georgia, 'Times New Roman', serif" font-size="34" font-weight="800" letter-spacing="4">
    <textPath href="#tmStampTopArc" startOffset="50%" text-anchor="middle">${tTop}</textPath>
  </text>
  <text fill="${ink}" font-family="Georgia, 'Times New Roman', serif" font-size="25" font-weight="700" letter-spacing="3.5">
    <textPath href="#tmStampBotArc" startOffset="50%" text-anchor="middle">${tBot}</textPath>
  </text>
  <text x="108" y="308" text-anchor="middle" fill="${ink}" font-family="Arial, Helvetica, sans-serif" font-size="14" font-weight="800" letter-spacing="2">${escapeXml(activeDie.flankLeft || "EST.")}</text>
  <text x="492" y="308" text-anchor="middle" fill="${ink}" font-family="Arial, Helvetica, sans-serif" font-size="14" font-weight="800" letter-spacing="2">${escapeXml(activeDie.flankRight || "1973")}</text>
  <text x="300" y="198" text-anchor="middle" fill="${ink}" font-family="Arial, Helvetica, sans-serif" font-size="15.5" font-weight="800" letter-spacing="4.5">${tMain}</text>
  ${
    recoloredMotif
      ? `<g transform="translate(300,308) scale(${emblemScale}) translate(-250,-152)">${recoloredMotif}</g>`
      : ""
  }
  <text x="300" y="424" text-anchor="middle" fill="${ink}" font-family="Arial, Helvetica, sans-serif" font-size="13.5" font-weight="800" letter-spacing="3.5">${tSub}</text>
</svg>`;
    }

    // Rectangular Curved Rocker Stamp Die
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 700 320" width="700" height="320">
  <rect x="18" y="18" width="664" height="284" rx="5" fill="none" stroke="${ink}" stroke-width="8"/>
  <rect x="34" y="34" width="632" height="252" rx="2" fill="none" stroke="${ink}" stroke-width="2.5"/>
  <text x="350" y="122" text-anchor="middle" fill="${ink}" font-family="Georgia, 'Times New Roman', serif" font-size="60" font-weight="800" letter-spacing="4.5">${tTop}</text>
  <line x1="82" y1="146" x2="618" y2="146" stroke="${ink}" stroke-width="2.5"/>
  <text x="350" y="196" text-anchor="middle" fill="${ink}" font-family="Arial, Helvetica, sans-serif" font-size="33" font-weight="800" letter-spacing="8">${tMain}</text>
  <text x="350" y="232" text-anchor="middle" fill="${ink}" font-family="Arial, Helvetica, sans-serif" font-size="15.5" font-weight="700" letter-spacing="3.5">${tSub}</text>
  <text x="350" y="266" text-anchor="middle" fill="${ink}" font-family="Georgia, 'Times New Roman', serif" font-size="20" font-weight="800" letter-spacing="4">${tBot}</text>
</svg>`;
  }, [activeDie, activeEmblem.scale, activeInk.hex, topText, bottomText, centerMain, centerSub, recoloredMotif]);

  function downloadActiveSvg() {
    const blob = new Blob([liveSvgMarkup], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `thuringer-stamp-${activeDie.id}-${activeEmblem.id}-${activeInk.id}.svg`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <div className={s.splitGrid}>
      {/* Left: Studio Board 02 Photograph */}
      <figure className={s.studioBoard}>
        <button
          type="button"
          className={s.photoBtn}
          onClick={onZoomBoard}
          aria-label="Inspect Board 02 Turned Walnut & Brass Rocker Stamps full-screen"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/identity/board-02-stamps-seals.jpg"
            alt="Turned walnut and brass Thuringer Meats rubber stamps with crimson & navy ink pad on unbleached kraft paper"
          />
        </button>
        <figcaption className={s.studioMeta}>
          <div>
            <span className={s.studioLabel}>Board 02 · Turned Walnut &amp; Brass Rocker Stamps</span>
            <p className={s.studioCaption}>Laser-Engraved Natural Red Rubber · Waterproof Oil-Based Ink</p>
          </div>
          <a
            href="/identity/board-02-stamps-seals.jpg"
            download="thuringer-board-02-stamps-seals.jpg"
            className={s.miniBtn}
          >
            ⬇ Save Photo
          </a>
        </figcaption>
      </figure>

      {/* Right: Interactive Rubber Stamp Die Studio */}
      <div className={s.controlPanel}>
        <div className={s.controlGroup}>
          <h3 className={s.controlHeading}>Select Rubber Stamp Die ({STAMP_DIES.length})</h3>
          <div className={s.pillWrap}>
            {STAMP_DIES.map((die) => (
              <button
                key={die.id}
                type="button"
                className={s.pillBtn}
                data-active={die.id === activeDie.id || undefined}
                onClick={() => selectDie(die)}
              >
                {die.name}
              </button>
            ))}
          </div>
        </div>

        <div className={s.controlGroup}>
          <h3 className={s.controlHeading}>Center Woodcut Emblem &amp; Ink Pad</h3>
          {activeDie.shape === "circle" && (
            <div className={s.pillWrap}>
              {EMBLEM_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={s.pillBtn}
                  data-active={opt.id === activeEmblem.id || undefined}
                  onClick={() => setEmblemId(opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          <div className={s.pillWrap}>
            {INK_PADS.map((ink) => (
              <button
                key={ink.id}
                type="button"
                className={s.pillBtn}
                data-active={ink.id === activeInk.id || undefined}
                onClick={() => setInkId(ink.id)}
              >
                <i className={s.swatchDot} style={{ background: ink.hex }} />
                <span>{ink.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Live Kraft Paper Impression Stage */}
        <div className={s.kraftStage}>
          <div
            className={activeDie.shape === "circle" ? s.stampCircleBox : s.stampRectBox}
            dangerouslySetInnerHTML={{ __html: liveSvgMarkup }}
          />
          <span className={s.stageSpec}>{activeDie.spec}</span>
        </div>

        {/* Quick Text Customizer */}
        <div className={s.textGrid}>
          <label className={s.field}>
            <span>Top Line</span>
            <input value={topText} onChange={(e) => setTopText(e.target.value.toUpperCase())} />
          </label>
          <label className={s.field}>
            <span>Bottom Line</span>
            <input value={bottomText} onChange={(e) => setBottomText(e.target.value.toUpperCase())} />
          </label>
          <label className={s.field}>
            <span>Center Headline</span>
            <input value={centerMain} onChange={(e) => setCenterMain(e.target.value.toUpperCase())} />
          </label>
          <label className={s.field}>
            <span>Center Subline</span>
            <input value={centerSub} onChange={(e) => setCenterSub(e.target.value.toUpperCase())} />
          </label>
        </div>

        {/* Vendor Export & Print Actions */}
        <div className={s.exportRow}>
          <button type="button" className="tm-btn tm-btn-primary" onClick={downloadActiveSvg}>
            ⬇ Download Active Stamp (.SVG)
          </button>
          <a
            href="/identity/svg/02-round-bull-seal-stamp.svg"
            download="thuringer-round-bull-seal-stamp.svg"
            className={s.exportBtn}
          >
            ⬇ Ø 2.50&quot; Circular Bull Seal (.SVG)
          </a>
          <a
            href="/identity/svg/03-rocker-stamp-usda-prime.svg"
            download="thuringer-rocker-stamp-usda-prime.svg"
            className={s.exportBtn}
          >
            ⬇ 3.50&quot;×1.60&quot; USDA Prime Rocker (.SVG)
          </a>
          <Link href="/admin?tab=print" className={s.exportBtn}>
            🖨 Print 1:1 Stamp Masters ↗
          </Link>
        </div>
      </div>
    </div>
  );
}
