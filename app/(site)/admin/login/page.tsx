import type { Metadata } from "next";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { staffCount } from "@/lib/server/admin/core";
import { currentAdmin } from "@/lib/server/admin/session";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Staff sign in", robots: { index: false, follow: false } };

export default function AdminLoginPage() {
  return <Suspense fallback={null}><Gate /></Suspense>;
}

async function Gate() {
  await io(); // always at request time: depends on session cookie and current time
  if (await currentAdmin()) redirect("/admin");
  const needsSetup = (await staffCount()) === 0;
  return <LoginForm needsSetup={needsSetup} needsSetupCode={process.env.NODE_ENV === "production"} />;
}
