"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { addToCart } from "@/lib/cart";
import { flyToCart } from "@/lib/fly-to-cart";
import { shop } from "@/lib/site";
import c from "./cut-guide.module.css";

const PORTION_GUIDES = [
  {
    id: "prime-rib",
    label: "Bone-In Prime Rib Roast",
    perPerson: 1.0,
    unitLabel: "lb (bone-in)",
    note: "Plan ~1 lb per person bone-in (about 1 rib for every 2 guests) for generous slices and leftovers.",
    orderItem: { id: "roasts-prime-rib-roast", name: "Prime Rib Roast", unit: "lb" as const, photo: "/photos/roasts.jpg" },
  },
  {
    id: "boneless-roast",
    label: "Boneless Beef Tenderloin / Roast",
    perPerson: 0.5,
    unitLabel: "lb (boneless)",
    note: "Boneless roasts yield almost 100% edible weight — ½ lb per adult is right on target.",
    orderItem: { id: "roasts-filet-beef-tenderloin", name: "Filet (Beef Tenderloin)", unit: "lb" as const, photo: "/photos/steaks/filet-mignon.jpg" },
  },
  {
    id: "steaks",
    label: "Hand-Cut Steaks (Ribeye / Strip / Filet)",
    perPerson: 1,
    unitLabel: "steaks",
    note: "Order 1 steak per guest (1.25–1.5 in thick). For giant Porterhouses or Cowboy Ribeyes, 1 steak easily feeds 2.",
    orderItem: { id: "steaks-ribeye-delmonico-spencer", name: "Ribeye (Delmonico/Spencer)", unit: "each" as const, photo: "/photos/steaks/ribeye.jpg" },
  },
  {
    id: "sausages",
    label: "Homemade Bratwurst & Sausages",
    perPerson: 0.5,
    unitLabel: "lb (~2 links/person)",
    note: "About 4 links per pound — plan ½ lb (2 links) per person if grilling sausages as the main.",
    orderItem: { id: "sausages-sheboygan-style-brats", name: "Sheboygan-Style Brats", unit: "lb" as const, photo: "/photos/sausages.jpg" },
  },
  {
    id: "pulled-pork",
    label: "Pork Shoulder (Boston Butt)",
    perPerson: 0.65,
    unitLabel: "lb (raw weight)",
    note: "Pork shoulder cooks down ~35% during smoking/braising — plan ⅔ lb raw per guest for pulled pork sandwiches.",
    orderItem: { id: "pork-pork-shoulders-boston-butt", name: "Pork Shoulders (Boston Butt)", unit: "lb" as const, photo: "/photos/pork.jpg" },
  },
];

const TEMPS = [
  { cut: "Rare Beef Steak / Prime Rib", pull: "120°F", rest: "125°F" },
  { cut: "Medium-Rare Beef (Butcher Recommended)", pull: "128–130°F", rest: "135°F" },
  { cut: "Medium Beef", pull: "138°F", rest: "145°F" },
  { cut: "Pork Chops & Pork Loin Roast", pull: "140°F", rest: "145°F" },
  { cut: "Fresh Sausages & Bratwurst", pull: "160°F", rest: "160°F" },
  { cut: "Poultry (Chicken & Turkey Breast)", pull: "160°F", rest: "165°F" },
  { cut: "Brisket & Pork Shoulder (Pull-Apart)", pull: "200–205°F", rest: "Rest 1 hr" },
];

