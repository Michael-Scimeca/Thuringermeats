"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import {
  backgroundVars,
  resolvePageBackground,
  type BackgroundPalette,
  type BackgroundSettings,
  type NavShadow,
} from "@/lib/backgrounds";

export function applyBackgroundToDocument(palette: BackgroundPalette, navShadow?: NavShadow) {
  const root = document.documentElement;
  root.dataset.theme = palette.theme;
  for (const [prop, value] of Object.entries(backgroundVars(palette, navShadow))) {
    root.style.setProperty(prop, value);
  }
}

/** Keeps the root document background variables in sync across client-side route transitions. */
export function BackgroundSync({ saved }: { saved: BackgroundSettings }) {
  const pathname = usePathname();

  useEffect(() => {
    applyBackgroundToDocument(resolvePageBackground(saved, pathname), saved.navShadow);
  }, [saved, pathname]);

  return null;
}

