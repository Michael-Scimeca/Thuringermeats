"use client";

import type { ComponentProps, MouseEvent } from "react";

type Props = ComponentProps<"a"> & { variant?: "primary" | "outline" };

/** Primary once per view, outline for the second action. */
export function Button({ variant = "primary", className = "", href, onClick, ...props }: Props) {
  function handleClick(e: MouseEvent<HTMLAnchorElement>) {
    onClick?.(e);
    if (e.defaultPrevented || !href?.startsWith("#")) return;
    const target = document.getElementById(href.slice(1));
    if (!target) return;
    e.preventDefault();
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    window.history.replaceState(null, "", href);
  }

  return <a className={`tm-btn tm-btn-${variant} ${className}`} href={href} onClick={handleClick} {...props} />;
}
