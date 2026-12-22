"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { menu } from "@/lib/order";
import { logo, shop } from "@/lib/site";
import { ProductionAndSocialHub } from "./ProductionAndSocialHub";
import { RubberStampStudio } from "./RubberStampStudio";
import { WrappingPaperStudio } from "./WrappingPaperStudio";
import s from "./ProductIdentityHub.module.css";

interface ColorToken {
  name: string;
  hex: string;
  cssVar: string;
  pantone: string;
  usage: string;
}

const BRAND_TOKENS: ColorToken[] = [
  { name: "Midnight Navy", hex: "#141926", cssVar: "--midnight", pantone: "PMS 533 C", usage: "Primary dark canvas, header, aprons & stamp ink" },
  { name: "Antique Gold", hex: "#C59834", cssVar: "--gold", pantone: "PMS 7557 C", usage: "Primary CTA buttons, seals, foil stamping & product names" },
  { name: "Gold Highlight", hex: "#E2B857", cssVar: "--gold-light", pantone: "PMS 4015 C", usage: "Active links, eyebrows, badges & metallic accents" },
  { name: "Butcher Paper Cream", hex: "#F2ECE0", cssVar: "--cream", pantone: "PMS 7500 U", usage: "Wood-engraving paper substrate, labels & light mode" },
  { name: "Woodcut Ink", hex: "#0A0A0A", cssVar: "--ink-dark", pantone: "Process Black", usage: "19th-century Victorian line engravings & thermal labels" },
  { name: "Thuringia Forest", hex: "#1D3A28", cssVar: "--forest", pantone: "PMS 5535 C", usage: "German heritage colorway, holiday roasts & butcher wrap" },
  { name: "Smokehouse Crimson", hex: "#8B1E24", cssVar: "--crimson", pantone: "PMS 188 C", usage: "Wax seals, rubber ink stamps & smokehouse specials" },
];

const PAPER_PATTERNS = [
  { id: "mixed", name: "House Mixed Livestock", src: "/engravings/paper-mixed.jpg", spec: "40# FDA Wet-Strength · 18\" & 24\" Counter Roll · 300 DPI Seamless" },
  { id: "sausage", name: "Sausage & Herbs Roll", src: "/engravings/paper-sausage.jpg", spec: "40# Deli & Smokehouse Wrap · Linked Sausage & Herb Woodcut" },
  { id: "tools", name: "Butcher Tools Roll", src: "/engravings/paper-tools.jpg", spec: "40# Prime Steak Freezer Paper · Cleavers, Scales & Twine" },
  { id: "substrate", name: "Oatmeal Paper Substrate", src: "/engravings/paper-substrate.jpg", spec: "Natural Aged Fiber Base · Background & Parcel Sheet Texture" },
] as const;

const PAPER_STOCKS = [
  { id: "cream", name: "Aged Cream (#F2ECE0)", bg: "#f2ece0", blend: "multiply" as const, filter: "none" },
  { id: "kraft", name: "Natural Kraft (#CFAF84)", bg: "#cfaf84", blend: "multiply" as const, filter: "contrast(1.08)" },
  { id: "peach", name: "Steakhouse Peach (#DDA978)", bg: "#dda978", blend: "multiply" as const, filter: "contrast(1.1)" },
  { id: "white", name: "Bleached Freezer White", bg: "#ffffff", blend: "multiply" as const, filter: "contrast(1.15)" },
  { id: "navy", name: "Midnight Foil (#141926)", bg: "#141926", blend: "screen" as const, filter: "invert(1) sepia(0.55) saturate(2.2) hue-rotate(8deg) brightness(0.95)" },
  { id: "forest", name: "Thuringia Forest (#1D3A28)", bg: "#1d3a28", blend: "screen" as const, filter: "invert(1) opacity(0.82)" },
] as const;

const DEPARTMENT_LABELS = [
  { id: "steaks", dept: "USDA Prime Steaks", cut: "Bone-In Ribeye (Cowboy Cut)", weight: "1.92 LB", priceLb: "$29.99/lb", total: "$57.58", note: "Hand-cut 1.5\" thick · Keep refrigerated at 34°F" },
  { id: "sausage", dept: "Homemade Sausages", cut: "House-Smoked Thuringer", weight: "2.10 LB", priceLb: "$11.99/lb", total: "$25.18", note: "Original 1973 family spice blend · Ready to heat or grill" },
  { id: "roasts", dept: "Holiday Roasts", cut: "Standing Rib Roast (4-Bone)", weight: "9.40 LB", priceLb: "$26.99/lb", total: "$253.71", note: "Tied & frenched · Pull at 125°F for medium-rare" },
  { id: "pork", dept: "Heritage Pork", cut: "Double-Cut Center Pork Chops", weight: "1.65 LB", priceLb: "$9.99/lb", total: "$16.48", note: "Trimmed fresh to order · 624 Arthur Ave, Arlington Heights" },
  { id: "burgers", dept: "Gourmet Burgers", cut: "Triple Play Chuck/Brisket/Short Rib", weight: "4 PK (2.0 LB)", priceLb: "$12.49/lb", total: "$24.98", note: "Fresh ground daily · Never frozen" },
  { id: "smoked", dept: "Smokehouse & Deli", cut: "Applewood Smoked Slab Bacon", weight: "1.50 LB", priceLb: "$13.99/lb", total: "$20.99", note: "Cured & smoked in-house · Thick-sliced to order" },
] as const;

const SPOT_ENGRAVINGS = [
  { id: "seal", name: '2" Round Butcher Seal', src: "/engravings/seal-hog.jpg", use: "Parcel tape seal, deli container lids & gift envelopes" },
  { id: "label", name: '3" × 2" Steer Scale Label', src: "/engravings/label-steer.jpg", use: "Thermal counter weight sticker & freezer pack tag" },
  { id: "sleeve", name: "6:1 Parcel Wrap Band", src: "/engravings/sleeve-band.jpg", use: "Standing roast box belly band & holiday gift sleeve" },
  { id: "sausages", name: "Linked Sausages Spot", src: "/engravings/spot-sausages.jpg", use: "Smokehouse menu headers & recipe card watermarks" },
  { id: "cleaver", name: "Crossed Cleaver & Knife", src: "/engravings/spot-cleaver-knife.jpg", use: "Butcher Cut Guide, invoices & staff aprons" },
  { id: "rooster", name: "Crowing Rooster Spot", src: "/engravings/spot-rooster.jpg", use: "Poultry counter signage & empty cart states" },
] as const;

