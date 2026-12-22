import savedJson from "./category-icon-settings.json";

export type CategoryIconSettings = {
  bgColor: string;
  bgTransparent: boolean;
  inkColor: string;
  borderColor: string;
  activeBgColor: string;
  activeBgTransparent: boolean;
  activeInkColor: string;
  activeBorderColor: string;
  sizePx: number;
  iconScalePct: number;
  borderWidthPx: number;
  radiusPct: number;
};

export const DEFAULT_CATEGORY_ICON_SETTINGS: CategoryIconSettings = {
  bgColor: "#f2ece0",
  bgTransparent: false,
  inkColor: "#141926",
  borderColor: "#c9962e",
  activeBgColor: "#141926",
  activeBgTransparent: false,
  activeInkColor: "#e2b857",
  activeBorderColor: "#e2b857",
  sizePx: 46,
  iconScalePct: 86,
  borderWidthPx: 1.5,
  radiusPct: 50,
};

export const categoryIconSettings: CategoryIconSettings = {
  ...DEFAULT_CATEGORY_ICON_SETTINGS,
  ...(savedJson as Partial<CategoryIconSettings>),
};

export const CATEGORY_ICON_PRESETS: { name: string; vals: Partial<CategoryIconSettings> }[] = [
  {
    name: "Cream & Navy",
    vals: {
      bgColor: "#f2ece0",
      bgTransparent: false,
      inkColor: "#141926",
      borderColor: "#c9962e",
      activeBgColor: "#141926",
      activeBgTransparent: false,
      activeInkColor: "#e2b857",
      activeBorderColor: "#e2b857",
      borderWidthPx: 1.5,
      radiusPct: 50,
    },
  },
  {
    name: "Navy & Gold",
    vals: {
      bgColor: "#141926",
      bgTransparent: false,
      inkColor: "#e2b857",
      borderColor: "#c9962e",
      activeBgColor: "#c9962e",
      activeBgTransparent: false,
      activeInkColor: "#141926",
      activeBorderColor: "#f2ece0",
      borderWidthPx: 1.5,
      radiusPct: 50,
    },
  },
  {
    name: "No Circle · Gold",
    vals: {
      bgColor: "#141926",
      bgTransparent: true,
      inkColor: "#e2b857",
      borderColor: "#c9962e",
      activeBgColor: "#141926",
      activeBgTransparent: true,
      activeInkColor: "#f2ece0",
      activeBorderColor: "#e2b857",
      borderWidthPx: 0,
      radiusPct: 50,
    },
  },
  {
    name: "Crimson & Cream",
    vals: {
      bgColor: "#8b1e24",
      bgTransparent: false,
      inkColor: "#f2ece0",
      borderColor: "#c9962e",
      activeBgColor: "#c9962e",
      activeBgTransparent: false,
      activeInkColor: "#141926",
      activeBorderColor: "#f2ece0",
      borderWidthPx: 1.5,
      radiusPct: 50,
    },
  },
  {
    name: "Gold Coin",
    vals: {
      bgColor: "#c9962e",
      bgTransparent: false,
      inkColor: "#141926",
      borderColor: "#e2b857",
      activeBgColor: "#f2ece0",
      activeBgTransparent: false,
      activeInkColor: "#8b1e24",
      activeBorderColor: "#c9962e",
      borderWidthPx: 1.5,
      radiusPct: 50,
    },
  },
  {
    name: "Thuringia Forest",
    vals: {
      bgColor: "#1d3a28",
      bgTransparent: false,
      inkColor: "#e2b857",
      borderColor: "#c9962e",
      activeBgColor: "#f2ece0",
      activeBgTransparent: false,
      activeInkColor: "#1d3a28",
      activeBorderColor: "#e2b857",
      borderWidthPx: 1.5,
      radiusPct: 50,
    },
  },
];

export const CATEGORY_SVG_ICONS: Record<string, string> = {
  steaks: "/identity/categories/svg/steaks.svg",
  sausages: "/identity/categories/svg/sausages.svg",
  pork: "/identity/categories/svg/pork.svg",
  poultry: "/identity/categories/svg/poultry.svg",
  seafood: "/identity/categories/svg/seafood.svg",
  salads: "/identity/categories/svg/salads.svg",
  deli: "/identity/categories/svg/deli.svg",
  smoked: "/identity/categories/svg/smoked.svg",
  roasts: "/identity/categories/svg/roasts.svg",
  dinners: "/identity/categories/svg/dinners.svg",
  sides: "/identity/categories/svg/sides.svg",
  appetizers: "/identity/categories/svg/appetizers.svg",
  burgers: "/identity/categories/svg/burgers.svg",
};

export function getCategorySvgIcon(id: string): string | null {
  return CATEGORY_SVG_ICONS[id] ?? null;
}

export function categoryIconVars(s: CategoryIconSettings): Record<string, string> {
  return {
    "--cat-bg": s.bgTransparent ? "transparent" : s.bgColor,
    "--cat-ink": s.inkColor,
    "--cat-border": s.borderColor,
    "--cat-active-bg": s.activeBgTransparent ? "transparent" : s.activeBgColor,
    "--cat-active-ink": s.activeInkColor,
    "--cat-active-border": s.activeBorderColor,
    "--cat-size": `${s.sizePx}px`,
    "--cat-scale": `${s.iconScalePct}%`,
    "--cat-border-w": `${s.borderWidthPx}px`,
    "--cat-radius": `${s.radiusPct}%`,
  };
}

