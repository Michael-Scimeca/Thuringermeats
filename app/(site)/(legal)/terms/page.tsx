import type { Metadata } from "next";
import Link from "next/link";
import { shop } from "@/lib/site";
import { LegalShell } from "../LegalShell";
import l from "../legal.module.css";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Terms governing online pickup orders, local delivery requests, and use of the Thuringer Meats website.",
};

export default function TermsPage() {
  return (
    <LegalShell
      current="/terms"
      title="Terms of Service"
      lead="By using thuringermeats.com or submitting a pickup or local delivery request, you agree to the practical shop terms below."
    >
      <section>
        <h2>1. Hand-Cut &amp; Variable-Weight Pricing</h2>
        <p>
          Nearly every cut at {shop.name} is hand-cut to order. Burgers and prepared dinners are ordered by the piece, while steaks, sausages, roasts, deli meats, and most other cuts are ordered by the pound. Final weights and pricing are determined at the butcher scale at pickup or prior to delivery dispatch.
        </p>
      </section>

      <section>
        <h2>2. Pickup Lead Times &amp; Local Delivery</h2>
        <ul>
          <li><strong>Counter pickup:</strong> Same-day pickup orders require at least 2 hours of butcher prep time during open shop hours. Orders placed after the daily cutoff roll to the next open business day.</li>
          <li><strong>Local delivery:</strong> Runs Monday through Thursday only, with at least 1 day advance notice and minimum order thresholds by delivery zone. No deliveries are scheduled during major holiday weeks (Easter, 4th of July, Labor Day, Thanksgiving, Christmas).</li>
          <li><strong>Big orders &amp; events:</strong> Bulk orders, whole hogs, and large holiday roasts require confirmation from our butchers; we recommend at least 48 hours&apos; notice.</li>
        </ul>
      </section>

      <section>
        <h2>3. Order Changes &amp; Cancellations</h2>
        <p>
          Need to adjust a thickness, add a cut, or reschedule? Please call <a href={shop.tel}>{shop.phone}</a> as soon as possible — and before store close the day prior for local delivery orders. See our <Link href="/order-policy">Order &amp; Allergen Policy</Link> for full details.
        </p>
      </section>

      <section>
        <h2>4. Food Safety &amp; Consumer Advisory</h2>
        <div className={l.callout}>
          <strong>Illinois Food Code Consumer Advisory:</strong> Consuming raw or undercooked meats, poultry, seafood, shellfish, or eggs may increase your risk of foodborne illness, especially if you have certain medical conditions. Keep perishable items refrigerated at 40°F or below and cook to USDA-recommended internal temperatures.
        </div>
      </section>

      <section>
        <h2>5. Governing Law &amp; Updates</h2>
        <p>
          These terms are governed by the laws of the State of Illinois. We may update these terms periodically to reflect seasonal policies or new ordering capabilities; the updated date at the top of this page reflects the latest revision.
        </p>
      </section>
    </LegalShell>
  );
}