const VECTOR_SVG_KIT = [
  {
    id: "wrap",
    board: "BOARD 01 & 03",
    name: "Butcher Wrapping Paper Tile",
    spec: '18" × 18" seamless · 2-color spot (Navy + Gold) · 40# kraft/cream roll',
    vendor: "Custom Paper Converter (e.g. Oren / Paper Mart)",
    src: "/identity/svg/01-wrapping-paper-tile.svg",
    bg: "cream" as const,
  },
  {
    id: "seal",
    board: "BOARD 02 & 03",
    name: "Circular Scalloped Bull Seal",
    spec: '2.5" circle · Brass/rubber stamp & flexo carryout bag crest',
    vendor: "Rubber / Brass Stamp Maker (RubberStamps.com / Casey's)",
    src: "/identity/svg/02-round-bull-seal-stamp.svg",
    bg: "kraft" as const,
  },
  {
    id: "rocker",
    board: "BOARD 02",
    name: "USDA Prime Rocker Stamp",
    spec: '3.5" × 1.6" curved walnut rocker stamp · Navy & Crimson',
    vendor: "Large-Format Rocker Stamp Maker",
    src: "/identity/svg/03-rocker-stamp-usda-prime.svg",
    bg: "kraft" as const,
  },
  {
    id: "bag",
    board: "BOARD 03",
    name: "Kraft Carryout Bag Print Plate",
    spec: '10" × 13" bag front · Safe print zone + 2-color bull crest',
    vendor: "Paper Bag Printer (Uline / Nashville Wraps / Webstaurant)",
    src: "/identity/svg/04-carryout-bag-front-art.svg",
    bg: "kraft" as const,
  },
  {
    id: "scale",
    board: "BOARD 03",
    name: "Hobart Counter Scale Label",
    spec: '3.0" × 2.0" direct thermal · CUT / WEIGHT / DATE / BUTCHER grid',
    vendor: "Thermal Roll Printer (300 DPI Hobart/CAS compatible)",
    src: "/identity/svg/05-hobart-counter-scale-label.svg",
    bg: "dark" as const,
  },
  {
    id: "st-beef",
    board: "BOARD 03",
    name: "Die-Cut Sticker · USDA Prime Beef",
    spec: '2.5" × 1.7" oval die-cut · Cream matte stock · Traced steer',
    vendor: "Roll Sticker Printer (Sticker Mule / Lightning Labels)",
    src: "/identity/svg/06-sticker-beef-steer.svg",
    bg: "dark" as const,
  },
  {
    id: "st-pork",
    board: "BOARD 03",
    name: "Die-Cut Sticker · Heritage Pork",
    spec: '2.5" × 1.7" oval die-cut · Cream matte stock · Traced hog',
    vendor: "Roll Sticker Printer",
    src: "/identity/svg/07-sticker-pork-hog.svg",
    bg: "dark" as const,
  },
  {
    id: "st-poultry",
    board: "BOARD 03",
    name: "Die-Cut Sticker · All-Natural Poultry",
    spec: '2.5" × 1.7" oval die-cut · Cream matte stock · Traced rooster',
    vendor: "Roll Sticker Printer",
    src: "/identity/svg/08-sticker-poultry-rooster.svg",
    bg: "dark" as const,
  },
  {
    id: "st-sausage",
    board: "BOARD 03",
    name: "Die-Cut Sticker · House Sausage",
    spec: '2.5" × 1.7" crimson-bordered die-cut · Traced linked sausages',
    vendor: "Roll Sticker Printer",
    src: "/identity/svg/09-sticker-sausage-smokehouse.svg",
    bg: "dark" as const,
  },
  {
    id: "st-cleaver",
    board: "BOARD 03",
    name: "Die-Cut Sticker · Hand Cut to Order",
    spec: '2.5" × 1.7" oval die-cut · Crossed cleaver & boning knife',
    vendor: "Roll Sticker Printer",
    src: "/identity/svg/10-sticker-butcher-cleaver.svg",
    bg: "dark" as const,
  },
  {
    id: "sleeve",
    board: "BOARD 04",
    name: "Smoked Thuringer Sausage Sleeve",
    spec: '12" × 3.2" belly band · Scored kraft card + twine wrap',
    vendor: "Print Shop / Digital Offset Belly Bands",
    src: "/identity/svg/11-smoked-thuringer-sleeve.svg",
    bg: "dark" as const,
  },
  {
    id: "rub",
    board: "BOARD 04",
    name: "House Steak Rub Tin Front Label",
    spec: '3.25" × 3.25" matte cream apothecary label on navy tin',
    vendor: "Roll Label Printer (Oil/Moisture-Resistant Matte)",
    src: "/identity/svg/12-house-rub-tin-label.svg",
    bg: "dark" as const,
  },
  {
    id: "deli",
    board: "BOARD 04",
    name: "Deli Tub Tamper-Evident Seal",
    spec: '2.25" lid circle + perforated side tamper strip die-line',
    vendor: "Custom Tamper-Evident Label Converter",
    src: "/identity/svg/13-deli-tub-tamper-seal.svg",
    bg: "kraft" as const,
  },
  {
    id: "wax",
    board: "BOARD 04",
    name: "25mm Brass Wax Seal & Emboss Die",
    spec: "25mm circular brass die · Monogram TM + crossed cleaver",
    vendor: "Custom Brass Seal Engraver (Artisaire / Nostalgic Impressions)",
    src: "/identity/svg/14-wax-seal-crest-die.svg",
    bg: "dark" as const,
  },
  {
    id: "cut-beef",
    board: "BOARD 07",
    name: "Vector Poster · Beef Cut Chart",
    spec: "Scalable 100% vector poster master · Steaks, Prime Rib & Brisket",
    vendor: "Large-Format Poster / Framed Print Shop",
    src: "/identity/svg/17-cut-chart-beef-vector.svg",
    bg: "cream" as const,
  },
  {
    id: "cut-pork",
    board: "BOARD 05",
    name: "Vector Poster · Pork Cut Chart",
    spec: "Scalable 100% vector poster master · Chops, Ribs, Shoulder & Ham",
    vendor: "Large-Format Poster / Framed Print Shop",
    src: "/identity/svg/15-cut-chart-pork-vector.svg",
    bg: "cream" as const,
  },
  {
    id: "cut-lamb",
    board: "BOARD 06",
    name: "Vector Poster · Lamb Cut Chart",
    spec: "Scalable 100% vector poster master · Rack, Chops, Leg & Shank",
    vendor: "Large-Format Poster / Framed Print Shop",
    src: "/identity/svg/16-cut-chart-lamb-vector.svg",
    bg: "cream" as const,
  },
  {
    id: "cut-chicken",
    board: "BOARD 08",
    name: "Vector Poster · Chicken Cut Chart",
    spec: "Scalable 100% vector poster master · Breasts, Fryers, Wings & Thighs",
    vendor: "Large-Format Poster / Framed Print Shop",
    src: "/identity/svg/18-cut-chart-chicken-vector.svg",
    bg: "cream" as const,
  },
  {
    id: "cut-turkey",
    board: "BOARD 09",
    name: "Vector Poster · Turkey Cut Chart",
    spec: "Scalable 100% vector poster master · Roasting, Smoked & Turduckens",
    vendor: "Large-Format Poster / Framed Print Shop",
    src: "/identity/svg/19-cut-chart-turkey-vector.svg",
    bg: "cream" as const,
  },
  {
    id: "cut-duck",
    board: "BOARD 10",
    name: "Vector Poster · Duck Cut Chart",
    spec: "Scalable 100% vector poster master · Duck Breast, Whole Duck & Confit",
    vendor: "Large-Format Poster / Framed Print Shop",
    src: "/identity/svg/20-cut-chart-duck-vector.svg",
    bg: "cream" as const,
  },
  {
    id: "cut-seafood",
    board: "BOARD 11",
    name: "Vector Poster · Seafood Guide",
    spec: "Scalable 100% vector poster master · Salmon, Tuna, Shrimp, Lobster & Crab",
    vendor: "Large-Format Poster / Framed Print Shop",
    src: "/identity/svg/21-cut-chart-seafood-vector.svg",
    bg: "cream" as const,
  },
  {
    id: "cut-veal",
    board: "BOARD 12",
    name: "Vector Poster · Veal Cut Chart",
    spec: "Scalable 100% vector poster master · Rib Chops, Cutlets, Osso Buco & Veal Brats",
    vendor: "Large-Format Poster / Framed Print Shop",
    src: "/identity/svg/22-cut-chart-veal-vector.svg",
    bg: "cream" as const,
  },
  {
    id: "cut-bison",
    board: "BOARD 13",
    name: "Vector Poster · Bison & Game Chart",
    spec: "Scalable 100% vector poster master · Buffalo Burgers, Bison Ribeye & Brisket",
    vendor: "Large-Format Poster / Framed Print Shop",
    src: "/identity/svg/23-cut-chart-bison-vector.svg",
    bg: "cream" as const,
  },
  {
    id: "cut-sausages",
    board: "BOARD 14",
    name: "Vector Poster · Sausages & Smokehouse",
    spec: "Scalable 100% vector poster master · Smoked Thuringer, Brats, Kielbasa, Bacon & Jerky",
    vendor: "Large-Format Poster / Framed Print Shop",
    src: "/identity/svg/24-guide-sausages-smokehouse-vector.svg",
    bg: "cream" as const,
  },
  {
    id: "cut-deli",
    board: "BOARD 15",
    name: "Vector Poster · Deli, Cheese & Salads",
    spec: "Scalable 100% vector poster master · German Bologna, Braunschweiger, Cheese & Potato Salad",
    vendor: "Large-Format Poster / Framed Print Shop",
    src: "/identity/svg/25-guide-deli-salads-vector.svg",
    bg: "cream" as const,
  },
  {
    id: "cut-dinners",
    board: "BOARD 16",
    name: "Vector Poster · Burgers, Dinners & Sides",
    spec: "Scalable 100% vector poster master · Triple Play Burger, Pot Pies, Rouladen & Sauerkraut",
    vendor: "Large-Format Poster / Framed Print Shop",
    src: "/identity/svg/26-guide-burgers-dinners-vector.svg",
    bg: "cream" as const,
  },
] as const;

