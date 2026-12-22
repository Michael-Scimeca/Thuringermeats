import Image from "next/image";
import Link from "next/link";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { shop } from "@/lib/site";
import n from "./not-found.module.css";

export default function NotFound() {
  return (
    <>
      <Header />
      <main className={n.wrap}>
        <div className={n.card}>
          <div className={n.art}>
            <Image
              src="/engravings/spot-cleaver-knife.jpg"
              alt=""
              width={160}
              height={160}
            />
          </div>
          <p className={n.code}>Error 404</p>
          <h1 className="display-xl">We couldn&apos;t find that cut.</h1>
          <p className={n.lead}>
            The page you&apos;re looking for may have moved or been trimmed from the menu. Jump back to the counter or give our butchers a call at{" "}
            <a href={shop.tel}>{shop.phone}</a>.
          </p>
          <div className={n.actions}>
            <Link href="/order" className="tm-btn tm-btn-primary">Order from the counter →</Link>
            <Link href="/" className="tm-btn tm-btn-outline">Back to home</Link>
          </div>
          <nav className={n.links} aria-label="Helpful pages">
            <Link href="/delivery">Local delivery</Link>
            <Link href="/recipes">Recipes &amp; guides</Link>
            <Link href="/faq">FAQ</Link>
            <Link href="/contact">Contact &amp; hours</Link>
          </nav>
        </div>
      </main>
      <Footer />
    </>
  );
}
