import Image from "next/image";
import type { Metadata } from "next";
import { Button } from "@/components/Button";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { InfoCard } from "@/components/InfoCard";
import { Seal } from "@/components/Seal";
import { Tag } from "@/components/Tag";
import { ThemeToggle } from "@/components/ThemeToggle";
import { glyphs, palette, roles, typeScale } from "@/lib/tokens";
import { ResponsivePreview } from "./ResponsivePreview";
import s from "./page.module.css";

export const metadata: Metadata = {
  title: "Design System",
  description: "Living reference for Thuringer Meats typography, semantic color tokens, components, spacing, motion, themes, and responsive viewport previews.",
  robots: { index: false, follow: false },
};

const TOC = [
  { id: "typography", index: "01.", label: "Typography" },
  { id: "colors", index: "02.", label: "Color Tokens" },
  { id: "controls", index: "03.", label: "Buttons, Inputs & Status" },
  { id: "cards", index: "04.", label: "Cards, Tags & Badge" },
  { id: "spacing", index: "05.", label: "Spacing & Layout" },
  { id: "motion", index: "06.", label: "Motion & Shadows" },
  { id: "themes", index: "07.", label: "Themes (Midnight / Cream)" },
  { id: "responsive", index: "08.", label: "Responsive & Live Preview" },
];

const SPACING_TOKENS = [
  { name: "--space-1", value: "4px", px: 4, desc: "Micro gap" },
  { name: "--space-2", value: "8px", px: 8, desc: "Compact inline gap" },
  { name: "--space-3", value: "12px", px: 12, desc: "Card internal gap" },
  { name: "--space-4", value: "16px", px: 16, desc: "Base unit / button gap" },
  { name: "--space-5", value: "20px", px: 20, desc: "Panel padding" },
  { name: "--space-6", value: "24px", px: 24, desc: "Card padding / grid gap" },
  { name: "--space-8", value: "32px", px: 32, desc: "Section split gap" },
  { name: "--space-12", value: "48px", px: 48, desc: "Section vertical rhythm" },
];

const LAYOUT_TOKENS = [
  { name: "--container", value: "1500px", desc: "Max content container width across all pages, header & footer" },
  { name: "--edge", value: "max(clamp(20px, 3vw, 35px), (100vw - 1500px) / 2)", desc: "Responsive horizontal gutter outside 1500px content" },
  { name: "--page-top", value: "56px", desc: "Unified top breathing room under sticky header" },
  { name: "--radius-sm / --radius-pill", value: "4px / 999px", desc: "Crisp butcher-label corners & status pills" },
];

const MOTION_TOKENS = [
  { name: "Fly-to-Cart Arc", value: "cubic-bezier(0.32, 0.04, 0.68, 0.98)", desc: "Gravity-drop parabolic arc (700–1650ms) with gold sparkle trail & plunge-top sink" },
  { name: "Cart Catch Bounce", value: "cubic-bezier(0.22, 1, 0.36, 1) · 440ms", desc: "Anticipation widen → squash/tilt catch → badge pop (1.45×)" },
  { name: "Sticky Nav Shadow", value: "var(--nav-shadow) · 0.2s ease", desc: "Appears smoothly only when scrolled (html[data-scrolled='true'])" },
  { name: "Reduced Motion", value: "@media (prefers-reduced-motion: reduce)", desc: "Disables flight arcs, smooth scroll & hover transitions automatically" },
];

function ThemeSample({ theme, name }: { theme: "light" | "dark"; name: string }) {
  return (
    <div className={s.theme} data-theme={theme}>
      <div className={s.themeInner}>
        <p className={`label-s ${s.kicker}`}>{name} theme</p>
        <p className="display-l">Your local, full service butcher shop</p>
        <p className={s.muted}>Known for professional service and high-quality hand-cut meats since 1973.</p>
        <div className={s.row}>
          <Button href="tel:+18472534111">Call (847) 253-4111</Button>
          <Button href="#themes" variant="outline">Delivery details</Button>
        </div>
        <InfoCard title="Hours" tag={<Tag>Fresh today</Tag>}>
          Mon to Fri 9am to 5pm<br />Sat 9am to 4pm<br />Sun closed
        </InfoCard>
      </div>
    </div>
  );
}

