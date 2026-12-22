"use client";

import { useState } from "react";
import s from "./ProductionAndSocialHub.module.css";

interface LightboxPayload {
  code: string;
  title: string;
  subtitle: string;
  src: string;
  filename: string;
}

interface ProductionSuiteItem {
  id: string;
  code: string;
  title: string;
  summary: string;
  mockupSrc: string;
  mockupPathLabel: string;
  sheetSvgSrc: string;
  sheetSizeLabel: string;
  exportWidth: number;
  exportHeight: number;
  exportBaseName: string;
}

const PRODUCTION_SUITES: ProductionSuiteItem[] = [
  {
    id: "prod-cryovac",
    code: "01",
    title: "Cryovac Vacuum-Pack Front & Back Labels",
    summary: 'Freezer-grade BOPP · 4.00" × 3.00" Front + 4.00" × 4.00" USDA Safe Handling & Nutrition Back',
    mockupSrc: "/identity/production/cryovac-label-front-back.jpg",
    mockupPathLabel: "/IDENTITY/PRODUCTION/CRYOVAC-LABEL-FRONT-BACK.JPG",
    sheetSvgSrc: "/identity/production/01-cryovac-label-sheet.svg",
    sheetSizeLabel: 'SIZE: 4.00" W × 3.00" H (FRONT) & 4.00" W × 4.00" H (BACK) · 1:1 @ 300 DPI',
    exportWidth: 2800,
    exportHeight: 1840,
    exportBaseName: "thuringer-cryovac-labels-300dpi",
  },
  {
    id: "prod-trays",
    code: "02",
    title: "Case-Ready Meat Tray Labels (3-Up Roll)",
    summary: 'Thermal top-coat butcher case labels · 2.50" × 3.50" each · Ground Beef, Pork Chops & Chicken Thighs',
    mockupSrc: "/identity/production/case-ready-tray-labels.jpg",
    mockupPathLabel: "/IDENTITY/PRODUCTION/CASE-READY-TRAY-LABELS.JPG",
    sheetSvgSrc: "/identity/production/02-case-tray-labels-sheet.svg",
    sheetSizeLabel: 'SIZE: 2.50" W × 3.50" H EACH (3-UP ROLL) · 1:1 @ 300 DPI',
    exportWidth: 2640,
    exportHeight: 1800,
    exportBaseName: "thuringer-case-tray-labels-300dpi",
  },
  {
    id: "prod-freezer",
    code: "03",
    title: "Freezer Paper Bulk Wrap & Quarter Beef Share Carton",
    summary: 'Bulk share packaging · 8.00" × 2.75" freezer wrap plate + 8.00" × 5.25" corrugated carton stencil',
    mockupSrc: "/identity/production/freezer-paper-bulk-order.jpg",
    mockupPathLabel: "/IDENTITY/PRODUCTION/FREEZER-PAPER-BULK-ORDER.JPG",
    sheetSvgSrc: "/identity/production/03-freezer-bulk-press-sheet.svg",
    sheetSizeLabel: 'SIZE: 8.00" W × 2.75" H WRAP PLATE & 8.00" W × 5.25" H CARTON PLATE · 1:1 @ 300 DPI',
    exportWidth: 2720,
    exportHeight: 1840,
    exportBaseName: "thuringer-freezer-bulk-press-sheet-300dpi",
  },
  {
    id: "prod-jars",
    code: "04",
    title: "Broth, Tallow, Rub & Sauce Wraparound Labels (4-Up)",
    summary: 'Quart deli tub · 8 oz amber jar · 4.5 oz spice tin · 12 oz BBQ bottle kraft wraparound labels',
    mockupSrc: "/identity/production/jar-tub-labels.jpg",
    mockupPathLabel: "/IDENTITY/PRODUCTION/JAR-TUB-LABELS.JPG",
    sheetSvgSrc: "/identity/production/04-jars-tubs-wraparound-sheet.svg",
    sheetSizeLabel: 'SIZE: 5.00" W × 2.125" H EACH (4-UP WRAPAROUND) · 1:1 @ 300 DPI',
    exportWidth: 2720,
    exportHeight: 1520,
    exportBaseName: "thuringer-jars-tubs-labels-300dpi",
  },
  {
    id: "prod-tote",
    code: "05",
    title: "Insulated Canvas Butcher Cooler Tote",
    summary: 'Heavy cream canvas cooler bag · 2-color Midnight Navy & Gold screen print master · Ø 5.25" crest',
    mockupSrc: "/identity/production/insulated-tote.jpg",
    mockupPathLabel: "/IDENTITY/PRODUCTION/INSULATED-TOTE.JPG",
    sheetSvgSrc: "/identity/production/05-insulated-tote-screen-master.svg",
    sheetSizeLabel: 'SIZE: 8.50" W × 8.50" H SCREEN PRINT MASTER (Ø 5.25" SEAL) · 1:1 @ 300 DPI',
    exportWidth: 2400,
    exportHeight: 2240,
    exportBaseName: "thuringer-insulated-tote-screen-master-300dpi",
  },
  {
    id: "prod-social",
    code: "06",
    title: "Social Media Post & Story Templates",
    summary: "1080 × 1350 Instagram/Facebook feed · 1080 × 1920 vertical story · Weekly Specials / Featured Cut / Behind the Block",
    mockupSrc: "/identity/production/social-templates.jpg",
    mockupPathLabel: "/IDENTITY/PRODUCTION/SOCIAL-TEMPLATES.JPG",
    sheetSvgSrc: "/identity/production/06-social-templates-proof-sheet.svg",
    sheetSizeLabel: "SIZE: 1080×1350 (4:5 FEED) & 1080×1920 (9:16 STORY) · 100% VECTOR SVG + 300 DPI",
    exportWidth: 2880,
    exportHeight: 1720,
    exportBaseName: "thuringer-social-templates-proof-sheet-300dpi",
  },
];

