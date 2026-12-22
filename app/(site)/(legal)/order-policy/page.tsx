import type { Metadata } from "next";
import { shop } from "@/lib/site";
import { LegalShell } from "../LegalShell";
import l from "../legal.module.css";

export const metadata: Metadata = {
  title: "Order, Refund & Allergen Policy",
  description: "How counter weighing, cancellations, refunds on perishable meat orders, and food allergen handling work at Thuringer Meats.",
};

export default function OrderPolicyPage() {
  return (
    <LegalShell
      current="/order-policy"
      title="Order & Allergen Policy"
      lead="Straightforward butcher-counter policies on weighing, order changes, freshness guarantees, and allergen safety."
    >
      <section>
        <h2>1. Weighing &amp; Payment</h2>
        <p>
          When you submit a pickup or delivery request online, nothing is charged on the website. Our butchers cut and weigh every item fresh on our calibrated shop scales. Pickup orders are paid at the counter at {shop.street}; for local deliveries, we call to confirm your final ticket and take payment by phone before our refrigerated van departs.
        </p>
      </section>

      <section>
        <h2>2. Changes, Cancellations &amp; Unclaimed Pickups</h2>
        <ul>
          <li>Call <a href={shop.tel}>{shop.phone}</a> if your plans change. We&apos;re happy to adjust pickup times or modify your order before cutting begins.</li>
          <li>Delivery changes or cancellations must be called in before close on the business day prior to your delivery window.</li>
          <li>Custom-cut specialty orders (such as crown roasts, turduckens, or whole pigs) require advance notice to cancel once preparation has started.</li>
        </ul>
      </section>

      <section>
        <h2>3. Freshness Guarantee &amp; Refunds</h2>
        <p>
          We stand behind every cut that leaves our counter. Because fresh meat and prepared foods are perishable, we cannot accept returns of items that have been opened or left unrefrigerated. However, if anything in your order ever falls short of our quality standards or was cut incorrectly, call <a href={shop.tel}>{shop.phone}</a> or bring your receipt to the counter within 48 hours and we will make it right with a replacement or refund.
        </p>
      </section>

      <section>
        <h2>4. Food Allergies &amp; Cross-Contact</h2>
        <div className={l.callout}>
          <strong>Allergy Notice:</strong> Our butcher shop, smokehouse, deli slicers, and kitchen prepare items containing milk/cheese, eggs, wheat/gluten, soy, tree nuts, fish, and shellfish. While we take care when preparing custom requests, we cannot guarantee an allergen-free environment. If anyone in your household has a severe food allergy, please call <a href={shop.tel}>{shop.phone}</a> before ordering so a butcher can review ingredients with you directly.
        </div>
      </section>
    </LegalShell>
  );
}
