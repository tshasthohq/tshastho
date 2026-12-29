"use client";
import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import Shell from "./Shell";

// Print / document pages (labels, memo, report, letters, payslips, statements, invoices) keep the plain frame.
const PLAIN = /\/(labels|memo|report|letter|payslip|statement|invoices)(\/|$)/;

// Every other diagnostic page gets the sidebar shell.
export default function DiagnosticFrame({ nav, children }: { nav: ReactNode; children: ReactNode }) {
  const pathname = usePathname() || "";
  if (!PLAIN.test(pathname)) return <Shell>{children}</Shell>;
  return (
    <>
      {nav}
      <main className="diag-print-page mx-auto max-w-5xl px-3 py-4 sm:px-4 sm:py-6 print:px-4 print:py-6">{children}</main>
    </>
  );
}
