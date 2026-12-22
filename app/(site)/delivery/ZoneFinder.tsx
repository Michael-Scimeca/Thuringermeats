"use client";

import { selectedTown } from "@/lib/cart";
import { allTowns, borderline } from "@/lib/delivery";
import { shop } from "@/lib/site";
import d from "./delivery.module.css";

/** Pick your town, see your fee. Synced with the delivery scheduler above. */
export function ZoneFinder() {
  const town = selectedTown.use();
  const hit = allTowns.find((t) => t.town === town);
  return (
    <div className={d.finder}>
      <label htmlFor="town">Where should we deliver?</label>
      <select id="town" value={town} onChange={(e) => selectedTown.set(e.target.value)}>
        <option value="">Choose your town</option>
        {allTowns.map((t) => <option key={t.town}>{t.town}</option>)}
        <option value="other">Somewhere else</option>
      </select>
      <p className={d.finderResult} aria-live="polite">
        {hit ? (
          <>
            <b>{hit.zone.miles}: {hit.zone.fee === "Call us" ? "special fee, call us" : `${hit.zone.fee} delivery`}.</b>{" "}
            {hit.zone.note && `${hit.zone.note}. `}
            {borderline.includes(hit.town) && "Parts of this town are near a zone line, so your exact address decides the fee."}
          </>
        ) : town === "other" ? (
          <>Call <a href={shop.tel}>{shop.phone}</a> and we&apos;ll tell you if we can get there.</>
        ) : (
          "Your fee shows here."
        )}
      </p>
    </div>
  );
}
