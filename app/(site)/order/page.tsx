import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { OrderMenu } from "@/components/OrderMenu";
import { ShopStatus } from "@/components/TodayHours";
import { PRICES_ARE_PROVISIONAL, PROVISIONAL_PRICE_NOTE } from "@/lib/order";
import { getMenu } from "@/lib/server/menu";
import { hours, shop } from "@/lib/site";
import o from "./order.module.css";

export const metadata: Metadata = {
  title: "Order for pickup",
  description: "Pick what you'd like from the Thuringer Meats counter and we'll have it ready for pickup in Arlington Heights.",
};

export default async function OrderPage() {
  const { menu } = await getMenu();
  return (
    <>
      <section className={o.hero}>
        <Image className={o.heroPhoto} src="/photos/storefront.jpg" alt="" fill sizes="100vw" preload />
        <div className={o.heroText}>
          <h1 className="display-xl">Order for pickup</h1>
          <p className="body-l">{shop.street} · {shop.city.replace(/ \d+$/, "")}</p>
        </div>
      </section>

      <div className={o.info}>
        <div>
          <p className={o.kicker}>Pickup hours</p>
          <p className={o.infoMain}>{hours.map((h) => `${h.days} ${h.time}`).join(" · ")}</p>
        </div>
        <div>
          <p className={o.kicker}>Right now</p>
          <p className={o.infoMain}><ShopStatus /></p>
        </div>
        <div>
          <p className={o.kicker}>Questions or a big order</p>
          <p className={o.infoMain}>
            <a href={shop.tel}>Call {shop.phone}</a>{" "}
            <span className={o.infoOr}>or</span>{" "}
            <Link href="/order/complete?big=1" className={o.infoLink}>click here for a big order</Link>
          </p>
        </div>
      </div>

      <div className={o.howto}>
        <p className={o.kicker}>How to order</p>
        <p>Order steaks and most other meats <b>by the pound</b>, and burgers and dinners <b>by the piece</b>. Say how many steaks and how thick in the <b>item note</b>. Everything is weighed and priced at pickup.</p>
        {PRICES_ARE_PROVISIONAL ? <p className={o.provisional}>{PROVISIONAL_PRICE_NOTE}</p> : null}
      </div>

      <OrderMenu menu={menu} />
    </>
  );
}
