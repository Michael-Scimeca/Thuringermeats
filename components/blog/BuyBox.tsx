"use client";

import Image from "next/image";
import Link from "next/link";
import { useId } from "react";
import { addToCart, cart, cartOpen, fmt } from "@/lib/cart";
import { flyToCart } from "@/lib/fly-to-cart";
import { menu } from "@/lib/order";
import { shop } from "@/lib/site";
import o from "@/app/(site)/order/order.module.css";
import b from "@/app/(site)/recipes/blog.module.css";

const counter = menu.flatMap((c) => c.items.map((i) => ({ ...i, unit: c.unit, cardPhoto: i.photo, photo: i.photo ?? c.photo })));

/** The exact cuts a post is about, each one tap from the order. Ids come from lib/order.ts. */
export function BuyBox({ title = "What to buy", picks, lead }: { title?: string; lead?: string; picks: { id: string; note?: string }[] }) {
  const lines = cart.use();
  const id = useId();
  const items = picks.flatMap((p) => {
    const item = counter.find((i) => i.id === p.id);
    return item ? [{ ...item, note: p.note }] : [];
  });

  return (
    <section className={b.buy} aria-labelledby={id}>
      <h2 id={id} className="heading">{title}</h2>
      {lead && <p className={b.buyLead}>{lead}</p>}
      <ul className={o.grid}>
        {items.map((i) => {
          const inOrder = lines.filter((l) => l.id === i.id).reduce((n, l) => n + l.qty, 0);
          return (
            <li key={i.id} className={i.cardPhoto ? `${o.card} ${o.cardHasPhoto}` : o.card}>
              {i.cardPhoto && (
                <div className={o.cardPhoto}>
                  <Image src={i.cardPhoto} alt={i.name} fill sizes="(max-width: 640px) 100vw, 280px" />
                </div>
              )}
              <div className={o.cardBody}>
                <p className={o.name}>{i.name}</p>
                <p className={o.unit}>{i.unit === "lb" ? "Per lb" : "Each"}</p>
                {i.note && <p className={b.note}>{i.note}</p>}
                <button
                  type="button"
                  className={o.add}
                  data-in={inOrder > 0}
                  onClick={(e) => {
                    const isNew = addToCart({ id: i.id, name: i.name, option: i.options?.[0], unit: i.unit });
                    flyToCart({
                      sourceEl: e.currentTarget,
                      imageSrc: i.photo,
                      arrivingLines: isNew ? 1 : 0,
                    });
                  }}
                >
                  {inOrder > 0 ? `✓ In your order (${fmt(inOrder, i.unit)}) · add more` : "+ Add to order"}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      <p className={b.buyFoot}>
        {lines.length > 0 && <button type="button" className="tm-btn tm-btn-primary" onClick={() => cartOpen.set(true)}>Review your order</button>}
        <span>Pick up at {shop.street} or <Link href="/delivery">book local delivery</Link>. Not sure how much? Call <a href={shop.tel}>{shop.phone}</a>.</span>
      </p>
    </section>
  );
}