const PACKAGING_BOARDS = [
  {
    code: "BOARD 01",
    title: "Counter Roll & Twine Parcel",
    subtitle: "Cast-iron counter dispenser · Engraved cream-kraft wrap in Midnight Navy & Antique Gold · Twine-tied ribeye parcels",
    src: "/identity/board-01-counter-roll.jpg",
    filename: "thuringer-board-01-counter-roll.jpg",
  },
  {
    code: "BOARD 02",
    title: "Brass & Walnut Counter Stamps + Ink Pad",
    subtitle: "Scalloped bull seal (EST. 1973 · ARLINGTON HEIGHTS, IL) & USDA PRIME HAND CUT rocker stamp on unbleached kraft",
    src: "/identity/board-02-stamps-seals.jpg",
    filename: "thuringer-board-02-stamps-seals.jpg",
  },
  {
    code: "BOARD 03",
    title: "Full Packaging System Assembly",
    subtitle: "Wrapping Paper Roll + Stamped Kraft Carryout Bag + 6 Die-Cut Engraved Department Seals + Hobart Counter Scale Label",
    src: "/identity/board-03-full-packaging-suite.jpg",
    filename: "thuringer-board-03-full-packaging-suite.jpg",
  },
  {
    code: "BOARD 04",
    title: "Smokehouse, Rub Tin & Deli Suite",
    subtitle: "Smoked Thuringer sleeve with crimson-gold twine · Midnight-navy House Steak Rub tin · Tamper-sealed deli tub · Wax-sealed gift envelope",
    src: "/identity/board-04-deli-smokehouse-suite.jpg",
    filename: "thuringer-board-04-deli-smokehouse-suite.jpg",
  },
] as const;

