/** Data shown on /design-system. The live values are the CSS variables in app/globals.css; keep the two in step. */

export const palette = [
  { name: "Midnight", hex: "#1E2033", use: "Main field: header, hero, dark pages" },
  { name: "Midnight deep", hex: "#14162A", use: "Footer, nav bands, text on gold" },
  { name: "Antique gold", hex: "#C9962E", use: "Linework, badge, button fills" },
  { name: "Gold light", hex: "#E2B85A", use: "Gold text and links on midnight" },
  { name: "Cream", hex: "#F3EBDD", use: "Light pages, ribbon, text on midnight" },
  { name: "Oxblood", hex: "#9E2B25", use: "Small accent: card titles, tags" },
  { name: "Gold text", hex: "#7E5A12", use: "Gold that stays readable on cream" },
] as const;

export const roles = [
  { name: "surface", light: "#F3EBDD", dark: "#1E2033", use: "Page background" },
  { name: "surface-deep", light: "#E8DCC6", dark: "#14162A", use: "Bands under the page" },
  { name: "surface-raised", light: "#FBF6EC", dark: "#272A42", use: "Cards and panels" },
  { name: "ink", light: "#1E2033", dark: "#F3EBDD", use: "Headlines and body" },
  { name: "ink-muted", light: "#4A4A5C", dark: "#C9C1B3", use: "Captions, secondary text" },
  { name: "gold-text", light: "#7E5A12", dark: "#E2B85A", use: "Gold text and links" },
  { name: "oxblood", light: "#9E2B25", dark: "#E07A6F", use: "Accent, lifted at night to stay readable" },
  { name: "line", light: "#CDBFA6", dark: "#3A3D58", use: "Hairline dividers" },
] as const;

export const typeScale = [
  { name: "display-xl", spec: "Playfair Display 800, 56/59", sample: "Your local butcher shop" },
  { name: "display-l", spec: "Playfair Display 800, 40/44", sample: "Cut fresh every morning" },
  { name: "heading", spec: "Playfair Display 600, 28/32", sample: "Family owned since 1973" },
  { name: "label-l", spec: "Thuringer Slab 400, 20/24, spacing 5%", sample: "Butcher & Deli" },
  { name: "label-s", spec: "Thuringer Slab 400, 15/20, spacing 5%", sample: "Est. 1973" },
  { name: "body-l", spec: "Raleway 400, 18/29", sample: "A must-visit butcher in Arlington Heights, known for professional service." },
  { name: "body", spec: "Raleway 400, 16/26", sample: "Call us or stop by. We will cut it the way you like it." },
  { name: "small", spec: "Raleway 600, 14/21", sample: "Mon to Fri 9am to 5pm" },
] as const;

/** Every character drawn in Thuringer Slab. Lowercase maps to capitals; anything else falls back. */
export const glyphs = "ABCDEFGHIJKLMNOPQRSTUVWXYZ1234567890?!.&,-".split("");
