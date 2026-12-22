import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // The embedded local database loads its own files at run time, so it isn't bundled.
  serverExternalPackages: ["@electric-sql/pglite"],
  // Addresses from the previous site, so old links and search results keep working.
  redirects: () => [
    { source: "/products", destination: "/order", permanent: true },
    { source: "/products-1", destination: "/#gallery", permanent: true },
    { source: "/gallery", destination: "/#gallery", permanent: true },
    { source: "/about", destination: "/#about", permanent: true },
    { source: "/faq-s", destination: "/faq", permanent: true },
    { source: "/holidayhours", destination: "/contact#holiday-hours", permanent: true },
    { source: "/holiday-hours", destination: "/contact#holiday-hours", permanent: true },
    { source: "/blog", destination: "/recipes", permanent: true },
    { source: "/blog/:slug", destination: "/recipes/:slug", permanent: true },
    { source: "/post/:slug", destination: "/recipes/:slug", permanent: true },
    { source: "/services", destination: "/order", permanent: true },
    { source: "/menus", destination: "/order", permanent: true },
    { source: "/store-policies", destination: "/faq", permanent: true },
  ],
};

export default nextConfig;
