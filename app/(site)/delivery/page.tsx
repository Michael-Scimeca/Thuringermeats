import type { Metadata } from "next";
import { Button } from "@/components/Button";
import { delivery, zones } from "@/lib/delivery";
import { shop } from "@/lib/site";
import { vanSettings } from "@/lib/van-settings";
import { DeliveryVan } from "./DeliveryVan";
import { Scheduler } from "./Scheduler";
import { ZoneFinder } from "./ZoneFinder";
import d from "./delivery.module.css";

export const metadata: Metadata = {
  title: "Delivery",
  description: "Thuringer Meats delivers around Arlington Heights, Monday to Thursday, from $5. Minimum order $50.",
};

export default function Delivery() {
  return (
    <>
      {/* 1. The answer first: what, how to order, and CTA */}
      <section className={d.top}>
        <div className={d.intro}>
          <h1 className="display-xl">Delivery to your door</h1>
          <p className="body-l">We deliver around Arlington Heights, Monday to Thursday. Pick a day and time online, or call to order.</p>
          <ol className={d.steps} aria-label="How to order">
            <li><span><b>Schedule below or call {shop.phone}.</b> Have your name, phone, address and order ready.</span></li>
            <li><span><b>Pick a day and a time.</b> Monday to Thursday, at least 1 day ahead, in one of the three windows.</span></li>
            <li><span><b>We call to confirm</b> your order and take payment by phone.</span></li>
            <li><span><b>We deliver</b> on the day and time we agreed.</span></li>
          </ol>
          <div className={d.cta}>
            <Button href="#schedule">Schedule an online delivery</Button>
            <span className={d.ctaOr}>or</span>
            <Button href={shop.tel} variant="outline">Call {shop.phone}</Button>
          </div>
        </div>
        <DeliveryVan saved={vanSettings} showControls={process.env.NODE_ENV === "development"} />
      </section>

      {/* Book it: pick a town, a day and a window, like Hofherr's catering booking */}
      <section className={d.bookSection} id="schedule" aria-labelledby="book">
        <h2 id="book" className="display-l">Schedule a delivery</h2>
        <p className={d.lead}>Choose your items, a day, a time and your town. We call to confirm your order and take payment.</p>
        <Scheduler />
        <div className={d.goodFoot} role="note" aria-label="Good to know">
          <p>
            <b>No deliveries in holiday weeks.</b> We don&apos;t deliver in the week before Easter, the 4th of July, Labor Day, Thanksgiving or Christmas. Pick up at the shop instead.
          </p>
          <ul>
            <li>No deliveries on Friday, Saturday or Sunday.</li>
            <li>No same-day deliveries for now. We hope to add them.</li>
            <li>Ordering only a gift certificate? We mail it by USPS.</li>
          </ul>
        </div>
      </section>

      {/* 3. How much */}
      <section className={d.section} aria-labelledby="fees">
        <h2 id="fees" className="display-l">Delivery fees</h2>
        <p className={d.lead}>The fee depends on how far you are from the shop. Every order needs at least ${delivery.minimum} of products, before tax.</p>
        <div className={d.feeGrid}>
          <table className={d.fees}>
            <caption className={d.srOnly}>Delivery fee by distance from the shop</caption>
            <thead>
              <tr><th scope="col">Distance</th><th scope="col">Fee</th><th scope="col">Towns, roughly</th></tr>
            </thead>
            <tbody>
              {zones.map((z) => (
                <tr key={z.id}>
                  <th scope="row">{z.miles}</th>
                  <td className={d.fee}><b>{z.fee}</b>{z.note && <span>{z.note}</span>}</td>
                  <td className={d.towns}>{z.towns.slice(0, 6).join(", ")}{z.towns.length > 6 ? " and more" : ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <ZoneFinder />
        </div>
        <p className={d.small}>Towns are a guide, measured in a straight line from the shop. If you&apos;re near a boundary, we&apos;ll confirm your fee when you call.</p>
      </section>
    </>
  );
}
