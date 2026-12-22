import type { Metadata } from "next";
import { Playfair_Display, Raleway } from "next/font/google";
import localFont from "next/font/local";
import { BackgroundSync } from "@/components/BackgroundSync";
import { DevPagesPanel } from "@/components/DevPagesPanel";
import { JsonLd } from "@/components/JsonLd";
import { KnifeTransition } from "@/components/KnifeTransition";
import { backgroundSettings, backgroundStyle, backgroundVars } from "@/lib/backgrounds";
import { categoryIconSettings, categoryIconVars } from "@/lib/category-icons";
import { isGodModeAllowedForHost } from "@/lib/god-mode";
import { seoSettings } from "@/lib/seo-settings";
import { logo } from "@/lib/site";
import { transitionSettings } from "@/lib/transition";
import "./globals.css";

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  weight: ["600", "800"],
});

const raleway = Raleway({
  variable: "--font-raleway",
  subsets: ["latin"],
  weight: ["400", "600"],
});

// Capitals, numerals and ? ! . & , - only. Lowercase renders as capitals.
const thuringerSlab = localFont({
  variable: "--font-thuringer",
  src: "./fonts/ThuringerSlab-Regular.woff2",
  weight: "400",
  fallback: ["Rockwell", "Georgia", "serif"],
});

export const metadata: Metadata = {
  title: { default: seoSettings.seoTitle, template: `%s | ${seoSettings.shopName}` },
  description: seoSettings.seoDescription,
  keywords: seoSettings.seoKeywords,
  icons: logo.icon,
  openGraph: {
    title: seoSettings.ogTitle,
    description: seoSettings.ogDescription,
    siteName: seoSettings.shopName,
    type: "website",
    locale: "en_US",
  },
};

function pageOverrideScript() {
  const entries = Object.entries(backgroundSettings.pages);
  if (entries.length === 0) return null;
  const map = Object.fromEntries(
    entries.map(([p, palette]) => [p, { theme: palette.theme, vars: backgroundVars(palette, backgroundSettings.navShadow) }]),
  );
  const json = JSON.stringify(map).replace(/</g, "\\u003c");
  return `(()=>{var p=location.pathname.replace(/\\/$/,"")||"/";var m=${json}[p];if(!m)return;var r=document.documentElement;r.dataset.theme=m.theme;for(var k in m.vars)r.style.setProperty(k,m.vars[k]);})();`;
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  const overrideScript = pageOverrideScript();
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      data-theme={backgroundSettings.default.theme}
      data-heritage="thuringia"
      style={{
        ...backgroundStyle(backgroundSettings.default, backgroundSettings.navShadow),
        ...(categoryIconVars(categoryIconSettings) as React.CSSProperties),
      }}
      className={`${playfair.variable} ${raleway.variable} ${thuringerSlab.variable}`}
      suppressHydrationWarning
    >
      <body>
        <JsonLd />
        {overrideScript && <script dangerouslySetInnerHTML={{ __html: overrideScript }} />}
        {children}
        <BackgroundSync saved={backgroundSettings} />
        {isGodModeAllowedForHost() && <DevPagesPanel />}
        <KnifeTransition saved={transitionSettings} showStudio={isGodModeAllowedForHost()} />
      </body>
    </html>
  );
}
