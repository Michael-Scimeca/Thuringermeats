import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { BuyBox } from "@/components/blog/BuyBox";
import { SignupBand } from "@/components/blog/SignupBand";
import { shop } from "@/lib/site";
import s from "../../site.module.css";
import b from "../blog.module.css";

const title = "What is Thuringer sausage?";
const description = "Thuringer is a smoked German-style sausage, usually pork and beef, with a mild tang. What it is, how it differs from summer sausage and bratwurst, and how to serve it.";

export const metadata: Metadata = { title, description };

const article = {
  "@context": "https://schema.org",
  "@type": "Article",
  headline: title,
  description,
  image: "/photos/smoked.jpg",
  datePublished: "2026-12-21",
  author: { "@type": "Organization", name: shop.name },
  publisher: { "@type": "Organization", name: shop.name },
};

export default function ThuringerSausage() {
  return (
    <article>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(article) }} />
      <div className={s.top}>
        <p className="label"><Link href="/recipes#sausage">Sausage guide</Link></p>
        <h1 className="display-xl">{title}</h1>
        <p className="body-l">
          Thuringer is a smoked German-style sausage, usually made from pork and beef, with a mild tang and a gentle smoky flavor.
          It&apos;s named for Thuringia, a state in central Germany known for its sausages. We make and smoke ours here in the shop,
          and yes, we&apos;ve been Thuringer Meats since 1973.
        </p>
        <dl className={b.facts}>
          <dt>What it is</dt><dd>A smoked sausage in the summer-sausage family, usually pork and beef</dd>
          <dt>How it tastes</dt><dd>Mildly tangy, smoky, lightly spiced. Not hot</dd>
          <dt>How to serve</dt><dd>Sliced cold on a snack tray, or warmed through on the grill</dd>
          <dt>How much</dt><dd>About 2 oz a guest on a snack tray, so 1 lb feeds about 8</dd>
          <dt>Where</dt><dd>Sold by the pound. Pick up at {shop.street} or <Link href="/delivery">book local delivery</Link></dd>
        </dl>
      </div>

      <BuyBox
        title="What to buy"
        lead="Our Smoked Thuringer, plus what goes next to it on a tray. Tap to add it to your order, then pick it up or have it delivered."
        picks={[
          { id: "smoked-smoked-thuringer", note: "Made and smoked here. Ask us to slice it." },
          { id: "smoked-salami-sticks-landjaegers", note: "Another smoked snack sausage for the tray." },
          { id: "deli-sharp-cheddar-cheese", note: "The classic partner." },
          { id: "sausages-sheboygan-style-brats", note: "Want a fresh sausage for the grill instead? Start here." },
        ]}
      />

      <Image src="/photos/smoked.jpg" alt="Sausages from our smokehouse" width={2000} height={1500} sizes="100vw" className={s.wide} />

      <div className={s.prose}>
        <h2 className="display-l">How to serve it</h2>
        <ul>
          <li><strong>Snack tray.</strong> Slice it thin and set it out with sharp cheddar, crackers, pickles and a grainy mustard. This is how most of our customers eat it, at parties and on game day.</li>
          <li><strong>Off the grill.</strong> Warm whole links or thick slices over medium heat until they&apos;re hot through and lightly charred. Serve on a bun with mustard and onions.</li>
          <li><strong>Sandwiches.</strong> Thin slices on rye with Swiss and mustard.</li>
        </ul>
        <p>Keep it wrapped in the fridge. If you&apos;re not sure how long a piece will keep, ask at the counter when you pick it up.</p>

        <h2 className="display-l">Thuringer vs. summer sausage vs. bratwurst</h2>
        <p>Three sausages get mixed up a lot. Here&apos;s the short version.</p>
        <div className={b.tableWrap}>
          <table className={b.compare}>
            <thead><tr><th>Sausage</th><th>What it is</th><th>Cook it?</th></tr></thead>
            <tbody>
              <tr><th>Thuringer (ours)</th><td>Smoked, pork and beef, mildly tangy. A kind of summer sausage</td><td>Ready to slice, or warm it on the grill</td></tr>
              <tr><th>Summer sausage</th><td>The wider family of cured, smoked sausages made to keep before refrigerators. Thuringer is one of them</td><td>Usually sliced cold</td></tr>
              <tr><th>Thüringer Rostbratwurst</th><td>The fresh grilling bratwurst from Thuringia itself, a different sausage with a similar name</td><td>Yes, grill it</td></tr>
              <tr><th>Sheboygan-style brat</th><td>A fresh pork bratwurst, the Wisconsin cookout classic</td><td>Yes, grill or beer-braise it</td></tr>
            </tbody>
          </table>
        </div>

        <h2 className="display-l">How much to order</h2>
        <ul>
          <li><strong>Snack tray:</strong> about 2 oz a guest. 1 lb for 8 people, 2 lb for 15.</li>
          <li><strong>Main course on a bun:</strong> about a quarter pound a person.</li>
        </ul>
        <p>Planning for a bigger crowd? <a href={shop.tel}>Call {shop.phone}</a> and we&apos;ll put a tray together.</p>

        <p className={s.actions}>
          <Link className="tm-btn tm-btn-primary" href="/order#smoked">Order Smoked Thuringer</Link>
          <Link className="tm-btn tm-btn-outline" href="/delivery">Book delivery</Link>
        </p>

        <h2 className="display-l">Keep reading</h2>
        <ul className={b.related}>
          <li><Link href="/recipes#sausage">The rest of the sausage guide</Link></li>
          <li><Link href="/recipes/oven-baked-wings-for-the-super-bowl">Oven baked wings for the Super Bowl</Link></li>
        </ul>
      </div>

      <SignupBand title="Get the weekly specials" text="One email a week with what's fresh on the counter, a recipe, and a reminder before every holiday order deadline." />
    </article>
  );
}
