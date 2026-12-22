export const GOD_MODE_COOKIE = "tm_god_mode";

export type GodModePersona = "admin" | "customer";

export type GodModeAccount = {
  id: string;
  name: string;
  email: string;
  phone: string;
  username: string;
  address: string;
  avatar: string;
  emailVerified: boolean;
  role: GodModePersona;
};

export const GOD_MODE_ACCOUNTS: Record<GodModePersona, GodModeAccount> = {
  admin: {
    id: "god-admin",
    name: "Thuringer God Mode",
    email: "admin@thuringermeats.com",
    phone: "(847) 253-4111",
    username: "admin",
    address: "624 Arthur Ave, Arlington Heights, IL",
    avatar: "/avatars/admin-master-butcher.jpg",
    emailVerified: true,
    role: "admin",
  },
  customer: {
    id: "god-customer",
    name: "Sarah Miller",
    email: "sarah@example.com",
    phone: "(847) 555-0142",
    username: "sarah",
    address: "714 N Belmont Ave, Arlington Heights, IL",
    avatar: "/avatars/customer-bull.jpg",
    emailVerified: true,
    role: "customer",
  },
};

/**
 * Allowed in local development and staging previews (localhost, *.netlify.app, *.vercel.app).
 * Always disabled on the live production domain (thuringermeats.com).
 */
export function isGodModeAllowedForHost(host?: string | null): boolean {
  if (process.env.NODE_ENV !== "production") return true;
  if (process.env.ALLOW_STAGING_GOD_MODE === "false") return false;
  const h = (host || "").toLowerCase().split(":")[0].trim();
  if (h) {
    if (h.includes("thuringermeats.com")) return false;
    return h === "localhost" || h === "127.0.0.1" || h.endsWith(".netlify.app") || h.endsWith(".vercel.app");
  }
  const envUrl = (process.env.URL || process.env.DEPLOY_PRIME_URL || process.env.NEXT_PUBLIC_SITE_URL || "").toLowerCase();
  if (envUrl.includes("thuringermeats.com")) return false;
  return envUrl.includes("localhost") || envUrl.includes(".netlify.app") || envUrl.includes(".vercel.app");
}

export function parseGodModePersona(cookieVal?: string | null): GodModePersona | null {
  if (cookieVal === "admin" || cookieVal === "true") return "admin";
  if (cookieVal === "customer") return "customer";
  return null;
}

export type DevPageItem = {
  href: string;
  label: string;
  badge?: string;
};

export type DevPageGroup = {
  id: string;
  shortLabel: string;
  group: string;
  pages: DevPageItem[];
};