const CUT_CHART_PLATES = [
  {
    id: "beef",
    board: "BOARD 07",
    label: "Beef",
    src: "/identity/board-07-cut-chart-beef.jpg",
    svgSrc: "/identity/svg/17-cut-chart-beef-vector.svg",
    alt: "Thuringer Meats Victorian wood-engraved Butcher's Guide to Beef Cuts",
    filename: "thuringer-butchers-guide-beef-cuts.jpg",
    caption: "BOARD 07 · BUTCHER'S GUIDE TO BEEF CUTS — Chuck, Rib, Loin, Sirloin, Round, Brisket, Plate & Flank",
    cuts: [
      { name: "Rib & Prime Rib", use: "Bone-In Cowboy Ribeye, Delmonico & Standing Rib Roasts", temp: "128–135°F (med-rare)" },
      { name: "Short Loin & Tenderloin", use: "Filet Mignon, NY Strip, T-Bone & Porterhouse steaks", temp: "128–135°F (med-rare)" },
      { name: "Chuck & Brisket", use: "Pot roasts, Triple Play burger grind & First-Cut Brisket", temp: "195–205°F (braise/smoke)" },
      { name: "Plate & Flank", use: "Trimmed & marinated Skirt Steak, Flank & Hanger", temp: "130°F (hot & fast sear)" },
    ],
  },
  {
    id: "pork",
    board: "BOARD 05",
    label: "Pork",
    src: "/identity/board-05-cut-chart-pork.jpg",
    svgSrc: "/identity/svg/15-cut-chart-pork-vector.svg",
    alt: "Thuringer Meats Victorian wood-engraved Butcher's Guide to Pork Cuts",
    filename: "thuringer-butchers-guide-pork-cuts.jpg",
    caption: "BOARD 05 · BUTCHER'S GUIDE TO PORK CUTS — Engraved Berkshire hog primal divisions + 6 anatomical cut vignettes",
    cuts: [
      { name: "Boston Butt / Shoulder", use: "Pulled pork, house Smoked Thuringer & bratwurst grind", temp: "195–203°F (low & slow)" },
      { name: "Center Loin & Rib", use: "Double-cut pork chops, crown roasts & baby back ribs", temp: "145°F + 3 min rest" },
      { name: "Side / Pork Belly", use: "House-cured applewood slab bacon & St. Louis spare ribs", temp: "165–200°F" },
      { name: "Fresh Ham / Leg & Hock", use: "Holiday smoked hams, spiral hams & German ham hocks", temp: "145°F fresh / 140°F smoked" },
    ],
  },
  {
    id: "lamb",
    board: "BOARD 06",
    label: "Lamb",
    src: "/identity/board-06-cut-chart-lamb.jpg",
    svgSrc: "/identity/svg/16-cut-chart-lamb-vector.svg",
    alt: "Thuringer Meats Victorian wood-engraved Butcher's Guide to Lamb Cuts",
    filename: "thuringer-butchers-guide-lamb-cuts.jpg",
    caption: "BOARD 06 · BUTCHER'S GUIDE TO LAMB CUTS — Engraved Dorset lamb primal divisions + 6 anatomical cut vignettes",
    cuts: [
      { name: "Rack of Lamb", use: "Frenched 8-rib centerpiece roast — sear & oven-finish", temp: "130–135°F (med-rare)" },
      { name: "Loin Chops", use: "Thick-cut mini T-bones for hot cast-iron or grill searing", temp: "130–135°F" },
      { name: "Leg of Lamb", use: "Bone-in or butterflied tied roast with garlic & rosemary", temp: "135–140°F" },
      { name: "Shoulder & Shank", use: "Slow-braised shanks, lamb ribs & tied shoulder roasts", temp: "195–205°F (fork tender)" },
    ],
  },
  {
    id: "chicken",
    board: "BOARD 08",
    label: "Chicken",
    src: "/identity/board-08-cut-chart-chicken.jpg",
    svgSrc: "/identity/svg/18-cut-chart-chicken-vector.svg",
    alt: "Thuringer Meats Victorian wood-engraved Butcher's Guide to Chicken Cuts",
    filename: "thuringer-butchers-guide-chicken-cuts.jpg",
    caption: "BOARD 08 · BUTCHER'S GUIDE TO CHICKEN CUTS — All-natural free-range breasts, fryers, wings & thighs",
    cuts: [
      { name: "Chicken Breast & Stuffed", use: "Boneless, bone-in, 10 marinated flavors & stuffed breasts", temp: "165°F internal" },
      { name: "Whole Fryers & Capons", use: "Spatchcocked or trussed whole birds & Cornish hens", temp: "165°F breast / 175°F thigh" },
      { name: "Leg Quarters & Thighs", use: "Juicy boneless thighs & grill-ready leg quarters", temp: "175°F (tender dark meat)" },
      { name: "Chicken Wings", use: "Party wings cut fresh for oven-baking or smoking", temp: "175–185°F (crispy skin)" },
    ],
  },
  {
    id: "turkey",
    board: "BOARD 09",
    label: "Turkey",
    src: "/identity/board-09-cut-chart-turkey.jpg",
    svgSrc: "/identity/svg/19-cut-chart-turkey-vector.svg",
    alt: "Thuringer Meats Victorian wood-engraved Butcher's Guide to Turkey Cuts",
    filename: "thuringer-butchers-guide-turkey-cuts.jpg",
    caption: "BOARD 09 · BUTCHER'S GUIDE TO TURKEY CUTS — Roasting turkeys, smoked turkeys, London broil & Turduckens",
    cuts: [
      { name: "Roasting Turkeys", use: "Fresh holiday birds — plan 1.5 lb per guest", temp: "165°F breast / 175°F thigh" },
      { name: "Turkey Breast & London Broil", use: "Seasoned boneless breast & in-house deli turkey breast", temp: "165°F internal" },
      { name: "Smoked Turkey", use: "Hardwood-smoked in house for effortless holiday carving", temp: "140°F gentle reheat" },
      { name: "Boneless Turduckens", use: "Signature deboned turkey, duck & chicken stuffed roast", temp: "165°F center" },
    ],
  },
  {
    id: "duck",
    board: "BOARD 10",
    label: "Duck",
    src: "/identity/board-10-cut-chart-duck.jpg",
    svgSrc: "/identity/svg/20-cut-chart-duck-vector.svg",
    alt: "Thuringer Meats Victorian wood-engraved Butcher's Guide to Duck Cuts",
    filename: "thuringer-butchers-guide-duck-cuts.jpg",
    caption: "BOARD 10 · BUTCHER'S GUIDE TO DUCK CUTS — Scored duck breast, whole duck, confit legs & rendered duck fat",
    cuts: [
      { name: "Boneless Duck Breast", use: "Score skin cross-hatch, render slow skin-side down", temp: "130–135°F (med-rare)" },
      { name: "Whole Duck", use: "Crisp-roasted centerpiece bird with rich rendered drippings", temp: "165°F internal" },
      { name: "Duck Legs & Confit", use: "Slow-braised or cured & poached in duck fat until crisp", temp: "185–195°F (fall off bone)" },
      { name: "Smoked Duck & Fat", use: "Ready-to-slice smoked breast & pure rendered duck fat", temp: "Serve chilled or sear" },
    ],
  },
  {
    id: "seafood",
    board: "BOARD 11",
    label: "Seafood",
    src: "/identity/board-11-cut-chart-seafood.jpg",
    svgSrc: "/identity/svg/21-cut-chart-seafood-vector.svg",
    alt: "Thuringer Meats Victorian wood-engraved Butcher's Guide to Seafood",
    filename: "thuringer-butchers-guide-seafood.jpg",
    caption: "BOARD 11 · BUTCHER'S GUIDE TO SEAFOOD — Salmon, smoked salmon, tuna/swordfish, shrimp, lobster & king crab",
    cuts: [
      { name: "Salmon & Smoked Salmon", use: "Center-cut fillets & house hardwood-smoked salmon", temp: "125–135°F (flaky center)" },
      { name: "Ahi Tuna & Swordfish", use: "Thick grill steaks — sear rare for tuna, 135°F swordfish", temp: "115°F tuna / 135°F swordfish" },
      { name: "Lobster Tails & King Crab", use: "Surf-and-turf pairings for filet mignon & ribeye nights", temp: "140°F opaque & sweet" },
      { name: "Jumbo Shrimp & Scallops", use: "Raw/cooked shrimp, dry sea scallops & crusted tilapia", temp: "145°F just opaque" },
    ],
  },
  {
    id: "veal",
    board: "BOARD 12",
    label: "Veal",
    src: "/identity/board-12-cut-chart-veal.jpg",
    svgSrc: "/identity/svg/22-cut-chart-veal-vector.svg",
    alt: "Thuringer Meats Victorian wood-engraved Butcher's Guide to Veal Cuts",
    filename: "thuringer-butchers-guide-veal-cuts.jpg",
    caption: "BOARD 12 · BUTCHER'S GUIDE TO VEAL CUTS — Veal rib chops, loin chops, cutlets, osso buco & veal bratwurst",
    cuts: [
      { name: "Veal Rib & Loin Chops", use: "Thick hand-cut chops seared in butter, garlic & sage", temp: "135–145°F (tender pink)" },
      { name: "Veal Cutlets & Roast", use: "Pounded scaloppine, Wiener schnitzel & tied shoulder roasts", temp: "145°F internal" },
      { name: "Osso Buco Shank", use: "Cross-cut hind shanks for slow wine & vegetable braising", temp: "195–205°F (fork tender)" },
      { name: "Veal Brats, Patties & Loaf", use: "Traditional German veal bratwurst, veal patties & raw veal loaf", temp: "160°F internal" },
    ],
  },
  {
    id: "bison",
    board: "BOARD 13",
    label: "Bison",
    src: "/identity/board-13-cut-chart-bison.jpg",
    svgSrc: "/identity/svg/23-cut-chart-bison-vector.svg",
    alt: "Thuringer Meats Victorian wood-engraved Butcher's Guide to Bison Cuts",
    filename: "thuringer-butchers-guide-bison-cuts.jpg",
    caption: "BOARD 13 · BUTCHER'S GUIDE TO BISON — Lean American buffalo burgers, steaks & slow-braised brisket",
    cuts: [
      { name: "American Buffalo Burgers", use: "Freshly ground lean bison patties — richer & sweeter than beef", temp: "135–145°F (don't overcook)" },
      { name: "Bison Ribeye & Tenderloin", use: "Lean steaks that cook faster than USDA Prime beef", temp: "125–130°F (rare to med-rare)" },
      { name: "Bison Sirloin", use: "Clean, high-protein weeknight steaks & kabob cubes", temp: "130–135°F" },
      { name: "Bison Brisket", use: "Low-and-slow braised or wrapped smoke for tender slices", temp: "195–200°F" },
    ],
  },
  {
    id: "sausages",
    board: "BOARD 14",
    label: "Sausages & Smoked",
    src: "/identity/board-14-guide-sausages-smokehouse.jpg",
    svgSrc: "/identity/svg/24-guide-sausages-smokehouse-vector.svg",
    alt: "Thuringer Meats Victorian wood-engraved Homemade Sausage and Smokehouse Guide",
    filename: "thuringer-sausage-smokehouse-guide.jpg",
    caption: "BOARD 14 · SAUSAGE & SMOKEHOUSE GUIDE — Smoked Thuringer, Sheboygan brats, kielbasa, knackwurst, landjaegers, bacon & jerky",
    cuts: [
      { name: "Smoked Thuringer & Kielbasa", use: "Signature hardwood-smoked German Thuringer & Polish links", temp: "145–155°F gentle heat" },
      { name: "Sheboygan & Specialty Brats", use: "19 house varieties including Veal, Cheddar, Black Forest & Apple", temp: "160°F (simmer then brown)" },
      { name: "Kassler Chops & Slab Bacon", use: "In-house cured & smoked pork chops, Canadian & thick slab bacon", temp: "145°F / crisp pan sear" },
      { name: "Landjaegers & Beef Jerky", use: "Pressed German salami sticks, NY Strip jerky & Cajun jerky", temp: "Ready to eat" },
    ],
  },
  {
    id: "deli",
    board: "BOARD 15",
    label: "Deli & Salads",
    src: "/identity/board-15-guide-deli-salads.jpg",
    svgSrc: "/identity/svg/25-guide-deli-salads-vector.svg",
    alt: "Thuringer Meats Victorian wood-engraved Deli Meats, Cheese and Homemade Salads Guide",
    filename: "thuringer-deli-salads-guide.jpg",
    caption: "BOARD 15 · DELI & HOMEMADE SALADS — House roast beef, German bologna, braunschweiger, cheeses & daily salt-free salads",
    cuts: [
      { name: "German Cold Cuts", use: "German bologna, braunschweiger, liverwurst, hard salami & summer sausage", temp: "Keep chilled 34–38°F" },
      { name: "House Roast Beef & Turkey", use: "Roasted in-house plus select Boar's Head tavern ham & ovengold turkey", temp: "Sliced fresh to order" },
      { name: "Deli Cheeses", use: "Swiss, Baby Swiss, Sharp Cheddar, Provolone, Muenster & Jalapeño Jack", temp: "Serve cool or room temp" },
      { name: "Homemade Deli Salads", use: "German/American potato salad, pickled beets, coleslaw, chicken & tuna salad", temp: "Made fresh daily" },
    ],
  },
  {
    id: "dinners",
    board: "BOARD 16",
    label: "Burgers & Dinners",
    src: "/identity/board-16-guide-burgers-dinners.jpg",
    svgSrc: "/identity/svg/26-guide-burgers-dinners-vector.svg",
    alt: "Thuringer Meats Victorian wood-engraved Gourmet Burgers, Homemade Dinners and Sides Guide",
    filename: "thuringer-burgers-dinners-sides-guide.jpg",
    caption: "BOARD 16 · BURGERS, DINNERS & SIDES — Triple Play burgers, pot pies, meatloaf, stuffed cabbage, rouladen, sauerkraut & wings",
    cuts: [
      { name: "Gourmet Butcher Burgers", use: "Triple Play (brisket/short rib/chuck), skirt steak, Kobe & brat burgers", temp: "135–160°F to preference" },
      { name: "German & Homestyle Dinners", use: "Beef rouladen, stuffed cabbage, meatloaf, beef/chicken pot pies & lasagna", temp: "Heat through to 165°F" },
      { name: "Homemade Sides", use: "Cooked sauerkraut, red cabbage, twice-baked potatoes, mac & cheese", temp: "Heat through to 165°F" },
      { name: "Party Appetizers", use: "Buffalo/Honey BBQ wings, potato pancakes, cocktail meatballs & Italian beef", temp: "165°F hot serving" },
    ],
  },
  {
    id: "pig-hatch",
    board: "RAW PLATE",
    label: "Unlabeled Primal",
    src: "/engravings/cut-chart-pig.jpg",
    svgSrc: "/identity/svg/15-cut-chart-pork-vector.svg",
    alt: "Victorian cross-hatched pork primal diagram without text labels",
    filename: "thuringer-pig-cut-chart-unlabeled.jpg",
    caption: "RAW PLATE · UNLABELED PRIMAL HATCHING — Clean master for interactive SVG region overlays",
    cuts: [
      { name: "Boston Butt / Shoulder", use: "Pulled pork, house Thuringer & bratwurst grind", temp: "195–203°F (low & slow)" },
      { name: "Center Loin & Rib", use: "Double-cut pork chops, crown roasts & baby back ribs", temp: "145°F + 3 min rest" },
      { name: "Side / Pork Belly", use: "House-cured applewood bacon & spare ribs", temp: "165–200°F" },
      { name: "Fresh Ham / Leg", use: "Holiday smoked hams & German roast pork", temp: "145°F fresh / 140°F smoked" },
    ],
  },
] as const;

