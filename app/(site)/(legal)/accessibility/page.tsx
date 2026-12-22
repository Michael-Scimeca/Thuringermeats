import type { Metadata } from "next";
import { shop } from "@/lib/site";
import { LegalShell } from "../LegalShell";
import l from "../legal.module.css";

export const metadata: Metadata = {
  title: "Accessibility Statement",
  description: "Thuringer Meats' commitment to digital and in-store accessibility for all customers.",
};

export default function AccessibilityPage() {
  return (
    <LegalShell
      current="/accessibility"
      title="Accessibility"
      lead="Thuringer Meats is committed to making our website and our Arlington Heights butcher shop welcoming and accessible to every neighbor."
    >
      <section>
        <h2>1. Digital Accessibility Standards</h2>
        <p>
          We design and maintain thuringermeats.com with the Web Content Accessibility Guidelines (WCAG) 2.1 Level AA as our benchmark. Key practices built into this site include:
        </p>
        <ul>
          <li>Semantic HTML landmarks, headings, and labeled form controls for screen reader navigation.</li>
          <li>Full keyboard operability across navigation menus, counter filters, order dialogs, and delivery date pickers.</li>
          <li>High-contrast typography and clear focus indicators across both dark and light themes.</li>
          <li>Respect for operating-system reduced-motion preferences (`prefers-reduced-motion`).</li>
        </ul>
      </section>

      <section>
        <h2>2. Phone &amp; In-Store Assistance</h2>
        <div className={l.callout}>
          If you ever have difficulty using any part of our website or placing an online order, please call us directly at{" "}
          <a href={shop.tel}>{shop.phone}</a> during shop hours (Mon–Fri 9am–5pm, Sat 9am–4pm). Our staff will gladly take your order by phone, answer questions about cuts or ingredients, or assist you curbside at {shop.street}, {shop.city}.
        </div>
      </section>

      <section>
        <h2>3. Feedback</h2>
        <p>
          Accessibility is an ongoing effort. If you notice an issue on any page or have a suggestion that would make our site easier to use, call <a href={shop.tel}>{shop.phone}</a> and let us know which page you were visiting so we can address it promptly.
        </p>
      </section>
    </LegalShell>
  );
}