export default function DesignSystem() {
  return (
    <>
      <Header />
      <main className={s.page}>
        <header className={s.hero}>
          <div className={s.heroCopy}>
            <p className={`label-l ${s.kicker}`}>Living Brand &amp; UI Reference</p>
            <h1 className="display-xl">Design System</h1>
            <p className="body-l">
              Midnight navy, antique gold, and warm butcher cream — built for a family butcher shop in Arlington Heights since 1973. Headlines use Playfair Display, stamps and labels use Thuringer Slab, and UI copy uses Raleway.
            </p>
          </div>
          <div className={s.heroRight}>
            <Seal size={156} />
          </div>
        </header>

        <div className={s.grid}>
          {/* Sticky On This Page Sidebar (Hofherr style) */}
          <aside className={s.sidebar} aria-label="Design System sections">
            <div className={s.sidebarPanel}>
              <h2 className={s.sidebarHeading}>On This Page</h2>
              <ol className={s.tocList}>
                {TOC.map((item) => (
                  <li key={item.id}>
                    <a href={`#${item.id}`} className={s.tocLink}>
                      <span className={s.tocIndex}>{item.index}</span>
                      <span>{item.label}</span>
                    </a>
                  </li>
                ))}
              </ol>
              <div className={s.sidebarFoot}>
                <ThemeToggle />
              </div>
            </div>
          </aside>

          <div className={s.mainCol}>
            {/* 01 Typography */}
            <section id="typography" className={s.section}>
              <h2 className={s.sectionTitle}><span className={s.sectionNum}>01</span>Typography</h2>
              <p className={s.sectionLead}>Three typefaces, each with one distinct job. Keep Thuringer Slab to 1–4 words; numbers stay full-height lining numerals globally.</p>

              <div className={s.fontGrid}>
                <div className={s.fontCard}>
                  <span className={s.fontPreviewPlay}>Aa</span>
                  <div className={s.fontMeta}>
                    <strong>Playfair Display</strong>
                    <code>var(--display)</code>
                    <span>Headlines &amp; editorial titles · 600, 800</span>
                  </div>
                </div>
                <div className={s.fontCard}>
                  <span className={s.fontPreviewSlab}>AA</span>
                  <div className={s.fontMeta}>
                    <strong>Thuringer Slab</strong>
                    <code>var(--label)</code>
                    <span>Logo, buttons, tags, kickers · 5% tracking</span>
                  </div>
                </div>
                <div className={s.fontCard}>
                  <span className={s.fontPreviewSans}>Aa</span>
                  <div className={s.fontMeta}>
                    <strong>Raleway</strong>
                    <code>var(--sans)</code>
                    <span>Body copy, navigation, forms · 400, 600</span>
                  </div>
                </div>
              </div>

              <h3 className={s.subTitle}>Type Scale</h3>
              <div className={s.scale}>
                {typeScale.map((t) => (
                  <div key={t.name} className={s.scaleRow}>
                    <div className={s.scaleMeta}>
                      <code>.{t.name}</code>
                      <span>{t.spec}</span>
                    </div>
                    <p className={t.name}>{t.sample}</p>
                  </div>
                ))}
              </div>

              <h3 className={s.subTitle}>Thuringer Slab Character Set</h3>
              <ul className={s.glyphs}>
                {glyphs.map((g) => <li key={g}>{g}</li>)}
              </ul>
            </section>

            {/* 02 Color Tokens */}
            <section id="colors" className={s.section}>
              <h2 className={s.sectionTitle}><span className={s.sectionNum}>02</span>Color Tokens</h2>
              <p className={s.sectionLead}>Synced with `app/globals.css` and live-customizable via the bottom-left **Backgrounds** panel.</p>

              <ul className={s.swatches}>
                {palette.map((c) => (
                  <li key={c.hex}>
                    <div className={s.chip} style={{ background: c.hex }} />
                    <b>{c.name}</b>
                    <code>{c.hex}</code>
                    <span>{c.use}</span>
                  </li>
                ))}
              </ul>

              <h3 className={s.subTitle}>Semantic Roles by Theme</h3>
              <div className={s.scroll}>
                <table className={s.roles}>
                  <thead>
                    <tr><th>Token</th><th>Cream</th><th>Midnight</th><th>Usage</th></tr>
                  </thead>
                  <tbody>
                    {roles.map((r) => (
                      <tr key={r.name}>
                        <td><code>--{r.name}</code></td>
                        <td><i className={s.dot} style={{ background: r.light }} /><code>{r.light}</code></td>
                        <td><i className={s.dot} style={{ background: r.dark }} /><code>{r.dark}</code></td>
                        <td>{r.use}</td>
                      </tr>
                    ))}
                    <tr>
                      <td><code>--border-accent</code></td>
                      <td><i className={s.dot} style={{ background: "#c9962e" }} /><code>#c9962e</code></td>
                      <td><i className={s.dot} style={{ background: "#c9962e" }} /><code>#c9962e</code></td>
                      <td>Featured borders, active states &amp; 1px input focus</td>
                    </tr>
                    <tr>
                      <td><code>--input-ink</code></td>
                      <td><i className={s.dot} style={{ background: "#1e2033" }} /><code>#1e2033</code></td>
                      <td><i className={s.dot} style={{ background: "#f3ebdd" }} /><code>#f3ebdd</code></td>
                      <td>Typed text inside inputs, selects &amp; textareas</td>
                    </tr>
                    <tr>
                      <td><code>--input-placeholder</code></td>
                      <td><i className={s.dot} style={{ background: "#6e6a62" }} /><code>#6e6a62</code></td>
                      <td><i className={s.dot} style={{ background: "#9ca3b8" }} /><code>#9ca3b8</code></td>
                      <td>Placeholder hint text inside form fields</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            {/* 03 Buttons, Inputs & Status */}
            <section id="controls" className={s.section}>
              <h2 className={s.sectionTitle}><span className={s.sectionNum}>03</span>Buttons, Inputs &amp; Status</h2>
              <p className={s.sectionLead}>One gold primary CTA per view; 1px gold inline focus borders on all inputs; custom gold chevron on selects.</p>

              <div className={s.demoBox}>
                <div className={s.row}>
                  <Button href="#controls">Primary Gold CTA</Button>
                  <Button href="#controls" variant="outline">Secondary Outline</Button>
                  <button type="button" className="tm-btn tm-btn-primary" disabled style={{ opacity: 0.45 }}>Disabled</button>
                </div>

                <div className={s.row}>
                  <span className={s.pillGold}>Big order · 20–40 guests</span>
                  <span className={s.pillGreen}>● Open · 9am–5pm</span>
                  <span className={s.pillBlue}>Being cut</span>
                  <Tag>Fresh today</Tag>
                  <Tag>Holiday hours</Tag>
                </div>

                <div className={s.formDemo}>
                  <label className={s.field}>
                    Text input (focus for 1px gold border)
                    <input type="text" placeholder="Note: 1.5 in thick, trimmed…" />
                  </label>
                  <label className={s.field}>
                    Select with global gold chevron
                    <select defaultValue="steaks">
                      <option value="steaks">Steaks (14 cuts)</option>
                      <option value="sausages">Homemade sausages (19)</option>
                      <option value="roasts">Roasts (18)</option>
                    </select>
                  </label>
                </div>
              </div>
            </section>

            {/* 04 Cards, Tags & Badge */}
            <section id="cards" className={s.section}>
              <h2 className={s.sectionTitle}><span className={s.sectionNum}>04</span>Cards, Tags &amp; Badge</h2>
              <p className={s.sectionLead}>Printed-label double-frame cards, official brand seal, and 19th-century Victorian wood-engraving spot medallions.</p>

              <div className={s.cards}>
                <InfoCard title="Hours">Mon to Fri 9am to 5pm<br />Sat 9am to 4pm<br />Sun closed</InfoCard>
                <InfoCard title="Visit us">624 Arthur Ave<br />Arlington Heights, IL 60005</InfoCard>
                <InfoCard title="Delivery" tag={<Tag>Mon–Thu</Tag>}>Local refrigerated van delivery. Order 1 day ahead.</InfoCard>
              </div>

              <div className={s.seals}>
                <Seal size={180} />
                <Seal size={108} decorative />
                <div className={s.engravingMedallion}>
                  <Image src="/engravings/spot-cleaver-knife.jpg" alt="Engraved cleaver and knife" width={108} height={108} />
                </div>
                <div className={s.engravingMedallion}>
                  <Image src="/engravings/spot-sausages.jpg" alt="Engraved sausages" width={108} height={108} />
                </div>
              </div>
            </section>

            {/* 05 Spacing & Layout */}
            <section id="spacing" className={s.section}>
              <h2 className={s.sectionTitle}><span className={s.sectionNum}>05</span>Spacing &amp; Layout</h2>
              <p className={s.sectionLead}>4px base rhythm paired with a unified 1500px container width and responsive side padding.</p>

              <div className={s.spaceList}>
                {SPACING_TOKENS.map((sp) => (
                  <div key={sp.name} className={s.spaceRow}>
                    <code>{sp.name}</code>
                    <span className={s.spaceVal}>{sp.value}</span>
                    <div className={s.spaceBarWrap}>
                      <div className={s.spaceBar} style={{ width: `${sp.px * 4}px` }} />
                    </div>
                    <span className={s.muted}>{sp.desc}</span>
                  </div>
                ))}
              </div>

              <div className={s.tokenGrid}>
                {LAYOUT_TOKENS.map((t) => (
                  <div key={t.name} className={s.tokenCard}>
                    <code>{t.name}</code>
                    <strong>{t.value}</strong>
                    <span>{t.desc}</span>
                  </div>
                ))}
              </div>
            </section>

            {/* 06 Motion & Shadows */}
            <section id="motion" className={s.section}>
              <h2 className={s.sectionTitle}><span className={s.sectionNum}>06</span>Motion &amp; Shadows</h2>
              <div className={s.tokenGrid}>
                {MOTION_TOKENS.map((m) => (
                  <div key={m.name} className={s.tokenCard}>
                    <strong>{m.name}</strong>
                    <code>{m.value}</code>
                    <span>{m.desc}</span>
                  </div>
                ))}
              </div>
            </section>

            {/* 07 Themes */}
            <section id="themes" className={s.section}>
              <h2 className={s.sectionTitle}><span className={s.sectionNum}>07</span>Themes (Midnight &amp; Cream)</h2>
              <p className={s.sectionLead}>Identical semantic components rendered side-by-side in Midnight (dark) and Cream (light).</p>
              <div className={s.themes}>
                <ThemeSample theme="dark" name="Midnight" />
                <ThemeSample theme="light" name="Cream" />
              </div>
            </section>

            {/* 08 Responsive & Live Preview */}
            <section id="responsive" className={s.section}>
              <h2 className={s.sectionTitle}><span className={s.sectionNum}>08</span>Responsive &amp; Live Preview</h2>
              <p className={s.sectionLead}>Inspect any Thuringer Meats route at exact mobile, tablet, or 1500px desktop widths inside a live preview frame or pop-out window.</p>
              <ResponsivePreview />
            </section>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
