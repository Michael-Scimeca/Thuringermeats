import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { SeasonBanner, SeasonPicks } from "@/components/blog/Season";
import { SignupBand } from "@/components/blog/SignupBand";
import { hubs, posts } from "@/lib/guides";
import { shop } from "@/lib/site";
import s from "../site.module.css";
import b from "./blog.module.css";

export const metadata: Metadata = {
  title: "Buying guides & recipes",
  description: "Which cut to pick, how much to buy for your crowd, and how to cook it, from the butchers at Thuringer Meats in Arlington Heights.",
};

export default function Blog() {
  return (
    <>
      <div className={s.top}>
        <h1 className="display-xl">Not sure what to get? Start here.</h1>
        <p className="body-l">Guides and recipes from behind the counter: which cut to pick, how much to buy for your crowd, and how to cook it. Add what you need to your order from any page.</p>
      </div>
      <SeasonBanner />

      <nav aria-label="Guide sections">
        <ul className={b.hubs}>
          {hubs.map((h) => (
            <li key={h.id}>
              <a href={`#${h.id}`}>
                <Image src={h.photo.src} alt="" width={h.photo.width} height={h.photo.height} sizes="(max-width: 700px) 100vw, 260px" />
                <span className="heading">{h.title}</span>
                <p>{h.blurb}</p>
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className={b.featured}><SeasonPicks /></div>

      <div className={b.hubGrid}>
        {hubs.map((h) => {
          const list = posts.filter((p) => p.hub === h.id);
          return (
            <section key={h.id} id={h.id} className={b.hub} aria-labelledby={`h-${h.id}`}>
              <header>
                <h2 id={`h-${h.id}`} className="display-l">{h.title}</h2>
                <Link href={h.shop}>Shop this section →</Link>
              </header>
              {list.length ? (
                <ul className={s.recipes}>
                  {list.map((p) => (
                    <li key={p.slug}>
                      <Link href={`/recipes/${p.slug}`}>
                        <Image src={p.photo.src} alt="" width={p.photo.width} height={p.photo.height} sizes="(max-width: 820px) 100vw, 45vw" />
                        <span className="heading">{p.title}</span>
                      </Link>
                      <p>{p.summary}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className={b.soon}>{h.blurb} New guides are on the way. Until then, <a href={shop.tel}>call {shop.phone}</a> and we&apos;ll help you pick.</p>
              )}
            </section>
          );
        })}
      </div>

      <SignupBand />
      <p className={b.local}>
        <span>Pick up at {shop.street}, {shop.city}</span>
        <Link href="/delivery">Local delivery</Link>
        <Link href="/order">Order online</Link>
        <Link href="/faq">Questions</Link>
      </p>
    </>
  );
}
