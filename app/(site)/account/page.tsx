import type { Metadata } from "next";
import { AccountClient } from "./AccountClient";

export const metadata: Metadata = {
  title: "My account",
  description: "Track your Thuringer Meats pickup and delivery orders, reorder favorite cuts, and manage your saved details.",
  robots: { index: false, follow: false },
};

export default function AccountPage() {
  return <AccountClient />;
}

