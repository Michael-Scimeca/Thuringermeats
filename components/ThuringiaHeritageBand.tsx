import Image from "next/image";
import Link from "next/link";
import s from "./ThuringiaHeritageBand.module.css";

const GERMAN_SPECIALTIES = [
  { label: "Smoked Thuringer", href: "/order#sausages" },
  { label: "Knackwurst", href: "/order#sausages" },
  { label: "Black Forest Bratwurst", href: "/order#sausages" },
  { label: "Kassler Smoked Pork Chops", href: "/order#smoked" },
  { label: "Landjaeger Salami Sticks", href: "/order#smoked" },
  { label: "Beef Rouladen", href: "/order#dinners" },
  { label: "Braunschweiger", href: "/order#deli" },
  { label: "German Potato Salad", href: "/order#salads" },
  { label: "Red Cabbage & Sauerkraut", href: "/order#sides" },
];

export function ThuringiaHeritageBand() {
  return (
    <section className={`tm-heritage-only ${s.band}`} aria-labelledby="thuringia-heritage-heading">
      <div className={s.starRule} aria-hidden="true">
        <span>✦ ✦ ✦ ✦</span>
        <em>FREISTAAT THÜRINGEN · DAS GRÜNE HERZ DEUTSCHLANDS</em>
        <span>✦ ✦ ✦ ✦</span>
      </div>

      <div className={s.card}>
        <div className={s.watermark} aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/engravings/spot-sausages.jpg" alt="" />
        </div>

        <div className={s.content}>
          <div className={s.badgeRow}>
            <span className={s.waxSeal}>MEISTERQUALITÄT · EST. 1973</span>
            <span className={s.pinePill}>THÜRINGEN METZGEREI TRADITION</span>
          </div>

          <h2 id="thuringia-heritage-heading" className="display-l">
            Rooted in Thuringia&apos;s 600-year butcher craft
          </h2>

          <p className={s.lead}>
            Known as <em>&ldquo;The Green Heart of Germany,&rdquo;</em> <strong>Thuringia (Thüringen)</strong> is the
            historic birthplace of German sausage-making — famed since the 1400s for marjoram-and-caraway{" "}
            <em>Thüringer Bratwurst</em> and hardwood-smoked <em>Thuringer</em>. We brought that exact old-world{" "}
            <em>Metzgerei</em> standard to Arlington Heights in 1973.
          </p>

          <div className={s.specialtyWrap}>
            <span className={s.specialtyLabel}>Hausgemacht · House German Specialties</span>
            <div className={s.chips}>
              {GERMAN_SPECIALTIES.map((item) => (
                <Link key={item.label} href={item.href} className={s.chip}>
                  {item.label} →
                </Link>
              ))}
            </div>
          </div>
        </div>

        <div className={s.photoWrap}>
          <Image
            src="/photos/sausages.jpg"
            alt="Housemade Thuringer sausages and German bratwurst"
            fill
            sizes="(max-width: 900px) 100vw, 420px"
          />
          <span className={s.photoCaption}>WURSTWAREN · SMALL-BATCH IN HOUSE</span>
        </div>
      </div>
    </section>
  );
}

