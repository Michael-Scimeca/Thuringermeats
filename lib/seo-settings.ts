import savedSeo from "./seo-settings.json";
import { holidays, shop } from "./site";

export interface SeoSettings {
  seoTitle: string;
  seoDescription: string;
  ogTitle: string;
  ogDescription: string;
  seoKeywords: string[];
  shopName: string;
  phone: string;
  email: string;
  siteUrl: string;
  street: string;
  city: string;
  priceRange: string;
  gbpPostBody: string;
  gbpPostCtaLabel: string;
  gbpPostCtaHref: string;
}

export const DEFAULT_SEO: SeoSettings = {
  seoTitle: "Thuringer Meats | Butcher Shop in Arlington Heights, IL",
  seoDescription:
    "Family-owned, full-service butcher shop in Arlington Heights since 1973. Hand-cut USDA Prime steaks, homemade Thuringer sausages, house-smoked meats, and Mon–Thu local delivery.",
  ogTitle: "Thuringer Meats | Arlington Heights Craft Butcher Since 1973",
  ogDescription:
    "Hand-cut USDA Prime steaks, homemade sausages, smoked meats & local refrigerated van delivery around Arlington Heights, IL.",
  seoKeywords: [
    "Thuringer Meats",
    "butcher shop Arlington Heights IL",
    "USDA Prime steaks Arlington Heights",
    "homemade Thuringer sausage",
    "German butcher shop Northwest Suburbs",
    "local meat delivery Arlington Heights",
    "standing rib roast Christmas pre-order",
    "hand-cut steaks Mount Prospect Palatine",
  ],
  shopName: shop.name,
  phone: shop.phone,
  email: "orders@thuringermeats.com",
  siteUrl: "https://thuringermeats.com",
  street: shop.street,
  city: shop.city,
  priceRange: "$$",
  gbpPostBody:
    "House-Smoked Thuringer Sausage, Hand-Cut USDA Prime Steaks & Holiday Standing Rib Roast Pre-Orders — Order online for Arlington Heights pickup or Mon–Thu refrigerated van delivery.",
  gbpPostCtaLabel: "View Weekly Specials →",
  gbpPostCtaHref: "/specials",
};

export const seoSettings: SeoSettings = {
  ...DEFAULT_SEO,
  ...(savedSeo as Partial<SeoSettings>),
  seoKeywords: Array.isArray((savedSeo as Partial<SeoSettings>).seoKeywords)
    ? ((savedSeo as Partial<SeoSettings>).seoKeywords as string[])
    : DEFAULT_SEO.seoKeywords,
};

export const SHOP_GEO = {
  lat: 42.0724,
  lng: -87.9896,
} as const;

export const DELIVERY_TOWNS = [
  "Arlington Heights",
  "Mount Prospect",
  "Rolling Meadows",
  "Palatine",
  "Prospect Heights",
  "Buffalo Grove",
  "Wheeling",
  "Elk Grove Village",
] as const;

export interface SchemaEntitySummary {
  id: string;
  title: string;
  schemaType: string;
  description: string;
}

export const SCHEMA_ENTITIES: SchemaEntitySummary[] = [
  {
    id: "https://thuringermeats.com/#organization",
    title: "Brand Organization",
    schemaType: "Organization",
    description:
      "Parent brand entity linking Thuringer Meats' 1973 Arlington Heights founding, Facebook profile, Northwest Suburbs service area, and primary storefront.",
  },
  {
    id: "https://thuringermeats.com/#business",
    title: "Arlington Heights Butcher Shop (Pin A)",
    schemaType: "ButcherShop + LocalBusiness",
    description:
      "Full-service butcher counter at 624 Arthur Ave (42.0724, -87.9896) with Mon–Fri 9–5 / Sat 9–4 hours, holiday specialOpeningHoursSpecification, and OrderAction.",
  },
  {
    id: "https://thuringermeats.com/#delivery",
    title: "Refrigerated Van Local Delivery",
    schemaType: "DeliveryService + Service",
    description:
      "Mon–Thu local butcher van delivery across 8 Northwest Suburbs (Arlington Heights, Mount Prospect, Palatine, Rolling Meadows, Buffalo Grove, Prospect Heights, Wheeling, Elk Grove Village).",
  },
  {
    id: "https://thuringermeats.com/#big-orders",
    title: "Holiday Roasts & Big Event Orders",
    schemaType: "FoodService + Service",
    description:
      "Custom standing rib roasts, boneless turduckens, party wing trays, and bulk cookout packs cut to order with 24+ hour lead time.",
  },
  {
    id: "https://thuringermeats.com/#website",
    title: "Official WebSite Graph",
    schemaType: "WebSite",
    description:
      "Connects canonical https://thuringermeats.com sitelinks (/order, /delivery, /specials, /cut-guide) and publisher attribution back to #organization.",
  },
];

