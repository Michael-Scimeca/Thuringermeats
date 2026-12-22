import type { Metadata } from "next";
import Link from "next/link";
import { BuyBox } from "@/components/blog/BuyBox";
import { Button } from "@/components/Button";
import { shop } from "@/lib/site";
import s from "./specials.module.css";

export const metadata: Metadata = {
  title: "Weekly specials",
  description: "This week's counter favorites, seasonal roasts, and homemade German sausage highlights at Thuringer Meats in Arlington Heights.",
};

const HIGHLIGHTS = [
  {
    kicker: "From the smokehouse",
    title: "House-Smoked Thuringer & Polish",
    body: "Smoked in-house every week using our 1973 spice blends. Order by the pound for grilling, simmering, or slicing cold on a platter.",
    href: "/order#smoked",
    cta: "Browse smoked meats →",
  },
  {
    kicker: "Holiday & weekend centerpiece",
    title: "Standing Prime Rib & Boneless Turduckens",
    body: "Hand-trimmed, frenched, and tied to order. Reserve early for holiday weeks — we cut every roast to your exact guest count.",
    href: "/order/complete?big=1",
    cta: "Reserve a big order →",
  },
  {
    kicker: "Game day & family nights",
    title: "Triple Play Burgers & Homemade Dinners",
    body: "Brisket, short rib, and chuck blended fresh in-house, plus heat-and-eat meatloaf, lasagna, pot pies, and homemade sides.",
    href: "/order#burgers",
    cta: "See burgers & dinners →",
  },
];

export default function SpecialsPage() {
  return (
    <div className={s.page}>
      <header className={s.hero}>
        <p className={s.kicker}>At the counter this week</p>
        <h1 className="display-xl">Weekly specials &amp; seasonal cuts</h1>
        <p className="body-l">
          Our counter rotates with the season — prime dry-trimmed steaks, fresh batches of homemade sausages, and holiday roasts cut to order. Call <a href={shop.tel}>{shop.phone}</a> for today&apos;s exact per-pound pricing.
        </p>
        <div className={s.actions}>
          <Button href="/order">Shop full counter</Button>
          <Button href="/order/complete?big=1" variant="outline">Plan a big order</Button>
        </div>
      </header>

      <section className={s.cards} aria-label="Featured counter highlights">
        {HIGHLIGHTS.map((h) => (
          <article key={h.title} className={s.card}>
            <p className={s.kicker}>{h.kicker}</p>
            <h2 className="heading">{h.title}</h2>
            <p>{h.body}</p>
            <Link href={h.href} className={s.link}>{h.cta}</Link>
          </article>
        ))}
      </section>

      <BuyBox
        title="Counter favorites this week"
        lead="Tap any cut below to add it straight to your pickup or local delivery order — weighed and priced fresh at the counter."
        picks={[
          { id: "steaks-bone-in-ribeye-cowboy-cut", note: "Ask for 1.5–2 in thick in your item note." },
          { id: "steaks-filet-mignon-beef-tenderloin", note: "Hand-trimmed center cut, sold by the pound." },
          { id: "sausages-smoked-thuringer", note: "Our namesake sausage, smoked in house." },
          { id: "sausages-sheboygan-style-brats", note: "Fresh batch ground daily — pair with sauerkraut." },
          { id: "roasts-prime-rib-roast", note: "Frenched & tied on request — allow 24–48h for large roasts." },
          { id: "burgers-triple-play-burger-brisket-short-ribs-chuck", note: "Brisket, short rib & chuck patties." },
        ]}
      />
    </div>
  );
}
