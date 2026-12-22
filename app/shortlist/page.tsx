import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/Button";
import s from "./page.module.css";

export const metadata: Metadata = { title: "Logo shortlist" };

const finalists = [
  { id: "casnight", name: "46. Castle at night", good: "The disc works alone as an icon, sticker or stamp. The shapes are solid, so it holds up small.", weak: "Less fine engraving than the others." },
  { id: "thcastle", name: "35. Castle", good: "Tells the Thuringia story in one picture, with the most old engraving detail.", weak: "The fine lines blur when it is small." },
  { id: "thforest", name: "34. Thuringian Forest", good: "Sausage and forest in one simple shape.", weak: "You need to know about the forest to get the story." },
  { id: "widetail", name: "24. Underline", good: "The sausage underlines the name, so picture and lettering are one piece.", weak: "Without the name, the icon is only a piece of the coil." },
  { id: "wide", name: "13. Wide", good: "The simplest one. It says sausage right away.", weak: "Nothing in it says Thuringia." },
];

const fonts = [
  { name: "Thuringer Slab", className: "label-l", sample: "Butcher & Deli", job: "The logo, labels, tags and card titles. One to four words, 5% letter spacing everywhere, the same as the logo." },
  { name: "Playfair Display", className: "heading", sample: "Cut fresh every morning", job: "Headlines only, in weight 800 or 600. Never for the shop name, so it doesn't compete with the logo." },
  { name: "Raleway", className: "body", sample: "Call us or stop by.", job: "Everything you read: text, menus, buttons, phone and hours, in weight 400 or 600." },
];

/** The logo on a shop front, in gold on the midnight sign board. */
function Storefront({ id, name }: { id: string; name: string }) {
  return (
    <svg viewBox="0 0 600 400" role="img" aria-label={`${name} on a storefront sign`}>
      <defs>
        <pattern id={`brick-${id}`} width="40" height="20" patternUnits="userSpaceOnUse">
          <rect width="40" height="20" fill="#5d2a24" />
          <path d="M1 1h38v8H1zM-19 11h38v8h-38zM21 11h38v8H21z" fill="#8a4437" />
        </pattern>
      </defs>
      <rect width="600" height="400" fill={`url(#brick-${id})`} />
      <rect x="46" y="22" width="508" height="186" fill="#c9962e" />
      <rect x="52" y="28" width="496" height="174" fill="#1e2033" />
      <image href={`/logos/${id}-gold.svg`} x="56" y="32" width="488" height="166" />
      <rect x="40" y="232" width="520" height="168" fill="#14162a" />
      <rect x="56" y="262" width="300" height="112" fill="#f0cf8d" />
      <path d="M56 280H356M206 262V374" stroke="#14162a" strokeWidth="5" />
      <path d="M76 280v34M106 280v34M136 280v34M166 280v34M236 280v34M266 280v34M296 280v34M326 280v34" stroke="#7a2f22" strokeWidth="11" strokeLinecap="round" />
      <rect x="392" y="262" width="126" height="138" fill="#272a42" stroke="#c9962e" strokeWidth="3" />
      <rect x="410" y="280" width="90" height="72" fill="#f0cf8d" />
      <circle cx="504" cy="368" r="4" fill="#c9962e" />
      {Array.from({ length: 13 }, (_, i) => (
        <path key={i} d={`M${40 + i * 40} 222h40v26a20 14 0 0 1-40 0z`} fill={i % 2 ? "#f3ebdd" : "#9e2b25"} />
      ))}
    </svg>
  );
}

/** The logo printed on a sticker that closes a paper parcel. */
function Parcel({ id, name }: { id: string; name: string }) {
  return (
    <svg viewBox="0 0 600 400" role="img" aria-label={`${name} on a deli paper wrap`}>
      <rect width="600" height="400" fill="#4a4038" />
      <path d="M44 62Q300 40 556 62Q572 200 556 344Q300 364 44 344Q28 200 44 62Z" fill="#c9a77a" />
      <path d="M44 62L190 200L44 344M556 62L410 200L556 344" fill="none" stroke="#a98556" strokeWidth="3" />
      <path d="M190 200L44 62Q28 200 44 344ZM410 200L556 62Q572 200 556 344Z" fill="#b8946a" />
      <path d="M300 50V354M34 200H566" stroke="#f3ebdd" strokeWidth="5" />
      <rect x="92" y="120" width="416" height="160" rx="6" fill="#fff" />
      <image href={`/logos/${id}-ink.svg`} x="100" y="128" width="400" height="144" />
    </svg>
  );
}

