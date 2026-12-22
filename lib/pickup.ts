/**
 * How many orders the counter can hand over in one pickup window.
 *
 * Without a cap, every customer picks the same convenient slot and the holiday counter buries
 * itself: twenty roasts all promised for 10:00 AM on Christmas Eve. The cap is counted on the
 * server from the orders already booked, never from the browser.
 */

/** Orders per 30-minute window at the counter. */
export const SLOT_CAPACITY = 6;

/** A big order ties up the counter longer, so it eats more of the window than a normal one. */
export const BIG_ORDER_WEIGHT = 3;

/** Stable key for one pickup window, e.g. "2026-12-24|10:00 AM". */
export const slotKey = (date: string, window: string) => `${date}|${window.trim().toUpperCase()}`;

/** What one order costs against a window's capacity. */
export const slotWeight = (bigOrder: boolean) => (bigOrder ? BIG_ORDER_WEIGHT : 1);

/** Windows already at or over capacity, from a key → booked-weight tally. */
export const fullSlots = (booked: Record<string, number>) =>
  Object.keys(booked).filter((k) => booked[k] >= SLOT_CAPACITY);
