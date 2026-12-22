import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/Button";
import { HomeLocationMap } from "@/components/HomeLocationMap";
import { ThuringiaHeritageBand } from "@/components/ThuringiaHeritageBand";
import { TodayHours, UntilHolidaysEnd } from "@/components/TodayHours";
import { categories } from "@/lib/products";
import { recipes } from "@/lib/recipes";
import { shop } from "@/lib/site";
import s from "./site.module.css";

const featured = [
  { id: "sausages", photo: "/photos/sausages.jpg", alt: "A tray of our Sheboygan bratwurst" },
  { id: "steaks", photo: "/photos/gallery-porterhouse.jpg", alt: "Porterhouse steaks on a tray in our shop" },
  { id: "smoked", photo: "/photos/smoked.jpg", alt: "Two of our smoked Polish sausages" },
];
const gallery = [
  { file: "gallery-bull", name: "Thuringer bull", w: 1500, h: 2000 },
  { file: "gallery-trimmed", name: "Trimmed skirt steaks", w: 2000, h: 1500 },
  { file: "sirloin", name: "Sirloin butt steak", w: 2000, h: 1325 },
  { file: "gallery-veal", name: "Veal rib chops", w: 2000, h: 1500 },
  { file: "gallery-porterhouse", name: "Porterhouse steaks", w: 2000, h: 1500 },
  { file: "gallery-marinated", name: "Marinated skirt steaks", w: 1500, h: 2000 },
  { file: "smoked", name: "Smoked Polish sausage", w: 2000, h: 1500 },
  { file: "gallery-nystrip", name: "NY strip steaks", w: 2000, h: 1500 },
  { file: "sausages", name: "Sheboygan bratwurst", w: 2000, h: 1500 },
];
const byId = (id: string) => categories.find((c) => c.id === id)!;

