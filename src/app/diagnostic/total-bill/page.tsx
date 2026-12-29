"use client";
import { Suspense } from "react";
import TotalsPage from "@/components/diagnostic/TotalsPage";
export default function TotalBillPage() {
  return <Suspense fallback={null}><TotalsPage kind="bill" /></Suspense>;
}
