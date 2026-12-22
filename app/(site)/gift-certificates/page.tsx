import type { Metadata } from "next";
import { GiftCertClient } from "./GiftCertClient";

export const metadata: Metadata = {
  title: "Gift certificates",
  description: "Give a Thuringer Meats gift certificate — pick up at 624 Arthur Ave in Arlington Heights or have us mail it by USPS.",
};

export default function GiftCertificatesPage() {
  return <GiftCertClient />;
}