export const DEV_PAGE_GROUPS: DevPageGroup[] = [
  {
    id: "order-process",
    shortLabel: "Order Process",
    group: "Order Process (End-to-End)",
    pages: [
      { href: "/order", label: "1. Order Counter (Menu)", badge: "Step 1" },
      { href: "/order/complete", label: "2. Complete Order (Checkout)", badge: "Step 2" },
      { href: "/order/complete?big=1", label: "2b. Big Order / Party Request", badge: "Big" },
      { href: "/delivery", label: "2c. Local Delivery Scheduler", badge: "Delivery" },
      { href: "/checkout-details#deposit", label: "2d. Deposit, Tax & Stripe Guide", badge: "Info" },
      { href: "/order/success?orderNumber=TM-1043", label: "3. Order Success (Received)", badge: "Step 3" },
      { href: "/order/success?orderNumber=TM-1043&stage=cutting", label: "3b. Order Success (Cutting)", badge: "Live" },
      { href: "/order/success?orderNumber=TM-1043&stage=ready", label: "3c. Order Success (Ready)", badge: "Ready" },
      { href: "/order/success?orderNumber=TM-1043&stage=completed", label: "3d. Order Success (Completed)", badge: "Done" },
      { href: "/account", label: "4. Customer Orders & Reorder", badge: "Customer" },
      { href: "/admin?tab=counter", label: "5. Pickup & Pay Counter", badge: "Counter" },
      { href: "/admin?tab=walkin", label: "6. Walk-In / Phone POS", badge: "POS" },
      { href: "/admin?tab=orders", label: "7. Live Orders & Queue", badge: "Queue" },
      { href: "/admin?tab=deliveries", label: "8. Delivery Van Schedule", badge: "Van" },
    ],
  },
  {
    id: "admin",
    shortLabel: "Admin",
    group: "Admin & Staff",
    pages: [
      { href: "/admin?tab=counter", label: "Pickup & Pay Counter", badge: "Admin" },
      { href: "/admin?tab=walkin", label: "Walk-In / Phone POS", badge: "Admin" },
      { href: "/admin?tab=orders", label: "Live Orders & Queue", badge: "Admin" },
      { href: "/admin?tab=deliveries", label: "Delivery Van Schedule", badge: "Admin" },
      { href: "/admin/inventory", label: "Inventory Manager (Full)", badge: "Admin" },
      { href: "/admin?tab=inventory", label: "Inventory (Embedded)", badge: "Admin" },
      { href: "/admin?tab=closeout", label: "Close-Out & Tax", badge: "Admin" },
      { href: "/admin?tab=customers", label: "Customers Directory", badge: "Admin" },
      { href: "/admin?tab=restock", label: "Restock Requests", badge: "Admin" },
      { href: "/admin?tab=seo", label: "Google SEO & SERP", badge: "Admin" },
      { href: "/admin?tab=staff", label: "Staff, PINs & Audit", badge: "Admin" },
      { href: "/admin?tab=safety", label: "Safety & Alerts", badge: "Admin" },
      { href: "/admin?tab=subscribers", label: "Subscribers & Campaigns", badge: "Admin" },
      { href: "/admin?tab=emails", label: "Transactional Emails", badge: "Admin" },
      { href: "/admin?tab=sms", label: "Order SMS Templates", badge: "Admin" },
      { href: "/admin?tab=print", label: "Print & Sizes", badge: "Admin" },
      { href: "/checkout-details#deposit", label: "Deposit & Tax Architecture", badge: "Spec" },
      { href: "/admin?tab=identity", label: "Product Identity (Tab)", badge: "Admin" },
      { href: "/admin/login", label: "Admin Login / PIN Setup", badge: "Auth" },
    ],
  },
  {
    id: "storefront",
    shortLabel: "Storefront",
    group: "Storefront & Content",
    pages: [
      { href: "/", label: "Home" },
      { href: "/specials", label: "Weekly Specials" },
      { href: "/gift-certificates", label: "Gift Certificates" },
      { href: "/cut-guide", label: "Cut Guide & Calculator" },
      { href: "/recipes", label: "Recipes & Guides" },
      { href: "/recipes/steak-diane-sauce", label: "Recipe · Steak Diane Sauce" },
      { href: "/recipes/what-is-thuringer-sausage", label: "Recipe · What Is Thuringer Sausage" },
      { href: "/recipes/oven-baked-wings-for-the-super-bowl", label: "Recipe · Super Bowl Wings" },
      { href: "/faq", label: "FAQ" },
      { href: "/careers", label: "Careers" },
      { href: "/contact", label: "Contact & Holidays" },
    ],
  },
  {
    id: "auth",
    shortLabel: "Customer",
    group: "Customer & Auth",
    pages: [
      { href: "/account", label: "Customer Profile & Orders", badge: "Customer" },
      { href: "/register", label: "Register Account" },
      { href: "/verify-email", label: "Verify Email" },
      { href: "/reset-password", label: "Reset Password" },
    ],
  },
  {
    id: "dev",
    shortLabel: "Brand/Dev",
    group: "Brand & Dev Tools",
    pages: [
      { href: "/product-identity", label: "Product Identity (Full)", badge: "Brand" },
      { href: "/engravings", label: "Wood Engraving Library", badge: "Art" },
      { href: "/dev/outbox", label: "Dev Email Outbox", badge: "Dev" },
      { href: "/design-system", label: "Design System", badge: "Dev" },
      { href: "/logos", label: "Logo Explorations", badge: "Brand" },
      { href: "/shortlist", label: "Logo Shortlist", badge: "Brand" },
    ],
  },
  {
    id: "legal",
    shortLabel: "Legal",
    group: "Legal & Error Pages",
    pages: [
      { href: "/privacy", label: "Privacy Policy" },
      { href: "/terms", label: "Terms of Service" },
      { href: "/order-policy", label: "Order & Allergen Policy" },
      { href: "/accessibility", label: "Accessibility" },
      { href: "/404-preview", label: "404 Not Found Preview", badge: "404" },
    ],
  },
];

