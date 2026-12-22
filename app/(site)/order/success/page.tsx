import type { Metadata } from "next";
import { Suspense } from "react";
import { OrderSuccessClient } from "./OrderSuccessClient";

export const metadata: Metadata = {
  title: "Order Confirmed — Thuringer Meats",
  description: "Live butcher counter ticket, pickup QR pass, and status tracker for your Thuringer Meats order.",
};

export default function OrderSuccessPage() {
  return (
    <Suspense fallback={<div style={{ padding: "120px 24px", textAlign: "center" }}>Loading butcher ticket…</div>}>
      <OrderSuccessClient />
    </Suspense>
  );
}

