/**
 * Delivery terms, in one place. The delivery page reads everything from here, so a fee or
 * a day only ever needs changing once.
 */
export const delivery = {
  days: ["Mon", "Tue", "Wed", "Thu"],
  windows: ["11am to 1pm", "1pm to 3pm", "3pm to 5pm"],
  minimum: 50,
  freeOver: 150,
};

/**
 * Fee by distance from the shop. Towns are a guide only: they're measured in a straight line
 * from 624 Arthur Ave to each town's center, so addresses near a boundary can fall either side.
 */
export const zones = [
  { id: "z2", miles: "Within 2 miles", fee: "$5", note: "Free on orders over $150", towns: ["Arlington Heights", "Mount Prospect"] },
  { id: "z5", miles: "2 to 5 miles", fee: "$10", note: "", towns: ["Prospect Heights", "Rolling Meadows", "Des Plaines", "Palatine", "Wheeling"] },
  {
    id: "z10", miles: "5 to 10 miles", fee: "$15", note: "",
    towns: ["Elk Grove Village", "Buffalo Grove", "Schaumburg", "Hoffman Estates", "Park Ridge", "Glenview", "Northbrook", "Inverness", "Long Grove", "Rosemont", "Niles", "Itasca", "Wood Dale", "Bensenville", "Roselle", "Deerfield", "Morton Grove", "Lincolnshire"],
  },
  { id: "z10plus", miles: "Over 10 miles", fee: "Call us", note: "Orders of $250 or more only", towns: ["Barrington", "Lake Zurich", "Vernon Hills", "Skokie", "Wilmette", "Highland Park", "Libertyville"] },
];

/** Towns within about half a mile of a zone line: the exact address decides. */
export const borderline = ["Prospect Heights", "Wheeling", "Palatine", "Elk Grove Village", "Northfield", "Barrington"];

/* ---------- Scheduling ---------- */

const iso = (d: Date) => d.toISOString().slice(0, 10);
const utc = (y: number, m: number, day: number) => new Date(Date.UTC(y, m, day));
export const addDays = (date: string, n: number) => { const d = new Date(`${date}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return iso(d); };

/** Easter Sunday (Gregorian), as a UTC date. */
function easter(y: number) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return utc(y, month - 1, day);
}
const nthWeekday = (y: number, m: number, weekday: number, n: number) => {
  const first = utc(y, m, 1).getUTCDay();
  return utc(y, m, 1 + ((weekday - first + 7) % 7) + 7 * (n - 1));
};

/** The holidays whose week before has no deliveries. */
export function holidaysIn(y: number) {
  return [
    { name: "Easter", date: iso(easter(y)) },
    { name: "the 4th of July", date: `${y}-07-04` },
    { name: "Labor Day", date: iso(nthWeekday(y, 8, 1, 1)) },
    { name: "Thanksgiving", date: iso(nthWeekday(y, 10, 4, 4)) },
    { name: "Christmas", date: `${y}-12-25` },
  ];
}

/** The holiday a date's no-delivery week belongs to: the 7 days before it, and the day itself. */
export function blackout(date: string) {
  const y = +date.slice(0, 4);
  return [...holidaysIn(y), ...holidaysIn(y + 1)].find((h) => date >= addDays(h.date, -7) && date <= h.date);
}

export type DayState = "open" | "past" | "soon" | "closed" | "holiday";

/** Whether a date can be booked: past, too soon to prepare, no delivery that weekday, a holiday week, or open. */
export function dayState(date: string, today: string, earliest: string): DayState {
  if (date < today) return "past";
  const day = new Date(`${date}T12:00:00Z`).getUTCDay();
  if (day === 0 || day > 4) return "closed";
  if (date < earliest) return "soon";
  if (blackout(date)) return "holiday";
  return "open";
}

export const allTowns = zones
  .flatMap((z) => z.towns.map((t) => ({ town: t, zone: z })))
  .sort((a, b) => a.town.localeCompare(b.town));

export function deliveryQuote(townName: string, value = 0) {
  const zone = allTowns.find((t) => t.town === townName)?.zone;
  const minimum = zone?.id === "z10plus" ? 250 : delivery.minimum;
  const fee = !zone
    ? "Choose your town"
    : zone.fee === "Call us"
      ? "Quoted when we call"
      : zone.id === "z2" && value > delivery.freeOver
        ? "Free"
        : zone.fee;
  const short = value > 0 && value < minimum;
  return { zone, minimum, fee, short };
}

/** Next open Mon–Thu non-holiday delivery dates for quick dropdown selection. */
export function upcomingDeliveryDays(today: string, earliest: string, limit = 12): { date: string; label: string }[] {
  const out: { date: string; label: string }[] = [];
  for (let i = 0; out.length < limit && i < 60; i++) {
    const date = addDays(earliest, i);
    if (dayState(date, today, earliest) !== "open") continue;
    const label = new Intl.DateTimeFormat("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    }).format(new Date(`${date}T12:00:00Z`));
    out.push({ date, label });
  }
  return out;
}
