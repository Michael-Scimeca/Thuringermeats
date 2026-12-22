import { holidays } from "./site";

const TZ = "America/Chicago";

/** A date at the shop as 2026-12-20, whatever time zone the visitor is in. */
export const shopDate = (d = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);

/** The shop's hours on a date, such as "9am to 5pm" or "Closed", holidays included. */
export function hoursOn(date: string) {
  const special = holidays.flatMap((h) => h.days).find((d) => d.date === date);
  if (special) return special.time;
  const day = new Date(`${date}T12:00:00Z`).getUTCDay();
  return day === 0 ? "Closed" : day === 6 ? "9am to 4pm" : "9am to 5pm";
}

/** "9am" or "2:30pm" as minutes after midnight. */
export const minutes = (t: string) => {
  const m = /^(\d+)(?::(\d+))?(am|pm)$/.exec(t.trim());
  return m ? ((+m[1] % 12) + (m[3] === "pm" ? 12 : 0)) * 60 + +(m[2] ?? 0) : NaN;
};

/** Minutes after midnight, right now, at the shop. */
export function shopMinutes(d = new Date()) {
  const [h, m] = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(d).split(":").map(Number);
  return h * 60 + m;
}

/** 600 → "10am", 630 → "10:30am". */
export const clock = (min: number) => {
  const h = Math.floor(min / 60), m = min % 60;
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, "0")}` : ""}${h < 12 ? "am" : "pm"}`;
};
