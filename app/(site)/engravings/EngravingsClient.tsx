"use client";

import Image from "next/image";
import { useState } from "react";
import s from "./engravings.module.css";

type Asset = {
  id: string;
  title: string;
  subtitle: string;
  src: string;
  ratio: "1 / 1" | "3 / 2" | "4 / 3" | "16 / 9";
};

const PAPER_TILES: Asset[] = [
  { id: "mixed", title: "Mixed / House Paper", subtitle: "Berkshire & Tamworth hogs, Hereford steer, Dorset ewe, poultry", src: "/engravings/paper-mixed.jpg", ratio: "1 / 1" },
  { id: "tools", title: "Tools Paper", subtitle: "Cleavers, boning knives, carving sets, hooks, twine, scale weights", src: "/engravings/paper-tools.jpg", ratio: "1 / 1" },
  { id: "sausage", title: "Sausage Paper", subtitle: "Linked sausage ropes, stuffing horn, stoneware crock, herbs, peppercorns", src: "/engravings/paper-sausage.jpg", ratio: "1 / 1" },
  { id: "substrate", title: "Paper Substrate", subtitle: "Aged cream butcher paper grain, fiber & faint foxing tile", src: "/engravings/paper-substrate.jpg", ratio: "1 / 1" },
];

const PACKAGING: Asset[] = [
  { id: "seal-hog", title: "Round Seal Sticker", subtitle: "Berkshire hog in thin double-rule circular ring — no baked text", src: "/engravings/seal-hog.jpg", ratio: "1 / 1" },
  { id: "label-steer", title: "Rectangular Product Label", subtitle: "Hereford steer over clean empty typesetting band + corner ornaments", src: "/engravings/label-steer.jpg", ratio: "3 / 2" },
  { id: "cut-chart-pig", title: "Pig Primal Cut Chart", subtitle: "Distinct hatching per primal region — ready for SVG/CSS interactive overlay", src: "/engravings/cut-chart-pig.jpg", ratio: "4 / 3" },
  { id: "sleeve-band", title: "Butcher Paper Sleeve Band", subtitle: "Repeating hog, steer, rooster & lamb with fleurons between rules", src: "/engravings/sleeve-band.jpg", ratio: "16 / 9" },
];

const SPOT_ART: Asset[] = [
  { id: "spot-sausages", title: "Linked Sausages", subtitle: "Isolated spot motif — cards, empty states, recipe parchment", src: "/engravings/spot-sausages.jpg", ratio: "1 / 1" },
  { id: "spot-cleaver-knife", title: "Crossed Cleaver & Boning Knife", subtitle: "Isolated spot motif — parcel sheets & section markers", src: "/engravings/spot-cleaver-knife.jpg", ratio: "1 / 1" },
  { id: "spot-rooster", title: "Crowing Rooster", subtitle: "Documentary side profile — poultry & heritage accents", src: "/engravings/spot-rooster.jpg", ratio: "1 / 1" },
];

