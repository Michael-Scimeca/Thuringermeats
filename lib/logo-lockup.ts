import type { CSSProperties } from "react";
import saved from "./logo-settings.json";

export type LogoSettings = typeof saved;
export const logoSettings: LogoSettings = saved;

type Control = { key: keyof LogoSettings; label: string; min: number; max: number; step: number; unit: "px" | "em" | "" };

/** Every number the logo controls can change, in the order the panel shows them. */
export const logoControls: { group: string; items: Control[] }[] = [
  {
    group: "BUTCHERS SINCE 1973",
    items: [
      { key: "tagSize", label: "Text size", min: 0, max: 36, step: 0.25, unit: "px" },
      { key: "tagTracking", label: "Letter spacing", min: -0.05, max: 0.5, step: 0.005, unit: "em" },
      { key: "line2", label: "Space above", min: -10, max: 30, step: 0.5, unit: "px" },
    ],
  },
  {
    group: "Lettering",
    items: [
      { key: "nameSize", label: "THURINGER size", min: 10, max: 60, step: 0.5, unit: "px" },
      { key: "meatsSize", label: "MEATS size", min: 6, max: 40, step: 0.5, unit: "px" },
      { key: "tracking", label: "Letter spacing", min: -0.05, max: 0.4, step: 0.005, unit: "em" },
      { key: "line1", label: "Space above MEATS", min: -10, max: 30, step: 0.5, unit: "px" },
      { key: "textY", label: "Move up or down", min: -30, max: 30, step: 0.5, unit: "px" },
    ],
  },
  {
    group: "Lines beside MEATS",
    items: [
      { key: "ruleWidth", label: "Length", min: 0, max: 80, step: 1, unit: "px" },
      { key: "ruleGap", label: "Space to MEATS", min: 0, max: 30, step: 0.5, unit: "px" },
      { key: "ornSize", label: "Height (shapes)", min: 2, max: 24, step: 0.5, unit: "px" },
      { key: "ruleThick", label: "Thickness (lines)", min: 0.5, max: 4, step: 0.25, unit: "px" },
      { key: "ruleSpace", label: "Space between the two lines (lines)", min: 0, max: 8, step: 0.25, unit: "px" },
    ],
  },
  {
    group: "Phone",
    items: [{ key: "phoneScale", label: "Logo size on phones", min: 0.4, max: 1, step: 0.01, unit: "" }],
  },
  {
    group: "Picture",
    items: [
      { key: "markSize", label: "Size", min: 30, max: 140, step: 1, unit: "px" },
      { key: "markX", label: "Move left or right", min: -40, max: 40, step: 1, unit: "px" },
      { key: "markY", label: "Move up or down", min: -40, max: 40, step: 1, unit: "px" },
      { key: "gap", label: "Space to the lettering", min: -20, max: 60, step: 1, unit: "px" },
    ],
  },
];

/** What sits either side of MEATS. Shapes live in public/ornaments; "lines" is drawn with CSS. */
export const ornamentOptions = [
  { value: "lines", label: "Lines" },
  { value: "diamond", label: "Diamond" },
  { value: "dots", label: "Dots" },
  { value: "star", label: "Star" },
  { value: "wheat", label: "Wheat" },
  { value: "links", label: "Links" },
  { value: "scroll", label: "Scroll" },
  { value: "oak", label: "Oak leaf" },
  { value: "pine", label: "Pine tree" },
  { value: "moon", label: "Moon" },
  { value: "tower", label: "Tower" },
  { value: "cleaver", label: "Cleaver" },
  { value: "horns", label: "Horn" },
  { value: "laurel", label: "Laurel" },
  { value: "chevrons", label: "Chevrons" },
  { value: "arrow", label: "Arrow" },
  { value: "wedge", label: "Wedge" },
  { value: "chain", label: "Diamond chain" },
  { value: "beads", label: "Beads" },
  { value: "bullseye", label: "Target" },
  { value: "stars", label: "Three stars" },
  { value: "trefoil", label: "Clover" },
  { value: "none", label: "None" },
] as const;

export const alignOptions = [
  { value: "flex-start", label: "Top" },
  { value: "center", label: "Middle" },
  { value: "flex-end", label: "Bottom" },
] as const;

/** CSS custom property for each setting, e.g. markSize → --lg-markSize. */
export const logoVar = (key: keyof LogoSettings) => `--lg-${key}`;

export function logoValue(key: keyof LogoSettings, value: number | string) {
  if (key === "align") return String(value);
  if (key === "ornament") return `url(/ornaments/${value}.svg)`;
  const unit = logoControls.flatMap((g) => g.items).find((c) => c.key === key)?.unit ?? "";
  return `${value}${unit}`;
}

export function logoStyle(s: LogoSettings): CSSProperties {
  return Object.fromEntries(Object.entries(s).map(([k, v]) => [logoVar(k as keyof LogoSettings), logoValue(k as keyof LogoSettings, v)])) as CSSProperties;
}
