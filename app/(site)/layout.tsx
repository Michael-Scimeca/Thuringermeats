import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { shop } from "@/lib/site";

const business = {
  "@context": "https://schema.org",
  "@type": "ButcherShop",
  name: shop.name,
  telephone: "+1-847-253-4111",
  foundingDate: "1973",
  address: { "@type": "PostalAddress", streetAddress: shop.street, addressLocality: "Arlington Heights", addressRegion: "IL", postalCode: "60005", addressCountry: "US" },
  openingHours: ["Mo-Fr 09:00-17:00", "Sa 09:00-16:00"],
  sameAs: [shop.facebook],
};

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(business) }} />
      <Header />
      <main>{children}</main>
      <Footer />
    </>
  );
}
