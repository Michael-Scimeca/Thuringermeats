import type { Metadata } from "next";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { currentAdmin, currentOperator } from "@/lib/server/admin/session";
import { AdminClient } from "./AdminClient";
import { CounterLock } from "./CounterLock";

export const metadata: Metadata = {
  title: "Shop admin",
  description: "Thuringer Meats butcher shop backend: live pickup & delivery queue, counter weighing, close-out, staff audit, inventory, SEO, and customer directory.",
  robots: { index: false, follow: false },
};

export default function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string | string[] }>;
}) {
  return (
    <Suspense fallback={null}>
      <Console searchParams={searchParams} />
    </Suspense>
  );
}

/** Checked on the server: no staff session, no console (admin spec 1.1). */
async function Console({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string | string[] }>;
}) {
  await io(); // always at request time: depends on session cookie and current time
  const admin = await currentAdmin();
  if (!admin) redirect("/admin/login");
  const params = await searchParams;
  const rawTab = Array.isArray(params.tab) ? params.tab[0] : params.tab;
  return (
    <CounterLock device={admin.staff.name} expiresAt={admin.expiresAt} initialOperator={await currentOperator()}>
      <AdminClient initialTab={rawTab} />
    </CounterLock>
  );
}
