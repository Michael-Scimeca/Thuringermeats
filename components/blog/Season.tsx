"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { moments } from "@/lib/guides";
import { shopDate } from "@/lib/hours";
import { BuyBox } from "./BuyBox";
import s from "@/app/(site)/site.module.css";

const current = () => moments.findIndex((m) => shopDate() <= m.until);
const subscribe = (update: () => void) => {
  const timer = setInterval(update, 60 * 60_000);
  return () => clearInterval(timer);
};
const useMoment = () => moments[useSyncExternalStore(subscribe, current, () => -1)];

/** The next order deadline, as a gold bar. Nothing once the list in lib/guides.ts runs out. */
export function SeasonBanner() {
  const m = useMoment();
  if (!m) return null;
  return (
    <p className={s.notice}>
      <span>{m.text}</span>
      <Link href={m.href}>{m.cta} →</Link>
    </p>
  );
}

/** The products for the current moment. */
export function SeasonPicks() {
  const m = useMoment();
  if (!m) return null;
  return <BuyBox title="On the counter now" picks={m.picks} />;
}
