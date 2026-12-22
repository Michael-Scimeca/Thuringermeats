"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { holidays } from "@/lib/site";
import { hoursOn, minutes, shopDate, shopMinutes } from "@/lib/hours";

/** Today's hours at the shop, such as "9am to 5pm" or "Closed", holidays included. */
const todayTime = () => hoursOn(shopDate());

function today() {
  const time = todayTime();
  return time === "Closed" ? "Closed today" : `Today's hours: ${time}`;
}

/** Open or closed right now, and today's hours, as one string so it only changes when the minute does. */
function status() {
  const time = todayTime();
  if (time === "Closed") return "closed|Closed today";
  const [from, to] = time.split(" to ").map(minutes);
  const now = shopMinutes();
  return `${now >= from && now < to ? "open" : "closed"}|${time.replace(" to ", "-")}`;
}

/** A dot and OPEN or CLOSED, then today's hours. Updates every minute. */
export function ShopStatus() {
  const [state, hours] = useSyncExternalStore(subscribe, status, () => "|").split("|");
  if (!state) return <span className="tm-status-live" />;
  return (
    <span className="tm-status-live" data-state={state}>
      <i aria-hidden="true" />
      {state === "open" ? "Open" : "Closed"}
      <span className="tm-status-hours">{hours === "Closed today" ? "today" : hours}</span>
    </span>
  );
}

const subscribe = (update: () => void) => {
  const timer = setInterval(update, 60_000);
  return () => clearInterval(timer);
};

export function TodayHours() {
  return useSyncExternalStore(subscribe, today, () => "Open Monday to Saturday");
}

const lastDay = holidays.at(-1)?.days.at(-1)?.date ?? "";

/** Shows its children until the last day listed in lib/site.ts has passed. */
export function UntilHolidaysEnd({ children }: { children: ReactNode }) {
  return useSyncExternalStore(subscribe, () => shopDate() <= lastDay, () => true) ? children : null;
}
