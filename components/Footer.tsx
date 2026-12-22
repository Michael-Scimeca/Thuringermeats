import Link from "next/link";
import { hours, shop } from "@/lib/site";

const COLUMNS = [
  {
    heading: "Order",
    links: [
      { href: "/order", label: "Order Online" },
      { href: "/delivery", label: "Local Delivery" },
      { href: "/order/complete?big=1", label: "Big Orders & Parties" },
      { href: "/specials", label: "Weekly Specials" },
      { href: "/gift-certificates", label: "Gift Certificates" },
    ],
  },
  {
    heading: "Discover",
    links: [
      { href: "/cut-guide", label: "Cut Guide & Calculator" },
      { href: "/recipes", label: "Recipes & Guides" },
      { href: "/#gallery", label: "Shop Gallery" },
      { href: "/#about", label: "Our Story" },
      { href: shop.facebook, label: "Facebook", external: true },
    ],
  },
  {
    heading: "Visit & Info",
    links: [
      { href: "/contact", label: "Visit Us & Hours" },
      { href: "/contact#holiday-hours", label: "Holiday Hours" },
      { href: "/faq", label: "FAQ" },
      { href: "/careers", label: "Careers" },
      { href: "/privacy", label: "Privacy Policy" },
      { href: "/terms", label: "Terms of Service" },
      { href: "/order-policy", label: "Order & Allergen Policy" },
      { href: "/accessibility", label: "Accessibility" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="tm-foot">
      <div className="tm-heritage-only tm-foot-heritage" aria-hidden="true">
        <span>✦ ✦ ✦ ✦</span>
        <em>THÜRINGEN METZGEREI</em>
        <span>DAS GRÜNE HERZ DEUTSCHLANDS · EST. 1973</span>
        <span>✦ ✦ ✦ ✦</span>
      </div>
      <div className="tm-foot-brand">
        <p className="label-l">{shop.name}</p>
        <address>
          <a href={shop.map}>{shop.street}<br />{shop.city}</a><br />
          <a href={shop.tel}>{shop.phone}</a>
        </address>
        <dl className="tm-foot-hours">
          {hours.map((h) => (
            <div key={h.days}><dt>{h.days}</dt><dd>{h.time}</dd></div>
          ))}
        </dl>
      </div>

      {COLUMNS.map((col) => (
        <nav key={col.heading} className="tm-foot-col" aria-label={col.heading}>
          <p className="tm-foot-heading">{col.heading}</p>
          {col.links.map((l) =>
            l.external ? (
              <a key={l.href} href={l.href} target="_blank" rel="noreferrer">{l.label}</a>
            ) : (
              <Link key={l.href} href={l.href}>{l.label}</Link>
            ),
          )}
        </nav>
      ))}

      <div className="tm-foot-legal">
        <span>© 2026 {shop.name} · Butchers since 1973</span>
        <span>{shop.street}, {shop.city}</span>
      </div>
    </footer>
  );
}
