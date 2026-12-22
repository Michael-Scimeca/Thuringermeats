/**
 * Shop facts and the logo, used by every page.
 *
 * To swap the logo, change LOGO to another wide design from /logos. These six also have the
 * small icon for browser tabs: casopen (50), casnight (46), thcastle (35), thforest (34), widetail (24), wide (13).
 */
const LOGO = "casopen";

export const logo = {
  src: `/logos/${LOGO}-gold.png`,
  icon: `/logos/${LOGO}-mark-gold.png`,
  /** The picture alone, for the header, where the lettering is live text. */
  mark: `/logos/${LOGO}-mark-gold.svg`,
  width: 1940,
  height: 660,
};

export const shop = {
  name: "Thuringer Meats",
  phone: "(847) 253-4111",
  tel: "tel:+18472534111",
  street: "624 Arthur Ave",
  city: "Arlington Heights, IL 60005",
  map: "https://maps.google.com/?cid=10526791830649563500",
  facebook: "https://www.facebook.com/Thuringer-Gourmet-Meat-Market-163537700324456/",
};

export const hours = [
  { days: "Monday to Friday", time: "9am to 5pm" },
  { days: "Saturday", time: "9am to 4pm" },
  { days: "Sunday", time: "Closed" },
];

/** Dates that differ from, or confirm, the normal week. Update this list each season. */
export const holidays = [
  {
    name: "Christmas 2026",
    days: [
      { date: "2026-12-20", time: "9am to 2pm" },
      { date: "2026-12-21", time: "9am to 5pm" },
      { date: "2026-12-22", time: "9am to 5pm" },
      { date: "2026-12-23", time: "9am to 5pm" },
      { date: "2026-12-24", time: "9am to 3pm" },
      { date: "2026-12-25", time: "Closed" },
      { date: "2026-12-26", time: "Closed" },
      { date: "2026-12-27", time: "Closed" },
    ],
  },
  {
    name: "New Year",
    days: [
      { date: "2026-12-28", time: "9am to 5pm" },
      { date: "2026-12-29", time: "9am to 5pm" },
      { date: "2026-12-30", time: "9am to 5pm" },
      { date: "2026-12-31", time: "9am to 4pm" },
      { date: "2027-01-01", time: "Closed" },
      { date: "2027-01-02", time: "Closed" },
      { date: "2027-01-03", time: "Closed" },
    ],
  },
];

export const dayLabel = (date: string) =>
  new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`));

export const nav = [
  { href: "/delivery", name: "Delivery" },
  { href: "/recipes", name: "Recipes" },
  { href: "/faq", name: "FAQ" },
  { href: "/contact", name: "Contact" },
];
