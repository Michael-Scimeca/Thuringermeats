import type { Metadata } from "next";
import { Suspense } from "react";
import { VerifyResult } from "./VerifyResult";

export const metadata: Metadata = { title: "Confirm your email", robots: { index: false, follow: false } };

export default function VerifyEmailPage() {
  return <Suspense><VerifyResult /></Suspense>;
}