const INDIVIDUAL_SOCIAL_MASTERS = [
  {
    id: "social-specials",
    tag: "4:5 FEED · 1080 × 1350",
    title: "This Week's Specials",
    subtitle: "Midnight Navy & Antique Gold weekly specials board with live counter prices",
    svgSrc: "/identity/production/social-01-weekly-specials-feed.svg",
    width: 1080,
    height: 1350,
    filenameBase: "thuringer-social-01-weekly-specials-1080x1350",
  },
  {
    id: "social-cut",
    tag: "4:5 FEED · 1080 × 1350",
    title: "Fresh at the Counter: Prime Ribeye",
    subtitle: "Midnight Navy & Antique Gold framed steak card with bull crest medallion",
    svgSrc: "/identity/production/social-02-featured-cut-feed.svg",
    width: 1080,
    height: 1350,
    filenameBase: "thuringer-social-02-featured-cut-1080x1350",
  },
  {
    id: "social-story",
    tag: "9:16 STORY · 1080 × 1920",
    title: "Behind the Block Story",
    subtitle: "Vertical Instagram/Facebook Story & Reels cover with Order Online CTA",
    svgSrc: "/identity/production/social-03-behind-the-block-story.svg",
    width: 1080,
    height: 1920,
    filenameBase: "thuringer-social-03-behind-the-block-1080x1920",
  },
] as const;

async function exportSvgToJpg(svgUrl: string, width: number, height: number, filename: string) {
  const res = await fetch(svgUrl);
  if (!res.ok) return;
  const svgText = await res.text();
  const blob = new Blob([svgText], { type: "image/svg+xml;charset=utf-8" });
  const blobUrl = URL.createObjectURL(blob);
  try {
    const img = new window.Image();
    img.decoding = "async";
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("Could not rasterize SVG"));
      img.src = blobUrl;
    });
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.94);
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `${filename}.jpg`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  } finally {
    URL.revokeObjectURL(blobUrl);
  }
}