export function EngravingsClient() {
  const [activeTile, setActiveTile] = useState(PAPER_TILES[0]);
  const [tileSize, setTileSize] = useState(320);
  const [offset50, setOffset50] = useState(false);
  const [colorway, setColorway] = useState<"ink" | "indigo">("ink");
  const [washOpacity, setWashOpacity] = useState(0.14);

  return (
    <div className={s.page}>
      <header className={s.header}>
        <p className={s.kicker}>19th-Century Wood Engraving System · Gemini Generated</p>
        <h1 className="display-xl">Engraving asset library</h1>
        <p className="body-l">
          12 pure black-ink wood engravings on aged cream paper (`#0a0a0a` on `#f2ece0`) built from your master style specification — wrapping paper tiles, seals, labels, cut chart, web hero wash, substrate, and spot motifs.
        </p>
      </header>

      {/* 1. Interactive Seamless Wrapping Paper Tester */}
      <section className={s.section}>
        <div className={s.sectionHead}>
          <div>
            <p className={s.kicker}>1 · Butcher Wrapping Paper</p>
            <h2 className="display-l">Live seamless repeat &amp; seam checker</h2>
          </div>
          <div className={s.controls}>
            <div className={s.seg}>
              {PAPER_TILES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={activeTile.id === t.id}
                  onClick={() => setActiveTile(t)}
                >
                  {t.title.replace(" Paper", "")}
                </button>
              ))}
            </div>
            <label className={s.range}>
              Tile scale ({tileSize}px)
              <input
                type="range"
                min={160}
                max={560}
                step={10}
                value={tileSize}
                onChange={(e) => setTileSize(Number(e.target.value))}
              />
            </label>
            <label className={s.check}>
              <input type="checkbox" checked={offset50} onChange={(e) => setOffset50(e.target.checked)} />
              50% seam offset check
            </label>
            <div className={s.seg}>
              <button type="button" aria-pressed={colorway === "ink"} onClick={() => setColorway("ink")}>
                Black ink
              </button>
              <button type="button" aria-pressed={colorway === "indigo"} onClick={() => setColorway("indigo")}>
                Deep indigo
              </button>
            </div>
          </div>
        </div>

        <div
          className={s.tileStage}
          data-colorway={colorway}
          style={{
            backgroundImage: `url(${activeTile.src})`,
            backgroundSize: `${tileSize}px ${tileSize}px`,
            backgroundPosition: offset50 ? `${tileSize / 2}px ${tileSize / 2}px` : "0 0",
          }}
        >
          {offset50 && <div className={s.seamCross} aria-hidden="true" />}
        </div>

        <div className={s.grid4}>
          {PAPER_TILES.map((asset) => (
            <AssetCard key={asset.id} asset={asset} />
          ))}
        </div>
      </section>

      {/* 2. Packaging — Labels, Seal, Sleeve & Cut Chart */}
      <section className={s.section}>
        <p className={s.kicker}>2 · Packaging &amp; Diagrams</p>
        <h2 className="display-l">Seals, labels, sleeve band &amp; cut chart</h2>
        <div className={s.grid2}>
          {PACKAGING.map((asset) => (
            <AssetCard key={asset.id} asset={asset} />
          ))}
        </div>
      </section>

      {/* 3. Website Hero Wash + Paper Substrate Live Test */}
      <section className={s.section}>
        <div className={s.sectionHead}>
          <div>
            <p className={s.kicker}>3 · Website Background Wash</p>
            <h2 className="display-l">Hero wash + paper substrate under live type</h2>
          </div>
          <label className={s.range}>
            Wash opacity ({Math.round(washOpacity * 100)}%)
            <input
              type="range"
              min={0.04}
              max={0.5}
              step={0.02}
              value={washOpacity}
              onChange={(e) => setWashOpacity(Number(e.target.value))}
            />
          </label>
        </div>

        <div className={s.heroPreview}>
          <div className={s.heroSubstrate} aria-hidden="true" />
          <div className={s.heroWashLayer} style={{ opacity: washOpacity }} aria-hidden="true" />
          <div className={s.heroCopy}>
            <p className={s.heroKicker}>ARLINGTON HEIGHTS · EST. 1973</p>
            <h3>Hand-Cut Prime Beef &amp; Homemade Sausages</h3>
            <p>
              Aged cream butcher paper substrate layered under a sparse, low-contrast engraved livestock wash (`mix-blend-mode: multiply`), keeping the center clean for crisp display type.
            </p>
          </div>
        </div>

        <div className={s.grid2}>
          <AssetCard
            asset={{
              id: "hero-wash",
              title: "Hero Full-Bleed Wash",
              subtitle: "Sparse edge-weighted engravings with completely empty cream center",
              src: "/engravings/hero-wash.jpg",
              ratio: "16 / 9",
            }}
          />
          <AssetCard
            asset={{
              id: "paper-substrate-full",
              title: "Aged Cream Paper Substrate",
              subtitle: "Seamless organic paper fiber & faint foxing base texture",
              src: "/engravings/paper-substrate.jpg",
              ratio: "16 / 9",
            }}
          />
        </div>
      </section>

      {/* 4. Isolated Corner / Accent Spot Art */}
      <section className={s.section}>
        <p className={s.kicker}>4 · Corner &amp; Accent Spot Art</p>
        <h2 className="display-l">Isolated specimen motifs</h2>
        <div className={s.grid3}>
          {SPOT_ART.map((asset) => (
            <AssetCard key={asset.id} asset={asset} />
          ))}
        </div>
      </section>
    </div>
  );
}

function AssetCard({ asset }: { asset: Asset }) {
  return (
    <article className={s.card}>
      <div className={s.media} style={{ aspectRatio: asset.ratio }}>
        <Image src={asset.src} alt={asset.title} fill sizes="(max-width: 720px) 100vw, 560px" />
      </div>
      <div className={s.cardBody}>
        <div>
          <h3>{asset.title}</h3>
          <p>{asset.subtitle}</p>
        </div>
        <div className={s.cardActions}>
          <a href={asset.src} target="_blank" rel="noreferrer">Open full</a>
          <a href={asset.src} download={`${asset.id}.jpg`}>Download</a>
        </div>
      </div>
    </article>
  );
}

