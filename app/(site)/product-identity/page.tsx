import type { Metadata } from "next";
import { ProductIdentityHub } from "@/components/admin/ProductIdentityHub";

export const metadata: Metadata = {
  title: "Product Identity & Print Hub",
  description:
    "Thuringer Meats brand color tokens, custom butcher wrapping paper, counter scale stickers, rubber ink stamps, primal cut chart, and packaging masters.",
  robots: { index: false, follow: false },
};

export default function ProductIdentityPage() {
  return <ProductIdentityHub standalone />;
}
