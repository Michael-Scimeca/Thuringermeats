"use client";

import { useEffect, useState } from "react";
import s from "./HeritageStyleSwitcher.module.css";

const KEY = "tm_heritage_style";
export type HeritageMode = "classic" | "thuringia";

export function HeritageStyleSwitcher() {
  const [mode, setMode] = useState<HeritageMode>("classic");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(KEY);
      if (saved === "thuringia") {
        document.documentElement.dataset.heritage = "thuringia";
        window.requestAnimationFrame(() => setMode("thuringia"));
      }
    } catch {
      // ignore storage restrictions
    }
  }, []);

  function apply(next: HeritageMode) {
    setMode(next);
    if (next === "thuringia") {
      document.documentElement.dataset.heritage = "thuringia";
    } else {
      delete document.documentElement.dataset.heritage;
    }
    try {
      window.localStorage.setItem(KEY, next);
    } catch {
      // ignore
    }
  }

  return (
    <div className={s.wrap} role="group" aria-label="Brand style preview switcher">
      <span className={s.label}>Style</span>
      <button
        type="button"
        className={s.btn}
        data-active={mode === "classic" || undefined}
        onClick={() => apply("classic")}
      >
        Classic
      </button>
      <button
        type="button"
        className={s.btn}
        data-active={mode === "thuringia" || undefined}
        data-thuringia="true"
        onClick={() => apply("thuringia")}
      >
        🌲 Thuringia
      </button>
    </div>
  );
}

