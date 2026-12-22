import { useSyncExternalStore } from "react";

/**
 * A value kept in this browser's storage and shared by every component that reads it,
 * so the header's cart count and the order page stay in step.
 */
export function browserStore<T>(key: string | null, initial: T) {
  const listeners = new Set<() => void>();
  let cache: { v: T } | null = null;
  const get = () => {
    if (!cache) {
      let v = initial;
      if (key) { try { const raw = localStorage.getItem(key); if (raw) v = JSON.parse(raw); } catch {} }
      cache = { v };
    }
    return cache.v;
  };
  const set = (next: T | ((prev: T) => T)) => {
    cache = { v: typeof next === "function" ? (next as (p: T) => T)(get()) : next };
    if (key) localStorage.setItem(key, JSON.stringify(cache.v));
    listeners.forEach((l) => l());
  };
  const subscribe = (l: () => void) => {
    listeners.add(l);
    return () => { listeners.delete(l); };
  };
  const use = () => useSyncExternalStore(subscribe, get, () => initial);
  return { get, set, use };
}