function printSvgSheet(svgUrl: string, title: string) {
  const win = window.open("", "_blank", "noopener,noreferrer");
  if (!win) {
    window.open(svgUrl, "_blank", "noopener,noreferrer");
    return;
  }
  win.document.write(`<!doctype html>
<html>
<head>
  <title>${title} — Thuringer Meats 1:1 Print Proof</title>
  <style>
    @page { size: landscape; margin: 0.25in; }
    html, body { margin: 0; padding: 0; background: #fff; display: grid; place-items: center; min-height: 100vh; }
    img { max-width: 100%; max-height: 100vh; width: auto; height: auto; display: block; }
  </style>
</head>
<body>
  <img src="${svgUrl}" alt="${title}" onload="setTimeout(() => window.print(), 250)" />
</body>
</html>`);
  win.document.close();
}

export function ProductionAndSocialHub({
  onInspect,
}: {
  onInspect?: (item: LightboxPayload) => void;
}) {
  const [busyId, setBusyId] = useState<string>("");

  async function handleExportJpg(id: string, svgUrl: string, w: number, h: number, base: string) {
    if (busyId) return;
    setBusyId(id);
    try {
      await exportSvgToJpg(svgUrl, w, h, base);
    } finally {
      setBusyId("");
    }
  }

  return (
    <section id="id-production-social" className={s.section}>
      <div className={s.sectionTop}>
        <div>
          <span className={s.eyebrow}>PRE-PRESS PRODUCTION &amp; SOCIAL MEDIA SUITE · 1:1 @ 300 DPI</span>
          <h2>09 / Production Packaging Dielines &amp; Social Media Templates</h2>
          <p>
            Every retail label, freezer share stencil, wraparound jar/tub band, insulated cooler tote screen-print
            master, and Instagram/Facebook template — paired side-by-side as an in-use studio mockup and a flat
            pre-press <code>.SVG</code> dieline with CMYK calibration bars, crop marks &amp; instant 300 DPI{" "}
            <code>.JPG</code> export.
          </p>
        </div>
        <a
          href="/identity/thuringer-meats-production-social-kit.zip"
          download="thuringer-meats-production-social-kit.zip"
          className="tm-btn tm-btn-primary"
        >
          ⬇ Download Production &amp; Social Kit (.ZIP)
        </a>
      </div>

      {/* Quick-jump sub-nav */}
      <div className={s.jumpRow}>
        {PRODUCTION_SUITES.map((suite) => (
          <a key={suite.id} href={`#${suite.id}`} className={s.jumpPill}>
            <span>{suite.code}</span> {suite.title.split(" (")[0]}
          </a>
        ))}
      </div>

      <div className={s.suiteStack}>
        {PRODUCTION_SUITES.map((suite) => {
          const svgFilename = suite.sheetSvgSrc.split("/").pop() || `${suite.exportBaseName}.svg`;
          return (
            <article key={suite.id} id={suite.id} className={s.suiteCard}>
              <header className={s.suiteHead}>
                <div>
                  <h3>{suite.title}</h3>
                  <p>{suite.summary}</p>
                </div>
                <div className={s.suiteActions}>
                  <button
                    type="button"
                    className={s.actionBtn}
                    onClick={() => printSvgSheet(suite.sheetSvgSrc, suite.title)}
                  >
                    🖨 Print 1:1
                  </button>
                  <a href={suite.sheetSvgSrc} download={svgFilename} className={s.actionBtn}>
                    ⬇ Vector (.SVG)
                  </a>
                  <button
                    type="button"
                    className={s.actionBtn}
                    disabled={busyId === suite.id}
                    onClick={() =>
                      handleExportJpg(
                        suite.id,
                        suite.sheetSvgSrc,
                        suite.exportWidth,
                        suite.exportHeight,
                        suite.exportBaseName,
                      )
                    }
                  >
                    {busyId === suite.id ? "Rendering 300 DPI…" : "⬇ 300 DPI Sheet (.JPG)"}
                  </button>
                </div>
              </header>

              {/* Side-by-side: 01 In-Use Mockup | 02 Flat Print-Ready Artwork & Dieline */}
              <div className={s.pairGrid}>
                <div className={s.col}>
                  <div className={s.colLabelRow}>
                    <span className={s.colGold}>01 · IN-USE MOCKUP</span>
                    <span className={s.colMuted}>{suite.mockupPathLabel}</span>
                  </div>
                  <button
                    type="button"
                    className={s.mediaFrame}
                    onClick={() =>
                      onInspect?.({
                        code: `PRODUCTION ${suite.code} · IN-USE MOCKUP`,
                        title: suite.title,
                        subtitle: suite.summary,
                        src: suite.mockupSrc,
                        filename: `${suite.exportBaseName}-mockup.jpg`,
                      })
                    }
                    aria-label={`Inspect ${suite.title} mockup`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={suite.mockupSrc} alt={`${suite.title} in-use studio mockup`} />
                  </button>
                </div>

                <div className={s.col}>
                  <div className={s.colLabelRow}>
                    <span className={s.colGold}>02 · FLAT PRINT-READY ARTWORK &amp; DIELINE</span>
                    <span className={s.colMuted}>{suite.sheetSizeLabel}</span>
                  </div>
                  <button
                    type="button"
                    className={`${s.mediaFrame} ${s.sheetFrame}`}
                    onClick={() =>
                      onInspect?.({
                        code: `PRODUCTION ${suite.code} · PRE-PRESS DIELINE (.SVG)`,
                        title: suite.title,
                        subtitle: suite.sheetSizeLabel,
                        src: suite.sheetSvgSrc,
                        filename: svgFilename,
                      })
                    }
                    aria-label={`Inspect ${suite.title} flat print-ready artwork`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={suite.sheetSvgSrc} alt={`${suite.title} flat pre-press vector dieline`} />
                  </button>
                </div>
              </div>

              {/* Extra Row 03 on Social Media Card: Individual Printable & Post-Ready Vector Masters */}
              {suite.id === "prod-social" && (
                <div className={s.individualBlock}>
                  <div className={s.colLabelRow}>
                    <span className={s.colGold}>03 · INDIVIDUAL PRINTABLE &amp; POSTABLE VECTOR MASTERS (.SVG &amp; 1080PX .JPG)</span>
                    <span className={s.colMuted}>SORTED INTO /IDENTITY/PRODUCTION/ · CLICK ANY CARD TO INSPECT OR EXPORT</span>
                  </div>
                  <div className={s.socialGrid}>
                    {INDIVIDUAL_SOCIAL_MASTERS.map((card) => {
                      const fileSvg = card.svgSrc.split("/").pop() || `${card.filenameBase}.svg`;
                      return (
                        <div key={card.id} className={s.socialCard}>
                          <button
                            type="button"
                            className={s.socialPreviewBtn}
                            onClick={() =>
                              onInspect?.({
                                code: `SOCIAL MASTER · ${card.tag}`,
                                title: card.title,
                                subtitle: card.subtitle,
                                src: card.svgSrc,
                                filename: fileSvg,
                              })
                            }
                            aria-label={`Inspect ${card.title}`}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={card.svgSrc} alt={`${card.title} vector social template`} />
                          </button>
                          <div className={s.socialCardBody}>
                            <span className={s.socialTag}>{card.tag}</span>
                            <strong>{card.title}</strong>
                            <p>{card.subtitle}</p>
                            <div className={s.socialCardBtns}>
                              <a href={card.svgSrc} download={fileSvg} className={s.actionBtn}>
                                ⬇ .SVG
                              </a>
                              <button
                                type="button"
                                className={s.actionBtn}
                                disabled={busyId === card.id}
                                onClick={() =>
                                  handleExportJpg(card.id, card.svgSrc, card.width, card.height, card.filenameBase)
                                }
                              >
                                {busyId === card.id ? "Exporting…" : "⬇ Post .JPG"}
                              </button>
                              <button
                                type="button"
                                className={s.actionBtn}
                                onClick={() => printSvgSheet(card.svgSrc, card.title)}
                              >
                                🖨 Print
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}

