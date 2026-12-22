"use client";

import { useState } from "react";
import { backgroundPresets } from "@/lib/backgrounds";
import { applyBackgroundToDocument } from "./BackgroundSync";

const themes = [
  { id: "dark", name: "Midnight", palette: backgroundPresets[0].palette },
  { id: "light", name: "Cream", palette: backgroundPresets[1].palette },
] as const;

export function ThemeToggle() {
  const [theme, setTheme] = useState<string>("dark");
  return (
    <div className="tm-toggle" role="group" aria-label="Page theme">
      {themes.map((t) => (
        <button
          key={t.id}
          type="button"
          aria-pressed={theme === t.id}
          onClick={() => {
            applyBackgroundToDocument(t.palette);
            setTheme(t.id);
          }}
        >
          {t.name}
        </button>
      ))}
    </div>
  );
}