export function ProductIdentityHub({ standalone = false }: { standalone?: boolean }) {
  const [copiedHex, setCopiedHex] = useState("");
  const [svgFilter, setSvgFilter] = useState<string>("all");
  const [lightboxBoard, setLightboxBoard] = useState<{ code: string; title: string; subtitle: string; src: string; filename: string } | null>(null);
  const [cutPlateIdx, setCutPlateIdx] = useState(0);
  const [paperIdx, setPaperIdx] = useState(0);
  const [stockIdx, setStockIdx] = useState(0);
  const [tileZoom, setTileZoom] = useState(220);

  const [deptIdx, setDeptIdx] = useState(0);
  const [customCut, setCustomCut] = useState<string>(DEPARTMENT_LABELS[0].cut);
  const [customWeight, setCustomWeight] = useState<string>(DEPARTMENT_LABELS[0].weight);
  const [customTotal, setCustomTotal] = useState<string>(DEPARTMENT_LABELS[0].total);

  const activePaper = PAPER_PATTERNS[paperIdx];
  const activeStock = PAPER_STOCKS[stockIdx];
  const activeDept = DEPARTMENT_LABELS[deptIdx];

  const totalCuts = useMemo(() => menu.reduce((n, c) => n + c.items.length, 0), []);
  const cutsWithCustomPhoto = useMemo(
    () => menu.reduce((n, c) => n + c.items.filter((i) => Boolean(i.photo)).length, 0),
    [],
  );

  function copyColor(hex: string) {
    navigator.clipboard?.writeText(hex).catch(() => {});
    setCopiedHex(hex);
    window.setTimeout(() => setCopiedHex(""), 1600);
  }

  function pickDept(idx: number) {
    setDeptIdx(idx);
    setCustomCut(DEPARTMENT_LABELS[idx].cut);
    setCustomWeight(DEPARTMENT_LABELS[idx].weight);
    setCustomTotal(DEPARTMENT_LABELS[idx].total);
  }

  return (
    <div className={standalone ? s.standalonePage : s.embeddedWrap}>
      {/* HERO & QUICK-JUMP DIRECTORY (HOFHERR-STYLE) */}
      <header className={s.heroCard}>
        <div className={s.heroTop}>
          <div>
            {standalone && (
              <Link href="/admin?tab=identity" className={s.backLink}>
                ← Back to Admin Console
              </Link>
            )}
            <p className={s.kicker}>Thuringer Meats · Est. 1973 · Brand &amp; Packaging System</p>
            <h1 className={standalone ? "display-l" : s.hubTitle}>Product Identity &amp; Print Hub</h1>
            <p className={s.lead}>
              Unified visual identity, Victorian wood-engraving packaging rolls, counter scale stickers, custom rubber
              stamps, primal cut charts, delivery van livery, and counter photography audit for {shop.street},{" "}
              {shop.city}.
            </p>
          </div>
          <div className={s.heroBtns}>
            <Link href="/engravings" className={s.ghostBtn}>Engraving Studio →</Link>
            <Link href="/design-system" className={s.ghostBtn}>Design System →</Link>
            {!standalone && (
              <Link href="/product-identity" className="tm-btn tm-btn-primary">
                Full-Screen Hub ↗
              </Link>
            )}
          </div>
        </div>

        <nav className={s.heroNavGrid} aria-label="Product identity sections">
          <div className={s.navGroup}>
            <span className={s.navGroupTitle}>Brand &amp; Tokens</span>
            <a href="#id-packaging-boards"><span>★</span> Studio Packaging Boards (01–04)</a>
            <a href="#id-svg-kit"><span>SVG</span> Print-Ready Vector Kit ({VECTOR_SVG_KIT.length})</a>
            <a href="#id-tokens"><span>00</span> Color, Print &amp; Type Tokens</a>
            <a href="#id-digital"><span>07</span> Website, OG &amp; Digital Kit</a>
          </div>
          <div className={s.navGroup}>
            <span className={s.navGroupTitle}>Counter &amp; Packaging</span>
            <a href="#id-wrapping"><span>01</span> Butcher Wrapping Paper</a>
            <a href="#id-stickers"><span>02</span> Counter Scale Labels &amp; Seals</a>
            <a href="#id-stamps"><span>03</span> Custom Rubber Ink Stamps</a>
          </div>
          <div className={s.navGroup}>
            <span className={s.navGroupTitle}>Shop &amp; Collateral</span>
            <a href="#id-cutchart"><span>04</span> Primal Animal Cut Chart</a>
            <a href="#id-spots"><span>05</span> Wood-Engraved Spot Art</a>
            <a href="#id-collateral"><span>06</span> Storefront, Van &amp; Gifting</a>
          </div>
          <div className={s.navGroup}>
            <span className={s.navGroupTitle}>Production &amp; Social</span>
            <a href="#id-production-social"><span>09</span> Production Dielines &amp; Social</a>
            <a href="#id-catalog"><span>08</span> Counter Photography Audit</a>
            <Link href="/admin?tab=print" className={s.navPrimary}><span>PDF</span> Print &amp; Sizes Masters ↗</Link>
            <Link href="/admin?tab=seo" className={s.navPrimary}><span>SEO</span> Google Knowledge Panel ↗</Link>
          </div>
        </nav>
      </header>

      {/* ★ STUDIO PACKAGING BOARDS SHOWCASE (BOARDS 01–04) */}
      <section id="id-packaging-boards" className={s.board}>
        <div className={s.boardHead}>
          <h2>★ Thuringer Meats Packaging System Boards (01 – 04)</h2>
          <p>
            Photorealistic packaging direction combining Thuringer Meats&apos; signature Midnight Navy, Antique Gold,
            Thuringia Crimson, and unbleached kraft stock with 19th-century Victorian wood-engraved livestock &amp;
            butcher-tool illustrations. Click any board to inspect full-screen.
          </p>
        </div>

        <div className={s.studioBoardGrid}>
          {PACKAGING_BOARDS.map((b) => (
            <figure key={b.code} className={s.studioBoardCard}>
              <button
                type="button"
                className={s.studioBoardImgBtn}
                onClick={() => setLightboxBoard(b)}
                aria-label={`Inspect ${b.code} · ${b.title}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={b.src} alt={`${b.code} — ${b.title}`} />
              </button>
              <figcaption className={s.studioBoardCap}>
                <div>
                  <span className={s.studioBoardCode}>{b.code} · {b.title.toUpperCase()}</span>
                  <p>{b.subtitle}</p>
                </div>
                <div className={s.studioBoardBtns}>
                  <button type="button" className={s.ghostBtn} onClick={() => setLightboxBoard(b)}>
                    Zoom
                  </button>
                  <a href={b.src} download={b.filename} className={s.ghostBtn}>
                    ⬇ Save
                  </a>
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* SVG / PRINT-READY VECTOR PRODUCTION KIT (ALL 21 REAL-WORLD FILES) */}
      <section id="id-svg-kit" className={s.board}>
        <div className={s.heroTop}>
          <div className={s.boardHead}>
            <h2>SVG / Print-Ready Vector Production Kit ({VECTOR_SVG_KIT.length} True `.SVG` Masters)</h2>
            <p>
              Every single item shown in Boards 01–16 (all packaging pieces + all 12 animal &amp; counter product
              guides) is vectorized with <code>potrace</code> Bezier paths (zero raster JPEGs inside), set in Thuringer
              Meats&apos; exact Pantone spot colors, and ready for print vendors.
            </p>
          </div>
          <a
            href="/identity/thuringer-meats-vector-svg-kit.zip"
            download="thuringer-meats-vector-svg-kit.zip"
            className="tm-btn tm-btn-primary"
          >
            ⬇ Download All {VECTOR_SVG_KIT.length} SVGs (.ZIP)
          </a>
        </div>

        <div className={s.pillRow}>
          {[
            { id: "all", label: `All Masters (${VECTOR_SVG_KIT.length})` },
            { id: "BOARD 01", label: "Board 01 · Wrap Paper" },
            { id: "BOARD 02", label: "Board 02 · Stamps" },
            { id: "BOARD 03", label: "Board 03 · Bag, Labels & Stickers" },
            { id: "BOARD 04", label: "Board 04 · Sleeve, Rub, Deli & Wax" },
            { id: "CUTS", label: "Boards 05–16 · All 12 Animal & Product Guides" },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              className={s.pillBtn}
              data-active={svgFilter === f.id || undefined}
              onClick={() => setSvgFilter(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className={s.svgKitGrid}>
          {VECTOR_SVG_KIT.filter((item) => {
            if (svgFilter === "all") return true;
            if (svgFilter === "CUTS") return item.id.startsWith("cut-");
            return item.board.includes(svgFilter);
          }).map((item) => {
            const filename = item.src.split("/").pop() || `${item.id}.svg`;
            return (
              <article key={item.id} className={s.svgKitCard}>
                <button
                  type="button"
                  className={s.svgPreviewStage}
                  data-bg={item.bg}
                  onClick={() =>
                    setLightboxBoard({
                      code: `${item.board} · VECTOR SVG`,
                      title: item.name,
                      subtitle: `${item.spec} — Vendor: ${item.vendor}`,
                      src: item.src,
                      filename,
                    })
                  }
                  aria-label={`Inspect ${item.name} SVG`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={item.src} alt={`${item.name} vector master`} />
                </button>
                <div className={s.svgKitBody}>
                  <div className={s.svgKitTop}>
                    <span className={s.svgBoardTag}>{item.board}</span>
                    <span className={s.svgBadge}>.SVG VECTOR</span>
                  </div>
                  <strong>{item.name}</strong>
                  <p className={s.svgSpec}>{item.spec}</p>
                  <p className={s.svgVendor}>Print via: {item.vendor}</p>
                  <div className={s.svgKitActions}>
                    <a href={item.src} target="_blank" rel="noreferrer" className={s.ghostBtn}>
                      Open SVG ↗
                    </a>
                    <a href={item.src} download={filename} className={s.ghostBtn}>
                      ⬇ Download .SVG
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* 00 / OFFICIAL BRAND COLOR, PRINT & TYPOGRAPHY TOKENS */}
      <section id="id-tokens" className={s.board}>
        <div className={s.boardHead}>
          <h2>00 / Brand, Print &amp; Site Theme Tokens</h2>
          <p>Click any swatch to copy its HEX value. Print collateral uses Pantone spot inks on 40# oatmeal/kraft stock.</p>
        </div>
        <div className={s.swatchGrid}>
          {BRAND_TOKENS.map((t) => (
            <button
              key={t.hex}
              type="button"
              className={s.swatchCard}
              onClick={() => copyColor(t.hex)}
            >
              <span className={s.swatchColor} style={{ background: t.hex }} />
              <span className={s.swatchBody}>
                <strong>{t.name}</strong>
                <code>{copiedHex === t.hex ? "✓ Copied!" : `${t.hex} · ${t.pantone}`}</code>
                <small>{t.usage}</small>
              </span>
            </button>
          ))}
        </div>
        <div className={s.typeStrip}>
          <div>
            <span className={s.typeTag}>Display &amp; Counter Stamp · Thuringer Slab</span>
            <p className={s.typeSampleSlab}>THURINGER MEATS · EST. 1973 · ARLINGTON HEIGHTS</p>
          </div>
          <div>
            <span className={s.typeTag}>Editorial Headlines · Playfair Display</span>
            <p className={s.typeSampleSerif}>Hand-cut prime steaks &amp; homemade sausages.</p>
          </div>
          <div>
            <span className={s.typeTag}>UI &amp; Weight Labels · Raleway</span>
            <p className={s.typeSampleSans}>624 Arthur Ave · Mon–Fri 9am–5pm · Sat 9am–4pm · (847) 253-4111</p>
          </div>
        </div>
      </section>

      {/* 01 / CUSTOM BUTCHER WRAPPING PAPER STUDIO */}
      <section id="id-wrapping" className={s.board}>
        <div className={s.boardHead}>
          <h2>01 / Custom Butcher Wrapping Paper · 12 Vector Colorways</h2>
          <p>
            Seamless Victorian wood-engraved repeat tile (steer, hog, rooster, linked sausages, crossed cleaver,
            butcher scales &amp; 1973 stamp lockups) recolored live across 12 print colorways. Click any swatch to
            preview, copy spot HEX codes, or download print-ready <code>.SVG</code> &amp; 2400px <code>.JPG</code>{" "}
            masters.
          </p>
        </div>

        <WrappingPaperStudio />

        <div className={s.boardHead} style={{ marginTop: 18 }}>
          <h3>Additional Engraved Paper Rolls &amp; Substrate Texture Preview</h3>
          <p>
            Test specialty single-subject rolls (House Mixed, Sausage &amp; Herbs, Butcher Tools, Oatmeal Substrate)
            over 40# FDA wet-strength stock.
          </p>
        </div>

        <div className={s.paperControls}>
          <div className={s.pillRow}>
            {PAPER_PATTERNS.map((p, idx) => (
              <button
                key={p.id}
                type="button"
                className={s.pillBtn}
                data-active={idx === paperIdx || undefined}
                onClick={() => setPaperIdx(idx)}
              >
                {p.name}
              </button>
            ))}
          </div>
          <div className={s.stockRow}>
            {PAPER_STOCKS.map((st, idx) => (
              <button
                key={st.id}
                type="button"
                className={s.stockChip}
                data-active={idx === stockIdx || undefined}
                onClick={() => setStockIdx(idx)}
              >
                <i style={{ background: st.bg }} />
                <span>{st.name}</span>
              </button>
            ))}
          </div>
        </div>

        <div className={s.paperStage} style={{ backgroundColor: activeStock.bg }}>
          <div
            className={s.paperTileLayer}
            style={{
              backgroundImage: `url(${activePaper.src})`,
              backgroundSize: `${tileZoom}px`,
              mixBlendMode: activeStock.blend,
              filter: activeStock.filter,
            }}
          />
          <div className={s.paperRibbon}>
            <span>{activePaper.name} · {activeStock.name}</span>
            <span>{activePaper.spec}</span>
          </div>
        </div>

        <div className={s.paperFoot}>
          <label className={s.sliderLabel}>
            <span>Tile Repeat Scale: {tileZoom}px</span>
            <input
              type="range"
              min={140}
              max={360}
              step={10}
              value={tileZoom}
              onChange={(e) => setTileZoom(Number(e.target.value))}
            />
          </label>
          <div className={s.heroBtns}>
            <a href={activePaper.src} target="_blank" rel="noreferrer" className={s.ghostBtn}>
              Open High-Res Tile ↗
            </a>
            <a href={activePaper.src} download={`thuringer-wrap-${activePaper.id}.jpg`} className="tm-btn tm-btn-primary">
              ⬇ Download Print Master
            </a>
          </div>
        </div>
      </section>

      {/* 02 / DIE-CUT STICKERS & COUNTER SCALE LABELS */}
      <section id="id-stickers" className={s.board}>
        <div className={s.boardHead}>
          <h2>02 / Die-Cut Stickers &amp; Counter Scale Labels</h2>
          <p>
            Test real butcher counter cuts on our 3&quot; × 2&quot; wood-engraved thermal scale label and 2&quot; circular parcel seal.
          </p>
        </div>

        <div className={s.pillRow}>
          {DEPARTMENT_LABELS.map((d, idx) => (
            <button
              key={d.id}
              type="button"
              className={s.pillBtn}
              data-active={idx === deptIdx || undefined}
              onClick={() => pickDept(idx)}
            >
              {d.dept}
            </button>
          ))}
        </div>

        <div className={s.stickerGrid}>
          {/* Live 3x2 Counter Scale Label Mockup */}
          <div className={s.labelStage}>
            <div className={s.scaleLabel}>
              <div className={s.scaleLabelTop}>
                <span>THURINGER MEATS</span>
                <span>EST. 1973 · ARLINGTON HEIGHTS, IL</span>
              </div>
              <div className={s.scaleLabelMid}>
                <div className={s.scaleLabelArt}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/engravings/label-steer.jpg" alt="Engraved steer label" />
                </div>
                <div className={s.scaleLabelInfo}>
                  <em>{activeDept.dept}</em>
                  <strong>{customCut}</strong>
                  <p>{activeDept.note}</p>
                </div>
              </div>
              <div className={s.scaleLabelBottom}>
                <div><small>NET WT</small><strong>{customWeight}</strong></div>
                <div><small>RATE</small><strong>{activeDept.priceLb}</strong></div>
                <div><small>TOTAL PRICE</small><strong>{customTotal}</strong></div>
              </div>
            </div>

            <div className={s.sealPair}>
              <div className={s.roundSealMock}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/engravings/seal-hog.jpg" alt='2" Round Berkshire Hog Seal' />
              </div>
              <div className={s.sealSpecs}>
                <strong>2&quot; Round Butcher Seal</strong>
                <p>Die-cut circle · Oatmeal matte adhesive stock · Used to seal folded butcher paper &amp; gift parcels.</p>
                <a href="/engravings/seal-hog.jpg" download="thuringer-round-seal.jpg" className={s.inlineLink}>
                  Download Master →
                </a>
              </div>
            </div>
          </div>

          {/* Live Label Editor */}
          <div className={s.labelEditor}>
            <h3>Live Thermal Label Customizer</h3>
            <label className={s.field}>
              <span>Cut Name</span>
              <input className={s.input} value={customCut} onChange={(e) => setCustomCut(e.target.value)} />
            </label>
            <div className={s.twoCol}>
              <label className={s.field}>
                <span>Net Weight</span>
                <input className={s.input} value={customWeight} onChange={(e) => setCustomWeight(e.target.value)} />
              </label>
              <label className={s.field}>
                <span>Total Price</span>
                <input className={s.input} value={customTotal} onChange={(e) => setCustomTotal(e.target.value)} />
              </label>
            </div>
            <div className={s.specBox}>
              <strong>Printer Specification</strong>
              <p>3.0&quot; × 2.0&quot; direct thermal label · 300 DPI · Compatible with Hobart &amp; Bizerba butcher scales.</p>
            </div>
          </div>
        </div>
      </section>

      {/* 03 / TURNED-WOOD & BRASS RUBBER STAMPS */}
      <section id="id-stamps" className={s.board}>
        <div className={s.boardHead}>
          <h2>03 / Turned-Wood &amp; Brass Rubber Stamps</h2>
          <p>
            Kraft takeaway bags, holiday roast boxes, and butcher parcels receive a hand-pressed rubber stamp at
            checkout. The natural unbleached kraft fiber breaks up the crimson &amp; navy ink just enough to echo our
            19th-century Victorian wood-engraving aesthetic.
          </p>
        </div>

        <RubberStampStudio onZoomBoard={() => setLightboxBoard(PACKAGING_BOARDS[1])} />
      </section>

      {/* 04 / PRIMAL & WHOLE-ANIMAL CUT CHARTS (ALL 12 GUIDES) */}
      <section id="id-cutchart" className={s.board}>
        <div className={s.boardHead}>
          <h2>04 / Engraved Butcher&apos;s Guide to Cuts &amp; Counter Products — All 12 Guides (Boards 05 – 16)</h2>
          <p>
            Complete 19th-century Victorian wood-engraved guide series covering every animal and product department at
            Thuringer Meats (Beef, Pork, Lamb, Veal, Bison, Chicken, Turkey, Duck, Seafood, Sausages &amp; Smokehouse,
            Deli &amp; Salads, and Burgers &amp; Dinners) — each available as a poster JPG and a scalable 100% vector{" "}
            <code>.SVG</code> master, also featured on{" "}
            <Link href="/cut-guide" className={s.inlineLink}>Cut Guide →</Link>
          </p>
        </div>

        <div className={s.pillRow}>
          {CUT_CHART_PLATES.map((plate, idx) => (
            <button
              key={plate.id}
              type="button"
              className={s.pillBtn}
              data-active={idx === cutPlateIdx || undefined}
              onClick={() => setCutPlateIdx(idx)}
            >
              {plate.label}
            </button>
          ))}
        </div>

        <div className={s.cutChartGrid}>
          <div className={s.cutChartFrame}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={CUT_CHART_PLATES[cutPlateIdx].src} alt={CUT_CHART_PLATES[cutPlateIdx].alt} />
            <p className={s.cutChartCaption}>{CUT_CHART_PLATES[cutPlateIdx].caption}</p>
          </div>
          <div className={s.primalList}>
            {CUT_CHART_PLATES[cutPlateIdx].cuts.map((cut) => (
              <div key={cut.name} className={s.primalCard}>
                <strong>{cut.name}</strong>
                <p>{cut.use}</p>
                <code>Target Temp: {cut.temp}</code>
              </div>
            ))}
            <div className={s.heroBtns}>
              <a
                href={CUT_CHART_PLATES[cutPlateIdx].svgSrc}
                download={CUT_CHART_PLATES[cutPlateIdx].svgSrc.split("/").pop()}
                className="tm-btn tm-btn-primary"
              >
                ⬇ Download Vector .SVG
              </a>
              <a
                href={CUT_CHART_PLATES[cutPlateIdx].src}
                download={CUT_CHART_PLATES[cutPlateIdx].filename}
                className={s.ghostBtn}
              >
                ⬇ JPG Plate
              </a>
              <button
                type="button"
                className={s.ghostBtn}
                onClick={() =>
                  setLightboxBoard({
                    code: CUT_CHART_PLATES[cutPlateIdx].board,
                    title: `${CUT_CHART_PLATES[cutPlateIdx].label} Cuts Specimen Plate`,
                    subtitle: CUT_CHART_PLATES[cutPlateIdx].caption,
                    src: CUT_CHART_PLATES[cutPlateIdx].src,
                    filename: CUT_CHART_PLATES[cutPlateIdx].filename,
                  })
                }
              >
                Zoom ↗
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 05 / WOOD-ENGRAVED SPOT ART & PARCEL WATERMARKS */}
      <section id="id-spots" className={s.board}>
        <div className={s.boardHead}>
          <h2>05 / Engraved Packaging &amp; Spot Art Library</h2>
          <p>Two-tone black ink on aged oatmeal cream plates used across labels, recipe cards, empty states, and sleeves.</p>
        </div>
        <div className={s.spotGrid}>
          {SPOT_ENGRAVINGS.map((sp) => (
            <article key={sp.id} className={s.spotCard}>
              <div className={s.spotImgWrap}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={sp.src} alt={sp.name} />
              </div>
              <div className={s.spotBody}>
                <strong>{sp.name}</strong>
                <p>{sp.use}</p>
                <div className={s.spotLinks}>
                  <a href={sp.src} target="_blank" rel="noreferrer">Open</a>
                  <a href={sp.src} download={`thuringer-${sp.id}.jpg`}>Download</a>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 06 / STOREFRONT, DELIVERY VAN & GIFTING COLLATERAL */}
      <section id="id-collateral" className={s.board}>
        <div className={s.boardHead}>
          <h2>06 / Storefront, Delivery Van Livery &amp; Gifting</h2>
          <p>Physical brand touchpoints across 624 Arthur Ave and our Mon–Thu refrigerated Northwest Suburbs delivery van.</p>
        </div>
        <div className={s.collateralGrid}>
          <article className={s.collateralCard}>
            <div className={s.collateralMediaVan}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/photos/van-cutout-v2.png" alt="Thuringer Meats refrigerated delivery van" />
            </div>
            <div className={s.collateralBody}>
              <strong>Refrigerated Delivery Van Livery</strong>
              <p>Thermo King chilled fleet wrap featuring Thuringer crest, phone <code>(847) 253-4111</code>, and cut categories.</p>
            </div>
          </article>
          <article className={s.collateralCard}>
            <div className={s.collateralMedia}>
              <Image src="/photos/storefront.jpg" alt="624 Arthur Ave storefront" fill sizes="400px" />
            </div>
            <div className={s.collateralBody}>
              <strong>Arlington Heights Storefront Signage</strong>
              <p>624 Arthur Ave, Arlington Heights, IL 60005 · Serving local families since 1973.</p>
            </div>
          </article>
          <article className={s.collateralCard}>
            <div className={s.collateralMedia}>
              <Image src="/photos/butcher.jpg" alt="Custom butcher counter" fill sizes="400px" />
            </div>
            <div className={s.collateralBody}>
              <strong>Full-Service Butcher Counter</strong>
              <p>Custom trimming, tying, frenched rib roasts, and counter weighing in person.</p>
            </div>
          </article>
        </div>
      </section>

      {/* 07 / WEBSITE, SOCIAL & DIGITAL IDENTITY KIT */}
      <section id="id-digital" className={s.board}>
        <div className={s.boardHead}>
          <h2>07 / Website, OpenGraph &amp; App Identity</h2>
          <p>Browser tab favicon, social link preview card, and digital brand lockups synced to <code>app/layout.tsx</code>.</p>
        </div>
        <div className={s.digitalGrid}>
          <div className={s.ogCard}>
            <div className={s.ogBanner}>
              <div className={s.ogWordmark}>
                <span>THURINGER</span>
                <small>— MEATS —</small>
                <em>BUTCHERS SINCE 1973</em>
              </div>
              <p>Hand-Cut USDA Prime Steaks · Homemade Sausages · Mon–Thu Local Delivery</p>
            </div>
            <div className={s.ogFoot}>
              <span>thuringermeats.com</span>
              <strong>Thuringer Meats | Arlington Heights Craft Butcher Since 1973</strong>
              <small>624 Arthur Ave, Arlington Heights, IL 60005 · (847) 253-4111</small>
            </div>
          </div>

          <div className={s.iconShowcase}>
            <div className={s.appIconTile}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={logo.icon} alt="Thuringer Meats gold app icon" />
              <span>Favicon &amp; App Mark</span>
            </div>
            <div className={s.digitalChecklist}>
              <strong>Active Digital Assets</strong>
              <ul>
                <li>✓ Gold Crest Favicon (<code>{logo.icon}</code>)</li>
                <li>✓ Live OpenGraph &amp; Twitter Cards (editable in <code>/admin?tab=seo</code>)</li>
                <li>✓ 5-Node Schema.org <code>@graph</code> JSON-LD</li>
                <li>✓ 14 Individual Raw Butcher-Counter Steak Photos</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 08 / COUNTER PRODUCT PHOTOGRAPHY COVERAGE AUDIT */}
      <section id="id-catalog" className={s.board}>
        <div className={s.boardHead}>
          <h2>08 / Counter Product Photography Coverage</h2>
          <p>
            Live audit of all <strong>{totalCuts} cuts</strong> across <strong>{menu.length} counter sections</strong>{" "}
            ({cutsWithCustomPhoto} cuts with dedicated individual photography).
          </p>
        </div>

        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead>
              <tr>
                <th>Category</th>
                <th>Unit</th>
                <th>Cuts</th>
                <th>Individual Photos</th>
                <th>Default Category Photo</th>
              </tr>
            </thead>
            <tbody>
              {menu.map((cat) => {
                const customCount = cat.items.filter((i) => Boolean(i.photo)).length;
                return (
                  <tr key={cat.id}>
                    <td><strong className={s.goldText}>{cat.name}</strong></td>
                    <td style={{ textTransform: "uppercase" }}>{cat.unit}</td>
                    <td>{cat.items.length}</td>
                    <td>
                      <span
                        className={s.covPill}
                        data-tone={customCount === cat.items.length ? "green" : customCount > 0 ? "gold" : "muted"}
                      >
                        {customCount} / {cat.items.length}
                      </span>
                    </td>
                    <td><code>{cat.photo}</code></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* 09 / PRE-PRESS PRODUCTION DIELINES & SOCIAL MEDIA TEMPLATES */}
      <ProductionAndSocialHub onInspect={(item) => setLightboxBoard(item)} />

      {lightboxBoard && (
        <div
          className={s.lightboxOverlay}
          role="dialog"
          aria-modal="true"
          aria-label={`${lightboxBoard.code} ${lightboxBoard.title}`}
          onClick={() => setLightboxBoard(null)}
        >
          <div className={s.lightboxCard} onClick={(e) => e.stopPropagation()}>
            <div className={s.lightboxTop}>
              <div>
                <span className={s.studioBoardCode}>{lightboxBoard.code} · {lightboxBoard.title.toUpperCase()}</span>
                <p>{lightboxBoard.subtitle}</p>
              </div>
              <div className={s.heroBtns}>
                <a href={lightboxBoard.src} download={lightboxBoard.filename} className="tm-btn tm-btn-primary">
                  ⬇ Download High-Res
                </a>
                <button type="button" className={s.ghostBtn} onClick={() => setLightboxBoard(null)}>
                  Close ×
                </button>
              </div>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={lightboxBoard.src} alt={lightboxBoard.title} className={s.lightboxImg} />
          </div>
        </div>
      )}
    </div>
  );
}
