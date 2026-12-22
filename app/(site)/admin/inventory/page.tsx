import type { Metadata } from "next";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { InventoryManagerClient } from "@/components/admin/InventoryManagerClient";
import { currentAdmin, currentOperator } from "@/lib/server/admin/session";
import { CounterLock } from "../CounterLock";

export const metadata: Metadata = {
  title: "Inventory Control Center",
  description: "Thuringer Meats counter inventory, receiving ledger, physical count sheet, cooler temperatures, and FSIS grind log.",
  robots: { index: false, follow: false },
};

export default function AdminInventoryPage() {
  return (
    <Suspense fallback={null}>
      <InventoryShell />
    </Suspense>
  );
}

async function InventoryShell() {
  await io();
  const admin = await currentAdmin();
  if (!admin) redirect("/admin/login");
  return (
    <CounterLock device={admin.staff.name} expiresAt={admin.expiresAt} initialOperator={await currentOperator()}>
      <InventoryManagerClient standalone />
    </CounterLock>
  );
}
