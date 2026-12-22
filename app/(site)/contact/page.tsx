import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/Button";
import { TodayHours } from "@/components/TodayHours";
import { dayLabel, holidays, shop } from "@/lib/site";
import c from "./contact.module.css";

export const metadata: Metadata = {
  title: "Contact & Visit Us",
  description:
    "Call (847) 253-4111, check store hours, parking & peak rush tips, or get directions to Thuringer Meats at 624 Arthur Ave, Arlington Heights, IL 60005.",
};

const FULL_ADDRESS = `${shop.street}, ${shop.city}`;
const MAP_QUERY = `Thuringer Meats, ${FULL_ADDRESS}`;
const EMBED_URL = `https://www.google.com/maps?q=${encodeURIComponent(MAP_QUERY)}&z=15&output=embed`;
const DIRECTIONS_URL = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(MAP_QUERY)}&travelmode=driving`;

export default function Contact() {
  return (
    <div className={c.page}>
      <header className={c.hero}>
        <div>
          <p className={c.kicker}>Visit the Counter · Arlington Heights · Est. 1973</p>
          <h1 className="display-xl">Call or stop by</h1>
          <p className={`body-l ${c.heroSub}`}>
            Family-owned butcher shop at {FULL_ADDRESS}. <TodayHours />
          </p>
        </div>
        <div className={c.heroActions}>
          <Button href={shop.tel}>Call {shop.phone}</Button>
          <Button href="/order" variant="outline">Order Online</Button>
        </div>
      </header>

      <div className={c.grid}>
        {/* Left: Interactive Dark Google Map + Storefront Card */}
        <div className={c.leftCol}>
          <div className={c.mapCard}>
            <iframe
              src={EMBED_URL}
              className={c.mapIframe}
              allowFullScreen
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              title={`Google Map of ${shop.name} at ${FULL_ADDRESS}`}
            />
            <a
              href={DIRECTIONS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={`tm-btn tm-btn-primary ${c.directionsBtn}`}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                <path d="M12 21s-7-6.5-7-12a7 7 0 1 1 14 0c0 5.5-7 12-7 12z" />
                <circle cx="12" cy="9" r="2.5" />
              </svg>
              Get Directions to Thuringer Meats
            </a>
          </div>

          <div className={c.storefrontCard}>
            <div className={c.storefrontImgWrap}>
              <Image
                src="/photos/storefront.jpg"
                alt="The Thuringer Meats shop at 624 Arthur Ave in Arlington Heights"
                fill
                sizes="(max-width: 960px) 100vw, 240px"
                className={c.storefrontImg}
              />
            </div>
            <div className={c.storefrontBody}>
              <h2>Easy Arthur Ave Counter Pickup</h2>
              <p>
                Tucked right off Algonquin Rd &amp; Arlington Heights Rd with free front-door parking. Walk in to browse
                the full case or pick up your pre-cut online order straight from the cold room.
              </p>
            </div>
          </div>
        </div>

        {/* Right: Store Hours, Parking & Peak Rush, and Contact Cards */}
        <aside className={c.rightCol} aria-label="Shop hours, parking and contact details">
          {/* 1. Store Hours */}
          <section className={c.card} aria-labelledby="contact-hours">
            <h2 id="contact-hours" className={c.cardTitle}>Store Hours</h2>
            <dl className={c.hoursList}>
              <div className={c.hoursRow}>
                <dt>Monday – Friday</dt>
                <dd>9:00am – 5:00pm</dd>
              </div>
              <div className={c.hoursRow}>
                <dt>Saturday</dt>
                <dd>9:00am – 4:00pm</dd>
              </div>
              <div className={c.hoursRow} data-closed>
                <dt>Sunday</dt>
                <dd>Closed</dd>
              </div>
            </dl>
            <p className={c.cardDividerNote}>
              Local refrigerated van delivery available Monday – Thursday.{" "}
              <a href="#holiday-hours">See holiday hours ↓</a>
            </p>
          </section>

          {/* 2. Parking, Peak Rush & Curbside */}
          <section className={c.card} aria-labelledby="contact-parking">
            <h2 id="contact-parking" className={c.cardTitle}>Parking, Peak Rush &amp; Curbside</h2>
            <p className={c.cardCopy}>
              Free dedicated lot right in front of our Arthur Ave door. Friday afternoons and Saturday midday fill fast
              — use the side spaces along Arthur Ave or call from the lot for trunk carry-out on heavy orders.
            </p>

            <div className={c.quietBox}>
              <span>Best Quiet Windows</span>
              <strong>Mon–Thu 9:30am–11:30am &amp; 1:30pm–3:30pm</strong>
            </div>

            <div className={c.rushBox}>
              <span>Peak Rush (Busier Counter)</span>
              <strong>Fri 2:00pm–5:00pm · Sat 10:00am–2:00pm</strong>
            </div>

            <div className={c.curbsideBox}>
              Order online ahead of time, and call <a href={shop.tel}>{shop.phone}</a> when you pull up for large BBQ or
              holiday pickups — our team will help carry it straight to your trunk.
            </div>

            <div className={c.routeDirections}>
              <p>
                <strong>From I-90 (Jane Addams):</strong> Exit Arlington Heights Rd North, turn left on Algonquin Rd,
                then turn onto Arthur Ave.
              </p>
              <p>
                <strong>From Downtown Arlington Heights:</strong> Head south on Arlington Heights Rd past Golf Rd, turn
                right toward Algonquin Rd &amp; Arthur Ave.
              </p>
            </div>
          </section>

          {/* 3. Contact */}
          <section className={c.card} aria-labelledby="contact-direct">
            <h2 id="contact-direct" className={c.cardTitle}>Contact</h2>
            <div className={c.contactList}>
              <a href={shop.tel} className={c.contactItem}>
                <span aria-hidden="true">📞</span> {shop.phone}
              </a>
              <a href="mailto:info@thuringermeats.com" className={c.contactItem}>
                <span aria-hidden="true">✉️</span> info@thuringermeats.com
              </a>
              <a href={DIRECTIONS_URL} target="_blank" rel="noopener noreferrer" className={c.contactItem}>
                <span aria-hidden="true">📍</span> {FULL_ADDRESS}
              </a>
              <a href={shop.facebook} target="_blank" rel="noopener noreferrer" className={c.contactItem}>
                <span aria-hidden="true">📘</span> Follow Thuringer Meats on Facebook
              </a>
            </div>
            <div className={c.contactLinks}>
              <Link href="/order" className={c.pillLink}>Order Counter →</Link>
              <Link href="/delivery" className={c.pillLink}>Local Delivery →</Link>
              <Link href="/order/complete?big=1" className={c.pillLink}>Big / Party Order →</Link>
            </div>
          </section>
        </aside>
      </div>

      {/* Holiday Hours */}
      <section className={c.holidaysSection} id="holiday-hours" aria-labelledby="holiday-hours-heading">
        <div className={c.holidaysHead}>
          <h2 id="holiday-hours-heading" className="display-l">Holiday hours</h2>
          <p className="body-l">
            Our schedule changes around major holidays. To reserve a standing rib roast, crown roast, or holiday trays,
            call <a href={shop.tel}>{shop.phone}</a> early.
          </p>
        </div>
        <div className={c.holidaysGrid}>
          {holidays.map((h) => (
            <section key={h.name} className={c.holidayCard}>
              <h3 className="heading">{h.name}</h3>
              <dl className="tm-hours">
                {h.days.map((d) => (
                  <div key={d.date} data-closed={d.time === "Closed" || undefined}>
                    <dt>{dayLabel(d.date)}</dt>
                    <dd>{d.time}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      </section>
    </div>
  );
}
