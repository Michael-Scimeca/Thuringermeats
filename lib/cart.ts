import { browserStore } from "./store";

export type Line = { key: string; id: string; name: string; option?: string; unit: "lb" | "each"; qty: number; note: string };

/** The order being built. Lives in the browser until it's sent. */
export const cart = browserStore<Line[]>("thuringer-order", []);
/** Number of newly added lines currently mid-flight to the cart icon. */
export const cartInFlight = browserStore<number>(null, 0);
/** Whether the order panel is open. */
export const cartOpen = browserStore<boolean>(null, false);
/** Selected delivery town, shared between the scheduler, fee finder, and cart drawer. */
export const selectedTown = browserStore<string>(null, "");

export const step = (u: Line["unit"]) => (u === "lb" ? 0.5 : 1);
export const fmt = (q: number, u: Line["unit"]) => (u === "lb" ? `${q} lb` : `${q}`);

export const changeQty = (key: string, d: number) =>
  cart.set((ls) => ls.flatMap((l) => (l.key !== key ? [l] : l.qty + d <= 0 ? [] : [{ ...l, qty: +(l.qty + d).toFixed(2) }])));

export const addToCart = (item: { id: string; name: string; option?: string; unit: Line["unit"] }): boolean => {
  const key = `${item.id}|${item.option ?? ""}`;
  let isNew = false;
  cart.set((ls) => {
    const exists = ls.some((l) => l.key === key);
    isNew = !exists;
    return exists
      ? ls.map((l) => (l.key === key ? { ...l, qty: +(l.qty + step(l.unit)).toFixed(2) } : l))
      : [...ls, { key, id: item.id, name: item.name, option: item.option, unit: item.unit, qty: 1, note: "" }];
  });
  return isNew;
};

export const removeFromCart = (key: string) =>
  cart.set((ls) => ls.filter((l) => l.key !== key));

export const updateLineNote = (key: string, note: string) =>
  cart.set((ls) => ls.map((l) => (l.key === key ? { ...l, note } : l)));