export default function Shortlist() {
  return (
    <main className={s.page}>
      <h1 className="display-l">Five finalists</h1>
      <p className="body-l">Each logo in the same four places, so you can compare them fairly: a website header, a shop sign, deli paper and a small icon.</p>

      {finalists.map((d) => (
        <section key={d.id} aria-labelledby={d.id}>
          <h2 className="heading" id={d.id}>{d.name}</h2>
          <dl className={s.notes}>
            <div><dt>Good</dt><dd>{d.good}</dd></div>
            <div><dt>Watch out</dt><dd>{d.weak}</dd></div>
          </dl>

          {/* eslint-disable @next/next/no-img-element -- static SVGs, nothing to optimize */}
          <figure>
            <div className={s.header}>
              <img src={`/logos/${d.id}-gold.svg`} alt={`${d.name} in a website header`} width={1940} height={660} />
              <span className={s.nav}><span>Home</span><span>About</span><span>Products</span><span>Delivery</span></span>
              <span className={s.phone}>(847) 253-4111</span>
            </div>
            <figcaption>Website header</figcaption>
          </figure>
          <div className={s.tiles}>
            <figure><Storefront id={d.id} name={d.name} /><figcaption>Shop sign</figcaption></figure>
            <figure><Parcel id={d.id} name={d.name} /><figcaption>Deli paper</figcaption></figure>
            <figure>
              <div className={s.icons}>
                <div className={s.tab}><img src={`/logos/${d.id}-mark-ink.svg`} alt="" width={16} height={16} /> Thuringer Meats</div>
                <div className={s.sizes}>
                  <img src={`/logos/${d.id}-mark-gold.svg`} alt={`${d.name} as an app icon`} width={96} height={96} />
                  <img src={`/logos/${d.id}-mark-ink.svg`} alt={`${d.name} as a 48 pixel icon`} width={48} height={48} />
                  <img src={`/logos/${d.id}-mark-ink.svg`} alt={`${d.name} as a 24 pixel icon`} width={24} height={24} />
                </div>
              </div>
              <figcaption>Browser tab and small icons</figcaption>
            </figure>
          </div>
          {/* eslint-enable @next/next/no-img-element */}
        </section>
      ))}

      <section aria-labelledby="fonts">
        <h2 className="display-l" id="fonts">The logo and the site fonts together</h2>
        <p>Every finalist uses Thuringer Slab, so this works the same whichever one you pick.</p>
        <div className={s.type}>
          <figure>
            <div className={s.hero}>
              {/* eslint-disable-next-line @next/next/no-img-element -- static SVG, nothing to optimize */}
              <img src="/logos/casnight-gold.svg" alt="46. Castle at night above a sample home page" width={1940} height={660} />
              <p className="label-s">Butcher & Deli</p>
              <p className="display-xl">Cut fresh every morning</p>
              <p className="body-l">A family owned butcher shop in Arlington Heights since 1973.</p>
              <Button href="tel:+18472534111">Call (847) 253-4111</Button>
            </div>
            <figcaption>A sample home page</figcaption>
          </figure>
          <ul className={s.fonts}>
            {fonts.map((x) => (
              <li key={x.name}>
                <p className={x.className}>{x.sample}</p>
                <b>{x.name}</b>
                <p>{x.job}</p>
              </li>
            ))}
          </ul>
        </div>
        <p><Link className={s.more} href="/design-system#type">See the full type scale</Link></p>
      </section>

      <section className={s.pick} aria-labelledby="pick">
        <h2 className="display-l" id="pick">Go with number 46</h2>
        <p className="body-l">It keeps the castle and the link you liked in number 35, and it has the clearest icon at small sizes. The disc gives you a sticker, a stamp and a profile picture without drawing anything new.</p>
        <p>If you prefer the old engraved look, pick 35 for signs and paper and use the disc from 46 for small sizes.</p>
        <p><Link href="/logos">See all the logos</Link></p>
      </section>
    </main>
  );
}
