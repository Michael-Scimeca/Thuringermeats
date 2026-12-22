import type { ReactNode } from "react";

/** Square, double-framed label panel for short facts. */
export function InfoCard({ title, tag, children }: { title: string; tag?: ReactNode; children: ReactNode }) {
  return (
    <div className="tm-card">
      <div className="tm-card-top">
        <h4>{title}</h4>
        {tag}
      </div>
      <p>{children}</p>
    </div>
  );
}
