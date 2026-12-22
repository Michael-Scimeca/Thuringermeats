import type { HubId } from "./guides";

export type Recipe = {
  slug: string; title: string; date: string; summary: string; intro?: string;
  /** Which blog section it sits in, and what the "What to buy" box offers (ids from lib/order.ts). */
  hub: HubId; buy: { id: string; note?: string }[];
  photo: { src: string; alt: string; width: number; height: number };
  extra?: { src: string; alt: string; width: number; height: number };
  ingredients: string[]; steps: string[]; closing: string;
};

export const recipes: Recipe[] = [
  {
    slug: "steak-diane-sauce",
    title: "Steak Diane sauce",
    hub: "steaks",
    buy: [
      { id: "steaks-filet-mignon-beef-tenderloin", note: "The traditional steak for Diane." },
      { id: "steaks-ribeye-delmonico-spencer" },
      { id: "steaks-new-york-strip-ambassador-steak" },
    ],
    date: "February 26, 2021",
    summary: "Garlic, mushrooms, red wine and butter, made for a grilled steak.",
    photo: { src: "/photos/steak-diane.jpg", alt: "Grilled steak in a brown mushroom sauce", width: 1523, height: 2000 },
    ingredients: [
      "1 cup of clarified butter",
      "3 crushed garlic cloves",
      "1/2 finely chopped onion, or 2 tablespoons chopped chives",
      "3 tablespoons finely chopped parsley",
      "1 cup tart red wine",
      "Ground black pepper",
      "Salt",
      "1 pound sautéed fresh mushrooms",
      "2 tablespoons of Worcestershire sauce",
      "2 tablespoons ketchup",
      "Corn starch",
    ],
    steps: [
      "Heat the clarified butter in a frying pan.",
      "Add the crushed garlic and fry until golden brown.",
      "Add the onions.",
      "Add ground pepper and salt to taste.",
      "Add the parsley.",
      "Simmer until partially cooked.",
      "Add the Worcestershire sauce and ketchup.",
      "Add the sautéed mushrooms and the juice from their pan.",
      "Bring the mixture to a boil.",
      "Add the wine.",
      "Thicken to taste by adding corn starch, little by little, until you like the thickness.",
    ],
    closing: "Serve over your favorite grilled Thuringer Meats butcher-cut steak!",
  },
  {
    slug: "oven-baked-wings-for-the-super-bowl",
    title: "Oven baked wings for the Super Bowl",
    hub: "party",
    buy: [
      { id: "poultry-chicken-wings", note: "Fresh jumbo wings for this recipe." },
      { id: "appetizers-buffalo-chicken-wings", note: "Or skip the oven: ready-made." },
      { id: "appetizers-honey-bbq-chicken-wings" },
    ],
    date: "January 28, 2021",
    summary: "A simple wing platter for game day, baked with our All Purpose Rub.",
    intro: "No matter which team you think deserves to be at the big game, we can all agree wings are a Super Bowl must! While we offer several ready-cooked wings, we've come up with a simple recipe to create a nice wing sampler platter for your guests. Enjoy, and let us know how they turned out!",
    photo: { src: "/photos/wings.jpg", alt: "Buffalo wings in a bowl with celery", width: 2000, height: 1333 },
    extra: { src: "/photos/rubs.jpg", alt: "Jars of Thuringer Meats All Purpose Rub and seasoning on the counter", width: 2000, height: 1500 },
    ingredients: [
      "Thuringer Meats Jumbo Wings, fresh or frozen (fully thaw frozen wings before starting)",
      "Thuringer Meats All Purpose Rub or BBQ Seasoning",
      "Butter",
      "Celery, carrots or both",
      "Your favorite Buffalo sauce",
      "Dipping sauce: ranch, bleu cheese or another favorite",
    ],
    steps: [
      "Preheat a conventional oven to 425°F.",
      "Season the wings with Thuringer Meats All Purpose Rub. You can shake them with the seasoning in a large bag or bowl.",
      "Brush the wings thoroughly with butter.",
      "Place the wings on a buttered pan.",
      "Bake for 30 minutes, flipping the wings 3 to 4 times.",
      "Remove from the oven and place in a mixing bowl.",
      "Toss the wings with your favorite Buffalo sauce.",
      "Place on a serving platter with celery sticks, carrot sticks, and ranch or bleu cheese dressing.",
    ],
    closing: "Enjoy!",
  },
];
