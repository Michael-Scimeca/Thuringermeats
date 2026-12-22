import type { Metadata } from "next";
import { FaqContent } from "./FaqContent";

export const metadata: Metadata = {
  title: "FAQ",
  description: "How much to order, cooking temperatures, curbside pickup, payments and gift certificates at Thuringer Meats.",
};

export default function Faq() {
  return <FaqContent />;
}
