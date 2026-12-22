import type { Metadata } from "next";
import { Button } from "@/components/Button";
import { shop } from "@/lib/site";
import c from "./careers.module.css";

export const metadata: Metadata = {
  title: "Careers",
  description: "Join the team at Thuringer Meats in Arlington Heights — counter specialists, meat cutters, and local delivery drivers. Sundays off.",
};

const ROLES = [
  {
    title: "Counter & Deli Specialist",
    type: "Full-time or Part-time",
    summary: "Help neighbors choose cuts, slice homemade deli meats and cheeses to order, pack counter pickups, and keep the case looking sharp.",
  },
  {
    title: "Apprentice or Experienced Butcher",
    type: "Full-time",
    summary: "Trim prime beef, cut steaks to thickness, tie roasts, and assist with our weekly homemade sausage and smokehouse batches.",
  },
  {
    title: "Local Delivery Driver",
    type: "Part-time · Mon–Thu",
    summary: "Drive our refrigerated van on Monday–Thursday local routes around Arlington Heights and the Northwest suburbs. Clean driving record required.",
  },
];

export default function CareersPage() {
  return (
    <div className={c.page}>
      <header className={c.hero}>
        <p className={c.kicker}>Work with us · Est. 1973</p>
        <h1 className="display-xl">Careers at Thuringer Meats</h1>
        <p className="body-l">
          We&apos;re a family-owned neighborhood butcher shop in Arlington Heights. Great hours (we&apos;re closed every Sunday), real craft, and a team that knows its customers by name.
        </p>
      </header>

      <div className={c.perks}>
        <div><strong>Sundays Off</strong><span>Closed every Sunday year-round</span></div>
        <div><strong>Daytime Hours</strong><span>Mon–Fri 9am–5pm, Sat 9am–4pm</span></div>
        <div><strong>Learn Real Craft</strong><span>Hand-cutting, sausage making &amp; smoking</span></div>
      </div>

      <section className={c.roles} aria-label="Open roles">
        {ROLES.map((r) => (
          <article key={r.title} className={c.card}>
            <span className={c.type}>{r.type}</span>
            <h2 className="heading">{r.title}</h2>
            <p>{r.summary}</p>
          </article>
        ))}
      </section>

      <section className={c.apply}>
        <h2 className="display-l">How to apply</h2>
        <p>
          We keep hiring simple — stop by the shop at <strong>{shop.street}, {shop.city}</strong> and ask for the manager, or call <a href={shop.tel}>{shop.phone}</a> to introduce yourself.
        </p>
        <div className={c.actions}>
          <Button href={shop.tel}>Call {shop.phone}</Button>
          <Button href={shop.map} variant="outline">Get directions</Button>
        </div>
      </section>
    </div>
  );
}
