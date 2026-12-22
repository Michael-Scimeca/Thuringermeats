import type { ReactNode } from "react";

/** One or two words. At most one per card. */
export function Tag({ children }: { children: ReactNode }) {
  return <span className="tm-tag">{children}</span>;
}
