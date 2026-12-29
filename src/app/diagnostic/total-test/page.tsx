"use client";
import { Suspense } from "react";
import TotalsPage from "@/components/diagnostic/TotalsPage";
export default function TotalTestPage() {
  return <Suspense fallback={null}><TotalsPage kind="test" /></Suspense>;
}