const ANIMAL_CHARTS = [
  {
    id: "beef",
    label: "Beef",
    src: "/identity/board-07-cut-chart-beef.jpg",
    alt: "Thuringer Meats Victorian wood-engraved Butcher's Guide to Beef Cuts",
    notes: [
      ["Rib & Prime Rib", "Bone-in cowboy ribeyes, Delmonico steaks, and holiday standing rib roasts."],
      ["Short Loin & Tenderloin", "Hand-trimmed Filet Mignon, NY Strip, T-Bone, and Porterhouse cut to your exact inch."],
      ["Chuck & Brisket", "Richly marbled pot roasts, fresh burger grind, and first-cut or packer brisket."],
      ["Plate & Flank", "Trimmed or marinated skirt steaks, flank (bavette), and tender hanger steaks."],
    ],
  },
  {
    id: "pork",
    label: "Pork",
    src: "/identity/board-05-cut-chart-pork.jpg",
    alt: "Thuringer Meats Victorian wood-engraved Butcher's Guide to Pork Cuts",
    notes: [
      ["Shoulder / Boston Butt", "Rich marbling — ideal for pulled pork, house Thuringer & bratwurst grind, and slow braising."],
      ["Center Loin & Tenderloin", "Lean, tender double-cut chops, crown roasts, and pork tenderloin."],
      ["Belly & Spare Ribs", "Our in-house applewood smoked slab bacon, St. Louis ribs, and baby back ribs."],
      ["Leg / Fresh Ham & Hock", "Holiday roasting hams, smoked spiral hams, and traditional German ham hocks."],
    ],
  },
  {
    id: "lamb",
    label: "Lamb",
    src: "/identity/board-06-cut-chart-lamb.jpg",
    alt: "Thuringer Meats Victorian wood-engraved Butcher's Guide to Lamb Cuts",
    notes: [
      ["Rack of Lamb", "Frenched 8-rib centerpiece cut — sear and roast to 130°F medium-rare."],
      ["Loin Chops", "Tender mini T-bones cut thick to order for fast cast-iron or grill searing."],
      ["Leg of Lamb", "Boneless butterflied or bone-in holiday roasts tied with herbs."],
      ["Shoulder & Shank", "Meaty shanks and shoulder roasts built for slow braising."],
    ],
  },
  {
    id: "chicken",
    label: "Chicken",
    src: "/identity/board-08-cut-chart-chicken.jpg",
    alt: "Thuringer Meats Victorian wood-engraved Butcher's Guide to Chicken Cuts",
    notes: [
      ["Breasts & Stuffed Breasts", "All-natural boneless/bone-in breasts, 10 marinated flavors, and 4 house-stuffed options."],
      ["Whole Fryers & Capons", "Free-range whole birds, capons, and Cornish hens trimmed ready for the pan."],
      ["Leg Quarters & Thighs", "Flavorful dark meat for sheet-pan roasting or charcoal grilling."],
      ["Chicken Wings", "Cut fresh for Super Bowl oven-baking, grilling, or smoking."],
    ],
  },
  {
    id: "turkey",
    label: "Turkey",
    src: "/identity/board-09-cut-chart-turkey.jpg",
    alt: "Thuringer Meats Victorian wood-engraved Butcher's Guide to Turkey Cuts",
    notes: [
      ["Roasting Turkeys", "Fresh holiday turkeys — plan 1.5 lb per guest (smallest ~12 lb serves 8)."],
      ["Turkey Breast & London Broil", "Seasoned boneless breast and house-roasted deli turkey."],
      ["Smoked Turkey", "Seasonal hardwood-smoked whole birds and breasts from our own smoker."],
      ["Boneless Turduckens", "Our famous deboned turkey, duck, and chicken layered holiday roast."],
    ],
  },
  {
    id: "duck",
    label: "Duck",
    src: "/identity/board-10-cut-chart-duck.jpg",
    alt: "Thuringer Meats Victorian wood-engraved Butcher's Guide to Duck Cuts",
    notes: [
      ["Boneless Duck Breast", "Score the skin in a cross-hatch and render slowly skin-side down to 130°F."],
      ["Whole Duck", "Rich holiday centerpiece bird — prick skin well before roasting."],
      ["Duck Legs & Confit", "Slow-braised or cured and poached in duck fat until crisp."],
      ["Smoked Duck & Duck Fat", "Ready-to-slice smoked breast and golden rendered duck fat for potatoes."],
    ],
  },
  {
    id: "seafood",
    label: "Seafood",
    src: "/identity/board-11-cut-chart-seafood.jpg",
    alt: "Thuringer Meats Victorian wood-engraved Butcher's Guide to Seafood",
    notes: [
      ["Salmon & Smoked Salmon", "Center-cut Atlantic salmon fillets and our in-house hardwood-smoked salmon."],
      ["Ahi Tuna & Swordfish", "Thick meaty steaks for hot searing alongside your beef cuts."],
      ["Lobster Tails & King Crab", "Classic surf-and-turf pairings for Filet Mignon and Prime Rib dinners."],
      ["Shrimp, Scallops & Tilapia", "Raw or cooked jumbo shrimp, sea scallops, and 5 crusted tilapia flavors."],
    ],
  },
  {
    id: "veal",
    label: "Veal",
    src: "/identity/board-12-cut-chart-veal.jpg",
    alt: "Thuringer Meats Victorian wood-engraved Butcher's Guide to Veal Cuts",
    notes: [
      ["Veal Rib & Loin Chops", "Thick hand-cut chops seared in butter, garlic, and sage to 135–145°F."],
      ["Veal Cutlets & Roast", "Pounded cutlets for Wiener schnitzel or scaloppine, plus tied shoulder roasts."],
      ["Osso Buco Shank", "Cross-cut shanks built for slow braising until fork-tender."],
      ["Veal Brats & Loaf", "Traditional German veal bratwurst, veal patties, and raw veal loaf."],
    ],
  },
  {
    id: "bison",
    label: "Bison",
    src: "/identity/board-13-cut-chart-bison.jpg",
    alt: "Thuringer Meats Victorian wood-engraved Butcher's Guide to Bison Cuts",
    notes: [
      ["American Buffalo Burgers", "Lean, flavorful ground bison patties — pull at medium-rare to medium."],
      ["Bison Ribeye & Tenderloin", "Naturally leaner than beef, so sear hot and cook 1–2 minutes less."],
      ["Bison Sirloin", "High-protein weeknight grilling steaks and kabob cubes."],
      ["Bison Brisket", "Low-and-slow braised or wrapped smoke for rich, tender slices."],
    ],
  },
  {
    id: "sausages",
    label: "Sausages & Smoked",
    src: "/identity/board-14-guide-sausages-smokehouse.jpg",
    alt: "Thuringer Meats Victorian wood-engraved Homemade Sausage and Smokehouse Guide",
    notes: [
      ["Smoked Thuringer & Kielbasa", "Our namesake hardwood-smoked Thuringer and smoked Polish sausage."],
      ["Sheboygan & House Brats", "19 homemade varieties from Sheboygan and Veal to Cheddar and Black Forest."],
      ["Kassler Chops & Slab Bacon", "In-house cured and smoked pork chops, Canadian bacon, and thick slab bacon."],
      ["Landjaegers & Beef Jerky", "Traditional German pressed salami sticks plus NY Strip and Cajun jerky."],
    ],
  },
  {
    id: "deli",
    label: "Deli & Salads",
    src: "/identity/board-15-guide-deli-salads.jpg",
    alt: "Thuringer Meats Victorian wood-engraved Deli Meats, Cheese and Homemade Salads Guide",
    notes: [
      ["German Cold Cuts", "German bologna, braunschweiger, liverwurst, hard salami, and summer sausage."],
      ["House Roast Beef & Turkey", "Roasted in-house plus select Boar's Head meats sliced to your thickness."],
      ["Artisanal Deli Cheeses", "Swiss, Baby Swiss, Sharp Cheddar, Provolone, Muenster, and Jalapeño Jack."],
      ["Homemade Daily Salads", "German potato salad, pickled beets, creamy coleslaw, chicken, and tuna salads."],
    ],
  },
  {
    id: "dinners",
    label: "Burgers & Dinners",
    src: "/identity/board-16-guide-burgers-dinners.jpg",
    alt: "Thuringer Meats Victorian wood-engraved Gourmet Burgers, Homemade Dinners and Sides Guide",
    notes: [
      ["Gourmet Butcher Burgers", "Triple Play (brisket/short rib/chuck), skirt steak, Kobe, lamb, and brat burgers."],
      ["Homemade Dinners", "Beef rouladen, stuffed cabbage, meatloaf, beef/chicken pot pies, and lasagna."],
      ["German & Classic Sides", "Cooked sauerkraut, red cabbage, twice-baked potatoes, and mac & cheese."],
      ["Party Appetizers", "Buffalo and Honey BBQ wings, potato pancakes, cocktail ribs, and Italian beef."],
    ],
  },
] as const;

