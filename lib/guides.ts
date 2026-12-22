/**
 * The blog is a buying guide: every post belongs to one of these hubs and ends at something
 * you can add to your order. Recipes (lib/recipes.ts) and guides (below) share the hubs.
 */
import { recipes } from "./recipes";

export type HubId = "sausage" | "steaks" | "party" | "holiday" | "counter";
type Photo = { src: string; alt: string; width: number; height: number };

export const hubs: { id: HubId; title: string; blurb: string; photo: Photo; shop: string }[] = [
  { id: "sausage", title: "Sausage guide", blurb: "Thuringer, brats, Polish and the rest of the sausages we make here, and how to cook each one.", photo: { src: "/photos/sausages.jpg", alt: "", width: 2000, height: 1500 }, shop: "/order#sausages" },
  { id: "steaks", title: "Steaks & roasts", blurb: "Which cut to pick, how thick to have it cut, and the temperature to pull it at.", photo: { src: "/photos/steaks.jpg", alt: "", width: 1838, height: 1233 }, shop: "/order#steaks" },
  { id: "party", title: "Party & grilling planner", blurb: "How much to order per person for a cookout, a game or a graduation.", photo: { src: "/photos/wings.jpg", alt: "", width: 2000, height: 1333 }, shop: "/order#burgers" },
  { id: "holiday", title: "Holiday guides", blurb: "Roasts and hams for each holiday, with the date to order by.", photo: { src: "/photos/roasts.jpg", alt: "", width: 2000, height: 1333 }, shop: "/order#roasts" },
  { id: "counter", title: "From the counter", blurb: "The shop since 1973, and what we make and smoke in house.", photo: { src: "/photos/butcher.jpg", alt: "", width: 2000, height: 1333 }, shop: "/order" },
];

export type Post = { slug: string; title: string; summary: string; hub: HubId; photo: Photo };

/** Guides written as their own pages under app/(site)/blog/<slug>. Newest first. */
export const guides: Post[] = [
  {
    slug: "what-is-thuringer-sausage",
    title: "What is Thuringer sausage?",
    summary: "The smoked German-style sausage our shop shares a name with: what it is, how it tastes and how to serve it.",
    hub: "sausage",
    photo: { src: "/photos/smoked.jpg", alt: "Sausages from our smokehouse", width: 2000, height: 1500 },
  },
];

/** Every post, guides first, for the blog page. */
export const posts: Post[] = [
  ...guides,
  ...recipes.map((r) => ({ slug: r.slug, title: r.title, summary: r.summary, hub: r.hub, photo: r.photo })),
];

/**
 * What's coming up at the counter. The blog shows the first one whose `until` date hasn't passed
 * (shop time), with its products. Add the next holiday here when its order-by date is set.
 */
export const moments: { until: string; text: string; cta: string; href: string; picks: { id: string; note?: string }[] }[] = [
  {
    until: "2026-12-24",
    text: "Christmas roasts: last pickup before Christmas is Thursday, Dec 24, until 3pm.",
    cta: "Order a roast",
    href: "/order#roasts",
    picks: [
      { id: "roasts-prime-rib-roast", note: "The classic. Tell us how many guests and we'll size it." },
      { id: "roasts-filet-beef-tenderloin", note: "Trimmed and tied on request." },
      { id: "roasts-crown-pork-roast" },
      { id: "roasts-honey-glazed-ham" },
    ],
  },
  {
    until: "2026-12-31",
    text: "New Year's Eve steaks: we're open Thursday, Dec 31, until 4pm.",
    cta: "Order steaks",
    href: "/order#steaks",
    picks: [
      { id: "steaks-filet-mignon-beef-tenderloin" },
      { id: "steaks-bone-in-ribeye-cowboy-cut" },
      { id: "steaks-new-york-strip-ambassador-steak" },
      { id: "smoked-smoked-thuringer", note: "Sliced for the snack tray." },
    ],
  },
  {
    until: "2027-02-14",
    text: "Game-day party? Brats, ribs and wings by the pound, for pickup or local delivery.",
    cta: "Plan the party",
    href: "/order#sausages",
    picks: [
      { id: "sausages-sheboygan-style-brats" },
      { id: "pork-st-louis-style-ribs" },
      { id: "poultry-chicken-wings", note: "See our oven-baked wings recipe." },
      { id: "smoked-smoked-thuringer", note: "Sliced for the snack tray." },
    ],
  },
];
