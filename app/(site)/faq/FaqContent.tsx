"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { shop } from "@/lib/site";
import f from "./faq.module.css";

type FaqItem = {
  id: string;
  groupId: string;
  group: string;
  short: string;
  q: string;
  a: ReactNode;
};

type FaqGroup = {
  id: string;
  title: string;
  items: FaqItem[];
};

const temps: [string, string][] = [
  ["Beef, pork, veal and lamb", "145°F"],
  ["Fish", "145°F"],
  ["Ground meats", "160°F"],
  ["Chicken and turkey", "165°F"],
  ["Ground poultry", "165°F"],
];

const groups: FaqGroup[] = [
  {
    id: "portions",
    title: "How much to order",
    items: [
      {
        id: "tenderloin",
        groupId: "portions",
        group: "How much to order",
        short: "Beef tenderloin",
        q: "How much beef tenderloin should I order?",
        a: (
          <>
            <p>We suggest an average serving of 8 ounces (1/2 pound) per person. You know your guests best, so plan accordingly. Good eaters may have 12 to 16 ounces.</p>
            <p>Once they taste our fine meats, your guests may want seconds.</p>
          </>
        ),
      },
      {
        id: "prime-rib",
        groupId: "portions",
        group: "How much to order",
        short: "Prime rib",
        q: "How much prime rib should I order?",
        a: (
          <>
            <p>Plan for 2 people per bone. A whole prime rib is 7 bones, and the smallest that will cook as a roast is 2 bones, so we recommend ordering from 2 to 7 bones. If you need more than 7, order 2 smaller prime ribs of equal size.</p>
            <p>For example, for 16 people you need 8 bones, so order two 4-bone prime ribs.</p>
          </>
        ),
      },
      {
        id: "turkey",
        groupId: "portions",
        group: "How much to order",
        short: "Turkey size",
        q: "What is the suggested turkey serving size?",
        a: (
          <p>Plan for 1.5 pounds per person. Our smallest turkeys are about 12 pounds and serve 8 average eaters. More is better: it is always good to have leftovers the day after your big meal!</p>
        ),
      },
    ],
  },
  {
    id: "cooking",
    title: "Cooking",
    items: [
      {
        id: "temps",
        groupId: "cooking",
        group: "Cooking",
        short: "Internal temperatures",
        q: "What internal temperature is best for my meat?",
        a: (
          <>
            <p>These are the USDA recommended temperatures.</p>
            <dl className="tm-hours">
              {temps.map(([m, t]) => (
                <div key={m}>
                  <dt>{m}</dt>
                  <dd>{t}</dd>
                </div>
              ))}
            </dl>
          </>
        ),
      },
    ],
  },
  {
    id: "ordering",
    title: "Ordering and paying",
    items: [
      {
        id: "special-cuts",
        groupId: "ordering",
        group: "Ordering and paying",
        short: "Special cuts",
        q: "Can I order special cuts?",
        a: (
          <p>
            Yes. Our meats are ready in the counter in standard butcher-recommended cuts and thicknesses, but you&apos;re welcome to order special cuts. It is best to order ahead, and some cuts may need 1 to 2 days&apos; notice. Call us at <a href={shop.tel}>{shop.phone}</a> about your request.
          </p>
        ),
      },
      {
        id: "curbside",
        groupId: "ordering",
        group: "Ordering and paying",
        short: "Curbside pickup",
        q: "Do you offer curbside pickup?",
        a: (
          <>
            <p>Yes. Please allow 2 hours for us to prepare your order. Same day orders depend on how busy the day is, so it is best to order 1 to 3 days before.</p>
            <p>We will call you when your order is ready. When you arrive, call us from your car and we will bring it out to your trunk. You can also prepay and avoid the line.</p>
          </>
        ),
      },
      {
        id: "delivery",
        groupId: "ordering",
        group: "Ordering and paying",
        short: "Local delivery",
        q: "Do you deliver?",
        a: (
          <p>
            Yes, we deliver locally, Monday to Thursday. <Link href="/delivery">See the delivery details</Link>.
          </p>
        ),
      },
      {
        id: "payments",
        groupId: "ordering",
        group: "Ordering and paying",
        short: "Payments",
        q: "What payments do you accept?",
        a: (
          <p>Cash, Visa, Mastercard, Discover and Thuringer&apos;s gift certificates. There is a $10 minimum for credit cards.</p>
        ),
      },
      {
        id: "gift-cards",
        groupId: "ordering",
        group: "Ordering and paying",
        short: "Gift certificates",
        q: "Do you have gift cards?",
        a: (
          <p>We have gift certificates in any amount. They can be used over one visit or several, and are valid for one year from the issue date. We can send them to your recipient by US Mail.</p>
        ),
      },
    ],
  },
];

const allItems: FaqItem[] = groups.flatMap((g) => g.items);

export function FaqContent() {
  const [activeId, setActiveId] = useState(allItems[0].id);

  useEffect(() => {
    if (!window.location.hash) {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    }

    let raf = 0;

    const updateActive = () => {
      raf = 0;
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24;
      if (atBottom) {
        setActiveId(allItems[allItems.length - 1].id);
        return;
      }

      const threshold = 180;
      let current = allItems[0].id;
      for (const item of allItems) {
        const el = document.getElementById(`faq-${item.id}`);
        if (el && el.getBoundingClientRect().top <= threshold) {
          current = item.id;
        }
      }
      setActiveId(current);
    };

    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(updateActive);
    };

    updateActive();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, []);

  const activeGroupId = allItems.find((i) => i.id === activeId)?.groupId;

  function jumpTo(id: string) {
    setActiveId(id);
    const el = document.getElementById(`faq-${id}`);
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    window.history.replaceState(null, "", `#faq-${id}`);
  }

  return (
    <div>
      <div className={f.hero}>
        <h1 className="display-xl">You&apos;ve got questions, we&apos;ve got answers</h1>
      </div>

      <div className={f.layout}>
        <aside className={f.side} aria-label="Jump to a question">
          <p className={f.kicker}>Jump to a question</p>
          {groups.map((g) => (
            <div key={g.id} className={f.group}>
              <strong data-active={activeGroupId === g.id || undefined}>{g.title}</strong>
              <ul>
                {g.items.map((item) => {
                  const isActive = activeId === item.id;
                  return (
                    <li key={item.id}>
                      <a
                        href={`#faq-${item.id}`}
                        aria-current={isActive ? "location" : undefined}
                        onClick={(e) => {
                          e.preventDefault();
                          jumpTo(item.id);
                        }}
                      >
                        {item.short}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </aside>

        <div className={f.main}>
          {allItems.map((item) => (
            <article key={item.id} id={`faq-${item.id}`} className={f.article}>
              <p className={f.kicker}>{item.group}</p>
              <h2 className="heading">{item.q}</h2>
              <div className={f.answer}>{item.a}</div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}