export function CutGuideClient() {
  const [guests, setGuests] = useState(8);
  const [guideId, setGuideId] = useState(PORTION_GUIDES[0].id);
  const [chartAnimal, setChartAnimal] = useState<(typeof ANIMAL_CHARTS)[number]["id"]>("beef");
  const activeAnimal = ANIMAL_CHARTS.find((a) => a.id === chartAnimal) ?? ANIMAL_CHARTS[0];

  const guide = PORTION_GUIDES.find((g) => g.id === guideId) ?? PORTION_GUIDES[0];
  const recommended = Math.max(1, Math.ceil(guests * guide.perPerson * 2) / 2);

  return (
    <div className={c.page}>
      <header className={c.hero}>
        <p className={c.kicker}>Butcher Reference</p>
        <h1 className="display-xl">Cut guide &amp; portion calculator</h1>
        <p className="body-l">
          Not sure how many pounds to order for dinner or a holiday crowd? Use our butcher counter rule of thumb below, or call <a href={shop.tel}>{shop.phone}</a> and we&apos;ll help you size it to the ounce.
        </p>
      </header>

      {/* Interactive Portion Calculator */}
      <section className={c.calcCard} aria-labelledby="calc-heading">
        <div className={c.calcLeft}>
          <p className={c.kicker}>Portion Calculator</p>
          <h2 id="calc-heading" className="display-l">How much should I order?</h2>

          <div className={c.guidePills}>
            {PORTION_GUIDES.map((g) => (
              <button
                key={g.id}
                type="button"
                data-active={g.id === guide.id || undefined}
                onClick={() => setGuideId(g.id)}
              >
                {g.label}
              </button>
            ))}
          </div>

          <label className={c.sliderField}>
            <span>Guests you&apos;re feeding: <strong>{guests} {guests === 1 ? "person" : "people"}</strong></span>
            <input
              type="range"
              min={2}
              max={50}
              step={1}
              value={guests}
              onChange={(e) => setGuests(Number(e.target.value))}
            />
          </label>
        </div>

        <div className={c.calcResult}>
          <span className={c.resKicker}>Butcher recommendation</span>
          <strong className={c.resValue}>
            {recommended} {guide.unitLabel}
          </strong>
          <p className={c.resNote}>{guide.note}</p>
          <div className={c.resActions}>
            <button
              type="button"
              className="tm-btn tm-btn-primary"
              onClick={(e) => {
                const isNew = addToCart({
                  id: guide.orderItem.id,
                  name: guide.orderItem.name,
                  unit: guide.orderItem.unit,
                });
                flyToCart({
                  sourceEl: e.currentTarget,
                  imageSrc: guide.orderItem.photo,
                  arrivingLines: isNew ? 1 : 0,
                });
              }}
            >
              + Add {guide.orderItem.name}
            </button>
            {guests >= 12 && (
              <Link href="/order/complete?big=1" className="tm-btn tm-btn-outline">
                Start a big order →
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Visual Primal Cut Chart */}
      <section className={c.chartSection} aria-labelledby="chart-heading">
        <div className={c.chartText}>
          <p className={c.kicker}>Engraved Butcher&apos;s Guide to Cuts &amp; Counter Products · All 12 Guides</p>
          <h2 id="chart-heading" className="display-l">Know your {activeAnimal.label.toLowerCase()} cuts</h2>
          <p className={c.muted}>
            Because we trim and break down cuts right at our Arlington Heights counter, you can ask for any thickness, tying, butterflying, or frenching in your item note.
          </p>
          <div className={c.guidePills}>
            {ANIMAL_CHARTS.map((a) => (
              <button
                key={a.id}
                type="button"
                data-active={chartAnimal === a.id || undefined}
                onClick={() => setChartAnimal(a.id)}
              >
                {a.label}
              </button>
            ))}
          </div>
          <ul className={c.primalList}>
            {activeAnimal.notes.map(([title, desc]) => (
              <li key={title}><strong>{title}:</strong> {desc}</li>
            ))}
          </ul>
          <Link href="/order" className="tm-btn tm-btn-outline" style={{ alignSelf: "flex-start" }}>
            Browse all 13 counter sections →
          </Link>
        </div>
        <div className={c.chartMedia}>
          <Image
            src={activeAnimal.src}
            alt={activeAnimal.alt}
            width={1200}
            height={900}
          />
        </div>
      </section>

      {/* Internal Temperature Reference */}
      <section className={c.section} aria-labelledby="temps-heading">
        <p className={c.kicker}>At the Grill &amp; Oven</p>
        <h2 id="temps-heading" className="display-l">Butcher temperature chart</h2>
        <div className={c.tableWrap}>
          <table className={c.table}>
            <thead>
              <tr><th>Cut / Doneness</th><th>Pull from heat</th><th>Final after 5–10 min rest</th></tr>
            </thead>
            <tbody>
              {TEMPS.map((t) => (
                <tr key={t.cut}>
                  <td><strong>{t.cut}</strong></td>
                  <td>{t.pull}</td>
                  <td className={c.goldCell}>{t.rest}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
