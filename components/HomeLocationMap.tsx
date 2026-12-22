"use client";

import { shop } from "@/lib/site";
import s from "./HomeLocationMap.module.css";

const FULL_ADDRESS = `${shop.street}, ${shop.city}`;
const MAP_QUERY = `Thuringer Meats, ${FULL_ADDRESS}`;
const EMBED_URL = `https://www.google.com/maps?q=${encodeURIComponent(MAP_QUERY)}&z=15&output=embed`;
const DIRECTIONS_URL = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(MAP_QUERY)}&travelmode=driving`;

export function HomeLocationMap() {
  return (
    <section className={s.mapSection} aria-label="Thuringer Meats shop location map">
      <a href={DIRECTIONS_URL} target="_blank" rel="noopener noreferrer" className={s.addressBar}>
        <span className={s.pinIcon} aria-hidden="true">📍</span>
        <span className={s.addressText}>{FULL_ADDRESS}</span>
        <span className={s.sep} aria-hidden="true">·</span>
        <span className={s.hoursText}>Mon–Fri 9–5 · Sat 9–4</span>
      </a>

      <div className={s.mapWrap}>
        <iframe
          src={EMBED_URL}
          className={s.mapIframe}
          allowFullScreen
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          title={`Google Map of ${shop.name} at ${FULL_ADDRESS}`}
        />

        <a
          href={DIRECTIONS_URL}
          target="_blank"
          rel="noopener noreferrer"
          className={`tm-btn tm-btn-primary ${s.directionsBtn}`}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
            <path d="M12 21s-7-6.5-7-12a7 7 0 1 1 14 0c0 5.5-7 12-7 12z" />
            <circle cx="12" cy="9" r="2.5" />
          </svg>
          Get Directions to Thuringer Meats
        </a>
      </div>
    </section>
  );
}
