import type { Metadata } from "next";
import { CutGuideClient } from "./CutGuideClient";

export const metadata: Metadata = {
  title: "Butcher cut guide & portion calculator",
  description: "Calculate how many pounds of prime rib, steaks, sausages, or pork shoulder to order per guest, plus cooking temps and butcher cut tips.",
};

export default function CutGuidePage() {
  return <CutGuideClient />;
}
