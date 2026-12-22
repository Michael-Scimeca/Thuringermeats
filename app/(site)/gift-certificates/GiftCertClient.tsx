"use client";

import Image from "next/image";
import { useState } from "react";
import { shop } from "@/lib/site";
import g from "./gifts.module.css";

const AMOUNTS = [25, 50, 75, 100, 150, 200];

export function GiftCertClient() {
  const [amount, setAmount] = useState(100);
  const [custom, setCustom] = useState("");
  const [fulfillment, setFulfillment] = useState<"pickup" | "mail">("pickup");
  const [toName, setToName] = useState("");
  const [fromName, setFromName] = useState("");
  const [note, setNote] = useState("");
  const [phone, setPhone] = useState("");
  const [mailAddress, setMailAddress] = useState("");
  const [sent, setSent] = useState(false);

  const effectiveAmount = custom ? Number(custom) || 0 : amount;
  const ready = effectiveAmount >= 10 && phone.trim().length > 0 && (fulfillment === "pickup" || mailAddress.trim().length > 0);

  return (
    <div className={g.page}>
      <header className={g.hero}>
        <p className={g.kicker}>Give the butcher shop</p>
        <h1 className="display-xl">Gift certificates</h1>
        <p className="body-l">
          Good toward every steak, homemade sausage, smoked roast, deli tray, or dinner at the counter. Never expires — pick up in person at {shop.street} or we&apos;ll mail it by USPS.
        </p>
      </header>

      <div className={g.layout}>
        <form
          className={g.form}
          onSubmit={(e) => {
            e.preventDefault();
            setSent(true);
          }}
        >
          <div className={g.block}>
            <span className={g.stepLabel}>1. Choose an amount</span>
            <div className={g.amounts}>
              {AMOUNTS.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  data-active={!custom && amount === amt ? "true" : undefined}
                  onClick={() => { setAmount(amt); setCustom(""); setSent(false); }}
                >
                  ${amt}
                </button>
              ))}
            </div>
            <label className={g.field}>
              Or custom amount ($)
              <input
                inputMode="decimal"
                placeholder="e.g. 125"
                value={custom}
                onChange={(e) => { setCustom(e.target.value.replace(/[^\d]/g, "")); setSent(false); }}
              />
            </label>
          </div>

          <div className={g.block}>
            <span className={g.stepLabel}>2. How should we get it to you?</span>
            <div className={g.toggle}>
              <button type="button" aria-pressed={fulfillment === "pickup"} onClick={() => { setFulfillment("pickup"); setSent(false); }}>
                Pick up at the shop
              </button>
              <button type="button" aria-pressed={fulfillment === "mail"} onClick={() => { setFulfillment("mail"); setSent(false); }}>
                Mail by USPS
              </button>
            </div>
            {fulfillment === "mail" && (
              <label className={g.field}>
                Mailing address
                <textarea
                  rows={2}
                  required
                  placeholder="Recipient name, street address, city, state & ZIP"
                  value={mailAddress}
                  onChange={(e) => { setMailAddress(e.target.value); setSent(false); }}
                />
              </label>
            )}
          </div>

          <div className={g.block}>
            <span className={g.stepLabel}>3. Gift details &amp; your phone</span>
            <div className={g.two}>
              <label className={g.field}>
                To (recipient name)
                <input placeholder="Dad, Uncle Joe…" value={toName} onChange={(e) => { setToName(e.target.value); setSent(false); }} />
              </label>
              <label className={g.field}>
                From
                <input placeholder="Your name" value={fromName} onChange={(e) => { setFromName(e.target.value); setSent(false); }} />
              </label>
            </div>
            <label className={g.field}>
              Personal message (optional)
              <input placeholder="Happy grilling!" value={note} onChange={(e) => { setNote(e.target.value); setSent(false); }} />
            </label>
            <label className={g.field}>
              Your phone number (we call to confirm &amp; take payment)
              <input type="tel" required placeholder="(847) 555-0199" value={phone} onChange={(e) => { setPhone(e.target.value); setSent(false); }} />
            </label>
          </div>

          {sent ? (
            <div className={g.sent} role="status">
              <p className="label-l">Request received</p>
              <p>
                To finalize your <strong>${effectiveAmount}</strong> gift certificate right away, call <a href={shop.tel}>{shop.phone}</a> or stop by {shop.street}.
              </p>
            </div>
          ) : (
            <button type="submit" className="tm-btn tm-btn-primary" disabled={!ready}>
              Request ${effectiveAmount || 0} gift certificate
            </button>
          )}
        </form>

        {/* Live Certificate Preview */}
        <aside className={g.previewCol}>
          <div className={g.certCard}>
            <div className={g.certSeal}>
              <Image src="/engravings/seal-hog.jpg" alt="" width={68} height={68} />
            </div>
            <p className={g.certBrand}>THURINGER MEATS</p>
            <p className={g.certSub}>BUTCHERS SINCE 1973 · ARLINGTON HEIGHTS, IL</p>
            <p className={g.certAmt}>${effectiveAmount || 0}</p>
            <p className={g.certMeta}>
              {toName ? `For ${toName}` : "Official Butcher Shop Gift Certificate"}
              {fromName ? ` · From ${fromName}` : ""}
            </p>
            {note && <p className={g.certNote}>&ldquo;{note}&rdquo;</p>}
            <p className={g.certFoot}>Good on all cuts, homemade sausages &amp; prepared dinners · Never expires</p>
          </div>

          <div className={g.facts}>
            <h2 className="heading">Good to know</h2>
            <ul>
              <li>Paid gift certificates never expire and carry zero fees.</li>
              <li>Stop into {shop.street} any open day for instant in-person pickup.</li>
              <li>Ordering only a gift certificate? Call <a href={shop.tel}>{shop.phone}</a> and we&apos;ll drop it in the USPS mail for you.</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
