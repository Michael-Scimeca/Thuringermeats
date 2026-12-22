import type { Metadata } from "next";
import { EngravingsClient } from "./EngravingsClient";

export const metadata: Metadata = {
  title: "Wood Engraving Library",
  description: "19th-century Victorian wood-engraving wrapping papers, seals, labels, cut charts, website backgrounds, and spot motifs.",
  robots: { index: false, follow: false },
};

export default function EngravingsPage() {
  return <EngravingsClient />;
}

