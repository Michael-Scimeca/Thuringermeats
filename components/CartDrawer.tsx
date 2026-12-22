"use client";

import Link from "next/link";
import { useCallback, useEffect } from "react";
import { cart, cartOpen, changeQty, fmt, removeFromCart, step, updateLineNote } from "@/lib/cart";
import { formatPrice, getItemPrice, PRICES_ARE_PROVISIONAL, PROVISIONAL_PRICE_NOTE } from "@/lib/order";
import { shop } from "@/lib/site";
import o from "@/app/(site)/order/order.module.css";

/** The order panel. Lives in the header, so the cart button opens it from any page. */
export function CartDrawer() {
  return cartOpen.use() ? <Cart /> : null;
}

function Cart() {
  const lines = cart.use();
  const onClose = useCallback(() => cartOpen.set(false), []);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, [onClose]);

  return (
    <div className={o.drawer} role="dialog" aria-modal="true" aria-labelledby="cart-title">
      <header>
        <h2 id="cart-title" className="label-l">Your order <span className={o.badge}>{lines.length}</span></h2>
        <button type="button" onClick={onClose}>Hide</button>
      </header>
      <p className={o.where}>Pickup at {shop.street}, Arlington Heights · or local delivery</p>

      {lines.length === 0 ? (
        <p className={o.empty}>
          Nothing here yet. <Link href="/order" onClick={onClose}>Browse the counter</Link> to add steaks, sausages, deli meats and more.
        </p>
      ) : (
        <>
          <ul className={o.lines}>
            {lines.map((l) => {
              const unitPrice = getItemPrice(l.id);
              const lineEst = unitPrice * l.qty;
              return (
                <li key={l.key}>
                  <p className={o.name}>{l.name}</p>
                  <p className={o.unit}>
                    {formatPrice(unitPrice, l.unit)} · Est. ${lineEst.toFixed(2)}
                    {l.option ? ` · ${l.option}` : ""}
                  </p>
                  <div className={o.lineRow}>
                    <div className={o.stepper}>
                      <button type="button" aria-label={`Less ${l.name}`} onClick={() => changeQty(l.key, -step(l.unit))}>−</button>
                      <span>{fmt(l.qty, l.unit)}</span>
                      <button type="button" aria-label={`More ${l.name}`} onClick={() => changeQty(l.key, step(l.unit))}>+</button>
                    </div>
                    <button type="button" className={o.remove} onClick={() => removeFromCart(l.key)}>Remove</button>
                  </div>
                  <input
                    className={o.note}
                    placeholder="Note: thickness, weight, trimming…"
                    value={l.note}
                    onChange={(e) => updateLineNote(l.key, e.target.value)}
                  />
                </li>
              );
            })}
          </ul>

          <div className={o.drawerFoot}>
            <div className={o.cartEstRow}>
              <span>Est. subtotal</span>
              <strong>
                ${lines.reduce((sum, l) => sum + getItemPrice(l.id) * l.qty, 0).toFixed(2)}
              </strong>
            </div>
            <Link href="/order/complete" className="tm-btn tm-btn-primary" onClick={onClose}>
              Complete your order →
            </Link>
            <p className={o.fine}>
              Choose pickup or delivery time on the next step. Final total is weighed and priced at pickup — nothing is charged online.
              {PRICES_ARE_PROVISIONAL ? ` ${PROVISIONAL_PRICE_NOTE}` : ""}
            </p>
          </div>
        </>
      )}
    </div>
  );
}
