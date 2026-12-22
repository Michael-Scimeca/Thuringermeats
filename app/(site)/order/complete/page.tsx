import { Suspense } from "react";
import type { Metadata } from "next";
import { CompleteOrderClient } from "./CompleteOrderClient";

export const metadata: Metadata = {
  title: "Complete your order",
  description: "Choose a pickup or local delivery window and send your order to Thuringer Meats in Arlington Heights.",
  robots: { index: false, follow: false },
};

async function CompleteOrderWithParams({
  searchParams,
}: {
  searchParams: Promise<{ big?: string | string[] }>;
}) {
  const params = await searchParams;
  const big = Array.isArray(params.big) ? params.big[0] : params.big;
  const initialBigOrder = big === "1" || big === "true";
  return <CompleteOrderClient initialBigOrder={initialBigOrder} />;
}

export default function CompleteOrderPage({
  searchParams,
}: {
  searchParams: Promise<{ big?: string | string[] }>;
}) {
  return (
    <Suspense fallback={<CompleteOrderClient />}>
      <CompleteOrderWithParams searchParams={searchParams} />
    </Suspense>
  );
}