function parseHolidayTime(time: string): { opens?: string; closes?: string } {
  const m = time.match(/(\d+)(?::(\d+))?(am|pm)\s+to\s+(\d+)(?::(\d+))?(am|pm)/i);
  if (!m) return {};
  const to24 = (h: string, min: string | undefined, mer: string) => {
    let hr = Number(h);
    if (mer.toLowerCase() === "pm" && hr < 12) hr += 12;
    if (mer.toLowerCase() === "am" && hr === 12) hr = 0;
    return `${String(hr).padStart(2, "0")}:${min ?? "00"}`;
  };
  return {
    opens: to24(m[1], m[2], m[3]),
    closes: to24(m[4], m[5], m[6]),
  };
}

export function buildSchemaGraph(settings: SeoSettings) {
  const baseUrl = (settings.siteUrl || DEFAULT_SEO.siteUrl).replace(/\/$/, "");
  const specialHours = holidays.flatMap((group) =>
    group.days.map((d) => {
      const parsed = parseHolidayTime(d.time);
      return {
        "@type": "OpeningHoursSpecification",
        validFrom: d.date,
        validThrough: d.date,
        ...(parsed.opens && parsed.closes
          ? { opens: parsed.opens, closes: parsed.closes }
          : { opens: "00:00", closes: "00:00" }),
      };
    }),
  );

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${baseUrl}/#organization`,
        name: settings.shopName,
        url: baseUrl,
        foundingDate: "1973",
        telephone: settings.phone,
        email: settings.email,
        logo: `${baseUrl}/logos/casopen-mark-gold.png`,
        sameAs: [shop.facebook, shop.map],
        areaServed: DELIVERY_TOWNS.map((t) => ({ "@type": "City", name: `${t}, IL` })),
        subOrganization: { "@id": `${baseUrl}/#business` },
      },
      {
        "@type": ["ButcherShop", "LocalBusiness"],
        "@id": `${baseUrl}/#business`,
        name: settings.shopName,
        description: settings.seoDescription,
        url: baseUrl,
        telephone: settings.phone,
        email: settings.email,
        priceRange: settings.priceRange || "$$",
        image: [
          `${baseUrl}/photos/storefront.jpg`,
          `${baseUrl}/photos/butcher.jpg`,
          `${baseUrl}/photos/steaks/bone-in-ribeye.jpg`,
        ],
        address: {
          "@type": "PostalAddress",
          streetAddress: settings.street,
          addressLocality: "Arlington Heights",
          addressRegion: "IL",
          postalCode: "60005",
          addressCountry: "US",
        },
        geo: {
          "@type": "GeoCoordinates",
          latitude: SHOP_GEO.lat,
          longitude: SHOP_GEO.lng,
        },
        hasMap: shop.map,
        openingHoursSpecification: [
          {
            "@type": "OpeningHoursSpecification",
            dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
            opens: "09:00",
            closes: "17:00",
          },
          {
            "@type": "OpeningHoursSpecification",
            dayOfWeek: ["Saturday"],
            opens: "09:00",
            closes: "16:00",
          },
        ],
        specialOpeningHoursSpecification: specialHours,
        parentOrganization: { "@id": `${baseUrl}/#organization` },
        potentialAction: {
          "@type": "OrderAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: `${baseUrl}/order`,
            actionPlatform: [
              "http://schema.org/DesktopWebPlatform",
              "http://schema.org/MobileWebPlatform",
            ],
          },
          deliveryMethod: [
            "http://purl.org/goodrelations/v1#DeliveryModePickUp",
            "http://purl.org/goodrelations/v1#DeliveryModeOwnFleet",
          ],
        },
      },
      {
        "@type": "Service",
        "@id": `${baseUrl}/#delivery`,
        name: "Local Refrigerated Butcher Van Delivery",
        serviceType: "Local Meat Delivery",
        provider: { "@id": `${baseUrl}/#business` },
        areaServed: DELIVERY_TOWNS.map((t) => `${t}, IL`),
        description:
          "Monday–Thursday refrigerated van delivery around Arlington Heights ($50 minimum order, delivery fees from $5–$12 by town, scheduled at least 1 day in advance).",
        url: `${baseUrl}/delivery`,
      },
      {
        "@type": "FoodService",
        "@id": `${baseUrl}/#big-orders`,
        name: "Holiday Roasts & Big Event Butcher Orders",
        provider: { "@id": `${baseUrl}/#business` },
        areaServed: "Northwest Suburbs of Chicago, IL",
        url: `${baseUrl}/order/complete?big=1`,
      },
      {
        "@type": "WebSite",
        "@id": `${baseUrl}/#website`,
        name: settings.shopName,
        url: baseUrl,
        description: settings.seoDescription,
        keywords: settings.seoKeywords.join(", "),
        publisher: { "@id": `${baseUrl}/#organization` },
      },
    ],
  };
}
