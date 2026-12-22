import type { Metadata } from "next";
import { shop } from "@/lib/site";
import { LegalShell } from "../LegalShell";
import l from "../legal.module.css";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How Thuringer Meats collects, uses, and protects your personal information for pickup orders, local delivery, and customer accounts.",
};

export default function PrivacyPage() {
  return (
    <LegalShell
      current="/privacy"
      title="Privacy Policy"
      lead="We respect your privacy. Here is what information Thuringer Meats collects when you browse our site, create an account, or place a pickup or local delivery order — and how we keep it safe."
    >
      <section>
        <h2>1. Information We Collect</h2>
        <p>We collect only the information needed to prepare your meat counter orders, coordinate pickup or delivery, and run your customer account:</p>
        <ul>
          <li><strong>Contact details:</strong> Name, phone number, and email address when you sign up or submit an order.</li>
          <li><strong>Order details:</strong> Selected cuts, quantities, custom butcher notes, pickup or delivery date and window, and street address for local deliveries.</li>
          <li><strong>Account credentials:</strong> Passwords are stored exclusively as salted one-way cryptographic hashes; we never store plaintext passwords.</li>
          <li><strong>Communication preferences:</strong> Whether you prefer phone calls or email for order updates, and whether you opted into weekly specials or holiday hour reminders.</li>
        </ul>
      </section>

      <section>
        <h2>2. How We Use Your Information</h2>
        <ul>
          <li>To cut, weigh, pack, and confirm your counter pickup, local delivery, or party/event orders.</li>
          <li>To call or email you regarding order readiness, weight confirmations, substitutions, or scheduling changes.</li>
          <li>To remember your saved contact info, delivery town, and cutting preferences for faster repeat orders.</li>
          <li>To send seasonal specials or holiday ordering reminders only if you explicitly opted in.</li>
        </ul>
      </section>

      <section>
        <h2>3. Payment &amp; Card Security</h2>
        <p>
          Thuringer Meats does not store credit card numbers on our website servers. Counter pickup orders are weighed and paid at pickup, and local delivery payments are confirmed by phone or processed through our PCI-compliant payment provider.
        </p>
      </section>

      <section>
        <h2>4. Cookies &amp; Local Storage</h2>
        <p>
          We use essential session cookies to keep you signed in and browser storage to preserve your active order basket and display preferences. We do not sell your personal data or share your customer list with third-party data brokers.
        </p>
      </section>

      <section>
        <h2>5. Your Choices &amp; Deletion Requests</h2>
        <div className={l.callout}>
          You can update your contact preferences anytime in your account, opt out of promotional emails at any time, or ask us to delete your customer account and order contact data by calling{" "}
          <a href={shop.tel}>{shop.phone}</a> or visiting us at {shop.street}, {shop.city}.
        </div>
      </section>
    </LegalShell>
  );
}
