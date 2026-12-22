import { categories } from "./products";

/** How each part of the counter is ordered. Change a unit here and the order page follows. */
export const orderUnits: Record<string, { unit: "lb" | "each"; hint: string }> = {
  steaks: { unit: "lb", hint: "By the pound. Say how many steaks and how thick in the note." },
  sausages: { unit: "lb", hint: "By the pound." },
  pork: { unit: "lb", hint: "By the pound." },
  poultry: { unit: "lb", hint: "By the pound." },
  seafood: { unit: "lb", hint: "By the pound." },
  salads: { unit: "lb", hint: "By the pound." },
  deli: { unit: "lb", hint: "By the pound, sliced to order." },
  smoked: { unit: "lb", hint: "By the pound." },
  roasts: { unit: "lb", hint: "By the pound. Add trimming or tying in the note." },
  dinners: { unit: "each", hint: "Each." },
  sides: { unit: "lb", hint: "By the pound." },
  appetizers: { unit: "each", hint: "Each." },
  burgers: { unit: "each", hint: "By the patty." },
};

/**
 * Every price below is a stand-in until the shop's real counter price sheet is loaded.
 *
 * While PRICES_ARE_PROVISIONAL is true the order page says so in plain words, because a customer
 * who is quoted a made-up price and charged a different one at the counter has been misled, and
 * an unexpected total is the single biggest reason carts get abandoned. Load the real sheet,
 * then set the flag to false and the wording disappears on its own.
 */
export const PRICES_ARE_PROVISIONAL = true;

/** One sentence, used anywhere a total or unit price is shown while the sheet is provisional. */
export const PROVISIONAL_PRICE_NOTE =
  "Prices shown are a guide to help you plan. Every cut is weighed and priced at the counter, and that price is what you pay.";

/**
 * Realistic Arlington Heights butcher stand-in prices until the final counter price sheet is loaded.
 * Replace individual values or connect a live price sheet anytime.
 */
function placeholderPrice(category: string, name: string): number {
  const n = name.toLowerCase();

  if (category === "steaks") {
    if (n.includes("filet") || n.includes("tenderloin")) return 34.99;
    if (n.includes("porterhouse")) return 33.99;
    if (n.includes("bone-in ribeye") || n.includes("cowboy")) return 32.99;
    if (n.includes("ribeye")) return 29.99;
    if (n.includes("t-bone")) return 29.99;
    if (n.includes("strip")) return 28.99;
    if (n.includes("hanger") || n.includes("skirt") || n.includes("flank")) return 22.99;
    if (n.includes("sirloin") || n.includes("tri-tip")) return 19.99;
    if (n.includes("cube") || n.includes("round") || n.includes("tips")) return 15.99;
    return 24.99;
  }
  if (category === "sausages") {
    if (n.includes("thuringer")) return 10.99;
    if (n.includes("knackwurst") || n.includes("black forest")) return 9.99;
    if (n.includes("andouille") || n.includes("italian") || n.includes("polish")) return 9.49;
    if (n.includes("chicken")) return 9.99;
    return 8.99;
  }
  if (category === "pork") {
    if (n.includes("tenderloin") || n.includes("crown")) return 9.99;
    if (n.includes("baby back") || n.includes("ribs")) return 8.99;
    if (n.includes("chop") || n.includes("belly")) return 8.49;
    return 7.49;
  }
  if (category === "poultry") {
    if (n.includes("duck") || n.includes("turkey") || n.includes("cornish")) return 9.99;
    if (n.includes("breast") || n.includes("stuffed") || n.includes("kabob")) return 8.99;
    if (n.includes("wing")) return 6.49;
    return 6.99;
  }
  if (category === "seafood") {
    if (n.includes("lobster") || n.includes("king crab") || n.includes("scallop")) return 29.99;
    if (n.includes("halibut") || n.includes("sea bass") || n.includes("tuna")) return 24.99;
    if (n.includes("salmon") || n.includes("shrimp")) return 18.99;
    return 15.99;
  }
  if (category === "salads") {
    if (n.includes("german potato")) return 7.99;
    if (n.includes("chicken") || n.includes("tuna") || n.includes("seafood")) return 10.99;
    return 7.49;
  }
  if (category === "deli") {
    if (n.includes("prosciutto") || n.includes("pastrami") || n.includes("roast beef")) return 14.99;
    if (n.includes("braunschweiger") || n.includes("bologna")) return 10.99;
    if (n.includes("cheese") || n.includes("swiss") || n.includes("cheddar")) return 11.49;
    return 12.49;
  }
  if (category === "smoked") {
    if (n.includes("landjaeger") || n.includes("jerky") || n.includes("beef stick")) return 14.99;
    if (n.includes("kassler") || n.includes("bacon")) return 12.99;
    if (n.includes("thuringer")) return 10.99;
    return 11.99;
  }
  if (category === "roasts") {
    if (n.includes("prime rib") || n.includes("tenderloin")) return 24.99;
    if (n.includes("turducken")) return 18.99;
    if (n.includes("brisket") || n.includes("lamb")) return 14.99;
    return 11.99;
  }
  if (category === "dinners") {
    if (n.includes("beef") || n.includes("steak") || n.includes("rouladen")) return 14.99;
    return 12.99;
  }
  if (category === "sides") {
    if (n.includes("sauerkraut") || n.includes("red cabbage")) return 6.49;
    return 7.49;
  }
  if (category === "appetizers") {
    if (n.includes("rouladen") || n.includes("shrimp") || n.includes("crab")) return 11.99;
    return 9.99;
  }
  if (category === "burgers") {
    if (n.includes("triple play") || n.includes("wagyu") || n.includes("prime")) return 4.99;
    return 4.29;
  }
  return 11.99;
}

export type MenuItem = {
  id: string;
  name: string;
  options?: string[];
  photo?: string;
  category: string;
  price: number;
};

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

export const menu = categories.map((c) => ({
  id: c.id,
  name: c.name,
  photo: c.photo,
  ...(orderUnits[c.id] ?? { unit: "each" as const, hint: "Each." }),
  items: c.items.map(
    (i): MenuItem => ({
      id: `${c.id}-${slug(i.name)}`,
      name: i.name,
      options: i.options,
      photo: i.photo,
      category: c.id,
      price: placeholderPrice(c.id, i.name),
    }),
  ),
}));

const PRICE_BY_ID = new Map<string, { price: number; unit: "lb" | "each" }>();
for (const c of menu) {
  for (const it of c.items) {
    PRICE_BY_ID.set(it.id, { price: it.price, unit: c.unit });
  }
}

export function getItemPrice(id: string): number {
  return PRICE_BY_ID.get(id)?.price ?? 11.99;
}

export function formatPrice(price: number, unit: "lb" | "each"): string {
  return `$${price.toFixed(2)} ${unit === "lb" ? "/ lb" : "/ each"}`;
}
