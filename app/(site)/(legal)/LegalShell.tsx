import Link from "next/link";
import { shop } from "@/lib/site";
import l from "./legal.module.css";

const LEGAL_LINKS = [
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/terms", label: "Terms of Service" },
  { href: "/order-policy", label: "Order & Allergen Policy" },
  { href: "/accessibility", label: "Accessibility" },
];

export function LegalShell({
  current,
  title,
  lead,
  updated = "December 2026",
  children,
}: {
  current: string;
  title: string;
  lead: string;
  updated?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={l.page}>
      <header className={l.head}>
        <p className={l.kicker}>Thuringer Meats · Policies</p>
        <h1 className="display-xl">{title}</h1>
        <p className={l.lead}>{lead}</p>
        <p className={l.updated}>Last updated: {updated}</p>
      </header>

      <div className={l.layout}>
        <aside className={l.side} aria-label="Legal pages">
          <nav className={l.sideNav}>
            {LEGAL_LINKS.map((item) => (
              <Link key={item.href} href={item.href} aria-current={current === item.href ? "page" : undefined}>
                {item.label}
              </Link>
            ))}
          </nav>
          <div className={l.contactBox}>
            <strong>Questions?</strong>
            {shop.name}<br />
            {shop.street}<br />
            {shop.city}<br />
            <a href={shop.tel}>{shop.phone}</a>
          </div>
        </aside>

        <article className={l.body}>{children}</article>
      </div>
    </div>
  );
}