export default function Home() {
  return (
    <>
      <section className={s.hero}>
        <Image className={s.heroPhoto} src="/photos/storefront.jpg" alt="The Thuringer Meats shop at night, with holiday garland along the roof" fill sizes="(max-width: 900px) 100vw, 64vw" preload />
        <div className={s.heroText}>
          <p className="tm-heritage-only tm-heritage-eyebrow">
            German-Style Metzgerei · Arlington Heights · Est. 1973
          </p>
          <h1 className="display-xl">Your local, full service butcher shop</h1>
          <p className="body-l">Family owned and operated in Arlington Heights since 1973.</p>
          <p className={s.today}><TodayHours /></p>
          <div className={s.actions}>
            <Button href="/order">Order online</Button>
            <Button href="/delivery" variant="outline">Delivery</Button>
            <Button href={shop.map} variant="outline">Get directions</Button>
          </div>
        </div>
      </section>

      <UntilHolidaysEnd>
      <section className={s.notice} aria-label="Holiday hours">
        <p className="label-l">Happy holidays!</p>
        <p>Our hours are different through January 3. <Link href="/contact#holiday-hours">See holiday hours</Link></p>
      </section>
      </UntilHolidaysEnd>

      <section className={s.section}>
        <h2 className="display-l">In the meat counter</h2>
        <p className={s.lead}>Our busy butcher shop is packed floor to ceiling with all sorts of goodies. We support small and local producers by offering a wide selection of their products.</p>
        <ul className={s.featured}>
          {featured.map((f) => (
            <li key={f.id}>
              <Link href={`/order#${f.id}`}>
                <Image src={f.photo} alt={f.alt} width={2000} height={1500} sizes="(max-width: 700px) 100vw, 400px" />
                <span className="label-l">{byId(f.id).name}</span>
              </Link>
            </li>
          ))}
        </ul>
        <ul className={s.more}>
          {categories.filter((c) => !featured.some((f) => f.id === c.id)).map((c) => (
            <li key={c.id}><Link href={`/order#${c.id}`}>{c.name}</Link></li>
          ))}
        </ul>
      </section>

      <ThuringiaHeritageBand />

      <section className={s.split}>
        <Image src="/photos/van.jpg" alt="The Thuringer Meats delivery van" width={2000} height={1429} sizes="(max-width: 900px) 100vw, 55vw" />
        <div>
          <h2 className="display-l">We deliver, Monday to Thursday</h2>
          <p>Call to place your order and we will bring it to local suburbs around Arlington Heights. Delivery starts at $5 within 2 miles, with a $50 minimum order.</p>
          <Button href="/delivery" variant="outline">Delivery details</Button>
        </div>
      </section>

      <section id="about" className={s.split} data-flip>
        <Image src="/photos/gallery-bull.jpg" alt="The bull on display in our shop" width={1500} height={2000} sizes="(max-width: 900px) 100vw, 40vw" />
        <div>
          <h2 className="display-l">Our story</h2>
          <p>Thuringer Meats opened to Arlington Heights shoppers in 1973 with the mission of spreading our love of incredible food and the finest ingredients as widely as possible. We couldn&apos;t have asked for a better reception.</p>
          <p>Since we first started operating, we&apos;ve developed a loyal fan base that is just as particular about good food as we are. Thanks to our food-conscious customers and amazing vendors, with whom we&apos;ve built such special relationships, Thuringer Meats has become a popular butcher. Come on down and meet us in person!</p>
          <Button href={shop.map} variant="outline">Come and meet us</Button>
        </div>
      </section>

      <Image className={s.wide} src="/photos/about-steaks.jpg" alt="Raw steaks and a butcher's knife on a wooden board" width={2000} height={1333} sizes="100vw" />

      <div className={s.columns}>
        <section>
          <h2 className="display-l">How it started</h2>
          <p>Owner Wally Tenhoopen was first introduced to the butcher trade over 50 years ago. Working as a bagger in a local Arlington Heights grocery, he was asked one day to help the meat department finish bagging some chickens. From there grew his passion as a butcher. The rest is history!</p>
          <p>Our niche location is also part of the charm. Thuringer Meats may be in an industrial part of town, but loyal customers always know where to find the best meats around.</p>
        </section>
        <section>
          <h2 className="display-l">Old-fashioned shop, new ideas</h2>
          <p>We are always looking for new recipes and products to add to our wide variety of goods. Our homemade sausages and burgers attract even the most distinguished taste buds.</p>
          <p>Although we&apos;re an old-fashioned butcher shop, we offer many contemporary cuts and products. We love to keep up with current and worldly culinary trends.</p>
          <p>Our friendly service and expertise are what separate us from the rest. We&apos;re here to help your family gatherings be as delicious as possible. Don&apos;t be afraid to ask questions, or for tips on how to best prepare your meats!</p>
        </section>
      </div>

      <section className={s.section}>
        <h2 className="display-l">From our recipe book</h2>
        <ul className={s.recipes}>
          {recipes.map((r) => (
            <li key={r.slug}>
              <Link href={`/recipes/${r.slug}`}>
                <Image src={r.photo.src} alt="" width={r.photo.width} height={r.photo.height} sizes="(max-width: 700px) 100vw, 560px" />
                <span className="heading">{r.title}</span>
              </Link>
              <p>{r.summary}</p>
            </li>
          ))}
        </ul>
      </section>

      <section id="gallery" className={s.section}>
        <h2 className="display-l">Gallery</h2>
        <p className={s.lead}>Our products in action, and a look around the store.</p>
        <ul className={s.gallery}>
          {gallery.map((p) => (
            <li key={p.file}>
              <Image src={`/photos/${p.file}.jpg`} alt="" width={p.w} height={p.h} sizes="(max-width: 600px) 100vw, (max-width: 1000px) 50vw, 380px" />
              <p className="label-s">{p.name}</p>
            </li>
          ))}
        </ul>
      </section>

      <HomeLocationMap />
    </>
  );
}
