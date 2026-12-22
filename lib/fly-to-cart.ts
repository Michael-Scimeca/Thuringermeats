"use client";

import { cartInFlight } from "./cart";

export type FlyToCartOptions = {
  /** Element clicked (e.g. the "+ Add to order" button) used as the flight origin. */
  sourceEl: HTMLElement | null;
  /** Product or category photo to fly into the cart bag. */
  imageSrc?: string;
  /** Number of new cart lines arriving (held back from the header badge until the item lands). */
  arrivingLines?: number;
};

/**
 * Matches Hofherr Meats' fly-to-cart choreography (parabolic arc, gravity-drop plunge into
 * the header cart bag, gold sparkle trail, cart anticipation, flash ring, squash-and-stretch
 * catch bounce, and badge pop), styled in Thuringer Meats' antique gold palette.
 */
export function flyToCart({ sourceEl, imageSrc, arrivingLines = 0 }: FlyToCartOptions) {
  if (typeof window === "undefined" || !sourceEl) return;

  // Respect prefers-reduced-motion: skip the flight and update immediately.
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const rect = sourceEl.getBoundingClientRect();
  const sx = rect.left + rect.width / 2;
  const sy = rect.top + rect.height / 2;

  const delta = Math.max(0, arrivingLines);
  let settled = false;
  const onLand = () => {
    if (settled) return;
    settled = true;
    if (delta > 0) {
      cartInFlight.set((n) => Math.max(0, n - delta));
    }
  };

  if (delta > 0) {
    cartInFlight.set((n) => n + delta);
    window.setTimeout(onLand, 2800);
  }

  window.requestAnimationFrame(() => {
    const candidates = Array.from(document.querySelectorAll<HTMLElement>("[data-cart-icon]"));
    const cartEl =
      candidates.find((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      }) ?? null;

    if (!cartEl) {
      onLand();
      return;
    }

    const cartRect = cartEl.getBoundingClientRect();
    const targetOffsetX = 0;
    const targetOffsetY = -4;
    const tx = cartRect.left + cartRect.width / 2 + targetOffsetX;
    const ty = cartRect.top + cartRect.height / 2 + targetOffsetY;

    const size = 84;
    const half = size / 2;
    const src = imageSrc || "/photos/butcher.jpg";

    const dot = document.createElement("div");
    dot.setAttribute("aria-hidden", "true");
    dot.style.cssText = `
      position: fixed;
      left: ${sx - half}px;
      top: ${sy - half}px;
      width: ${size}px;
      height: ${size}px;
      z-index: 99999;
      pointer-events: none;
      filter: drop-shadow(0 4px 12px rgba(0, 0, 0, 0.45)) drop-shadow(0 0 6px rgba(226, 184, 90, 0.65));
      transition: none;
      will-change: transform, opacity;
    `;

    const img = document.createElement("img");
    img.src = src;
    img.alt = "";
    img.width = size;
    img.height = size;
    img.style.cssText = `
      position: relative;
      z-index: 2;
      display: block;
      width: ${size}px;
      height: ${size}px;
      object-fit: cover;
      border-radius: 14px;
      border: 2px solid #E2B85A;
    `;
    dot.appendChild(img);
    document.body.appendChild(dot);

    // Force layout so the Web Animation starts cleanly from the origin
    dot.getBoundingClientRect();

    const dx = tx - sx;
    const dy = ty - sy;
    const dist = Math.hypot(dx, dy);
    const duration = Math.min(1650, Math.max(700, dist * 0.9));

    const arc = 170;
    const apexOffset = 0.42;
    const s0 = 1.15;
    const sPeak = 1.7;
    const sEnd = 0.34;
    const r0 = -6;
    const rMid = 8;
    const rEnd = 18;
    const op0 = 1;
    const opEnd = 0.85;
    const plungePx = 22;
    const easing = "cubic-bezier(0.32, 0.04, 0.68, 0.98)"; // gravity-drop

    // Cart anticipation: bag opens slightly as the item approaches
    cartEl.animate(
      [
        { transform: "scale(1, 1)" },
        { transform: "scale(1.14, 0.9) translateY(-2px)", offset: 0.78 },
        { transform: "scale(1.14, 0.9) translateY(-1px)" },
      ],
      { duration: Math.max(120, duration * 0.92), easing: "ease-out" },
    );

    // Warm antique-gold sparkle trail along the parabolic flight path
    const sparkCount = 10;
    for (let i = 1; i <= sparkCount; i++) {
      const t = (i / (sparkCount + 1)) * 0.9;
      window.setTimeout(() => {
        const spark = document.createElement("div");
        spark.setAttribute("aria-hidden", "true");
        const curveLift = Math.sin(t * Math.PI) * arc;
        const px = sx + dx * t + (Math.random() - 0.5) * 18;
        const py = sy + dy * t - curveLift + (Math.random() - 0.5) * 18;
        const sz = 4 + Math.random() * 5;
        spark.style.cssText = `
          position: fixed;
          left: ${px - sz / 2}px;
          top: ${py - sz / 2}px;
          width: ${sz}px;
          height: ${sz}px;
          border-radius: 999px;
          background: radial-gradient(circle, #FFF7D6 0%, #E2B85A 40%, #C9962E 75%, #9C7118 100%);
          box-shadow: 0 0 8px rgba(226, 184, 90, 0.9);
          z-index: 99998;
          pointer-events: none;
        `;
        document.body.appendChild(spark);
        const spAnim = spark.animate(
          [
            { transform: "translate3d(0, 0, 0) scale(1)", opacity: 0.95 },
            {
              transform: `translate3d(${(Math.random() - 0.5) * 28}px, ${14 + Math.random() * 18}px, 0) scale(0.15)`,
              opacity: 0,
            },
          ],
          { duration: 380 + Math.random() * 200, easing: "ease-out", fill: "forwards" },
        );
        spAnim.onfinish = () => spark.remove();
        spAnim.oncancel = () => spark.remove();
      }, duration * t);
    }

    // Parabolic flight with plunge-top entry into the cart bag
    const keyframes: Keyframe[] = [
      {
        transform: `translate3d(0px, 0px, 0) scale(${s0}) rotate(${r0}deg)`,
        opacity: String(op0),
        offset: 0,
      },
      {
        transform: `translate3d(${dx * apexOffset}px, ${dy * apexOffset - arc}px, 0) scale(${sPeak}) rotate(${rMid}deg)`,
        opacity: "1",
        offset: apexOffset,
      },
      {
        transform: `translate3d(${dx}px, ${dy - plungePx}px, 0) scale(${Math.max(sEnd * 1.35, 0.45)}) rotate(${rEnd * 0.75}deg)`,
        opacity: "1",
        offset: 0.84,
      },
      {
        transform: `translate3d(${dx}px, ${dy + 5}px, 0) scale(${sEnd}) rotate(${rEnd}deg)`,
        opacity: String(opEnd),
        offset: 1,
      },
    ];

    const anim = dot.animate(keyframes, {
      duration,
      easing,
      fill: "forwards",
    });

    anim.oncancel = () => {
      onLand();
      dot.remove();
    };

    anim.onfinish = () => {
      onLand();

      const liveRect = cartEl.getBoundingClientRect();
      const cx = liveRect.left + liveRect.width / 2 + targetOffsetX;
      const cy = liveRect.top + liveRect.height / 2 + targetOffsetY;

      // Short sink into the mouth of the cart bag
      const sinkAnim = dot.animate(
        [
          {
            transform: `translate3d(${dx}px, ${dy + 4}px, 0) scale(${sEnd}) rotate(${rEnd}deg)`,
            opacity: String(opEnd),
          },
          {
            transform: `translate3d(${dx}px, ${dy + 14}px, 0) scale(${Math.max(0.05, sEnd * 0.25)}) rotate(${rEnd + 10}deg)`,
            opacity: "0",
          },
        ],
        { duration: 110, easing: "ease-in", fill: "forwards" },
      );
      sinkAnim.onfinish = () => dot.remove();
      sinkAnim.oncancel = () => dot.remove();

      // Expanding gold flash ring around the cart bag on catch
      const ring = document.createElement("div");
      ring.setAttribute("aria-hidden", "true");
      ring.style.cssText = `
        position: fixed;
        left: ${cx - 22}px;
        top: ${cy - 22}px;
        width: 44px;
        height: 44px;
        border-radius: 999px;
        border: 2px solid #E2B85A;
        box-shadow: 0 0 14px rgba(201, 150, 46, 0.85);
        z-index: 99997;
        pointer-events: none;
      `;
      document.body.appendChild(ring);
      const rAnim = ring.animate(
        [
          { transform: "scale(0.5)", opacity: 0.95 },
          { transform: "scale(1.85)", opacity: 0 },
        ],
        { duration: 420, easing: "cubic-bezier(0.16, 1, 0.3, 1)", fill: "forwards" },
      );
      rAnim.onfinish = () => ring.remove();
      rAnim.oncancel = () => ring.remove();

      // Cart bag squash, stretch, and tilt catch reaction
      const bounceScale = 1.5;
      const sqX = 1.24;
      const sqY = 0.82;
      const tilt = 8;
      const bounceMs = 440;

      cartEl.animate(
        [
          { transform: "scale(1, 1) rotate(0deg)" },
          { transform: `scale(${sqX}, ${sqY}) translateY(3px) rotate(${-tilt}deg)`, offset: 0.22 },
          { transform: `scale(${Math.max(0.85, 2 - sqX * 0.85)}, ${bounceScale}) translateY(-3px) rotate(${tilt * 0.65}deg)`, offset: 0.52 },
          { transform: `scale(${1 + (bounceScale - 1) * 0.25}, 0.94) rotate(${-tilt * 0.25}deg)`, offset: 0.78 },
          { transform: "scale(1, 1) rotate(0deg)" },
        ],
        { duration: bounceMs, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
      );

      // Pop the cart count badge right after React commits the updated count
      window.requestAnimationFrame(() => {
        const badgeEl = cartEl.querySelector<HTMLElement>(".tm-cart-count");
        if (badgeEl) {
          badgeEl.animate(
            [
              { transform: "scale(1)" },
              { transform: "scale(1.45)" },
              { transform: "scale(0.92)" },
              { transform: "scale(1)" },
            ],
            { duration: Math.round(bounceMs * 0.85), easing: "ease-out" },
          );
        }
      });
    };
  });
}
