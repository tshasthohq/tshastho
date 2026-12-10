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
      <main className="mx-auto max-w-5xl px-4 py-6">{children}</main>
    </>
  );
}
