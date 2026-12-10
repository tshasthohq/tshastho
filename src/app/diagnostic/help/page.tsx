"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LifeBuoy, Phone, Mail, ChevronDown, ClipboardPlus, FlaskConical, Receipt, Wallet, TestTube, Users, Palette, BadgeCheck, Search } from "lucide-react";
import { useRequireAuth } from "@/hooks/useRequireAuth";

const FAQ = [
  { q: "How do I register a patient and create a new order?", a: "Open Reception, search the patient by name or phone (or add a new patient), pick the tests or a package, apply any discount, take the payment if the patient is paying now, and save. The order appears under Orders straight away." },
  { q: "How do I take payment on an existing order?", a: "Open Orders, choose the order and add a payment (cash, bKash, Nagad, card or bank). Partial payments are fine — the remaining amount stays as Due and shows under Baki / Due." },
  { q: "How does a report get ready?", a: "In Lab, collect the sample, enter the results, then have an authorised person verify them. Once verified, the report can be opened from the order page, printed or shared with the patient." },
  { q: "How do I cancel an order or refund a payment?", a: "Both are done from the order page. Cancelled orders and refunds are excluded from revenue, so your Accounts and Reports stay correct." },
  { q: "Where do doctor and agent commissions appear?", a: "Doctors & Agents holds the referral partners and their commission rules. Commission shows what is owed, Order Commission lists it order by order, and Order Pay is where you record a payout." },
  { q: "How do I add or change tests and packages?", a: "Owners can manage the catalog from Tests and Packages. New prices apply to new orders; existing orders keep the price they were created with." },
  { q: "How do I change the logo or the report header?", a: "Branding controls your logo and public page, and Letterhead controls the header and footer on printed reports. Signatories sets who signs the reports." },
  { q: "How do I give a staff member limited access?", a: "Owners can create staff accounts under Staff and choose a role and permissions. Each person only sees the pages their permissions allow." },
];
const GUIDES = [
  { href: "/diagnostic/reception", icon: ClipboardPlus, t: "Register an order", d: "Reception" },
  { href: "/diagnostic/lab", icon: FlaskConical, t: "Process lab work", d: "Lab" },
  { href: "/diagnostic/orders", icon: Receipt, t: "Find or edit an order", d: "Orders" },
  { href: "/diagnostic/accounts", icon: Wallet, t: "Track money", d: "Accounts" },
  { href: "/diagnostic/tests", icon: TestTube, t: "Manage tests", d: "Tests" },
  { href: "/diagnostic/staff", icon: Users, t: "Add staff", d: "Staff" },
  { href: "/diagnostic/letterhead", icon: Palette, t: "Report look", d: "Letterhead" },
  { href: "/diagnostic/signers", icon: BadgeCheck, t: "Signatories", d: "Signatories" },
];

export default function HelpPage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER", "DIAGNOSTIC_STAFF"]);
  const [hotline, setHotline] = useState("");
  const [center, setCenter] = useState<any>(null);
  const [open, setOpen] = useState<number | null>(0);
  const [q, setQ] = useState("");

  useEffect(() => {
    fetch("/api/settings/public").then((r) => r.json()).then((x) => { if (x?.hotlineNumber) setHotline(String(x.hotlineNumber)); }).catch(() => {});
    fetch("/api/diagnostic/profile", { credentials: "include" }).then((r) => r.json()).then((d) => { if (d.success) setCenter(d.diagnostic); }).catch(() => {});
  }, []);
  if (loading || !user) return <p className="p-6 text-slate-500">Loading...</p>;

  const list = FAQ.map((f, i) => ({ ...f, i })).filter((f) => !q.trim() || (f.q + f.a).toLowerCase().includes(q.trim().toLowerCase()));
  const staff = user.role === "DIAGNOSTIC_STAFF";

  return (
    <div className="mx-auto max-w-[1230px] space-y-5">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#0a2a78] via-[#0d3fa8] to-[#1383c9] px-8 py-7 text-white shadow-[0_20px_50px_-15px_rgba(10,42,120,.6)]">
        <LifeBuoy size={170} strokeWidth={0.8} className="pointer-events-none absolute -bottom-8 right-6 text-white/10" />
        <div className="relative"><p className="text-[11px] font-black uppercase tracking-[.2em] text-cyan-200">Diagnostic Panel</p><h1 className="mt-1 text-[30px] font-black tracking-tight">Help &amp; Support</h1><p className="mt-1 text-sm text-blue-100">Quick answers for running your center, and how to reach us.</p></div>
      </div>

      <div className="grid gap-5 min-[900px]:grid-cols-[1.7fr_1fr]">
        <section className="rounded-3xl border border-slate-100 bg-white p-6 shadow-[0_10px_40px_-12px_rgba(15,23,42,.10)]">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-[17px] font-black tracking-tight text-slate-900">Frequently asked questions</h3>
            <div className="relative w-full min-[900px]:w-[260px]"><Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search help…" className="h-10 w-full rounded-full border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm outline-none focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100" /></div>
          </div>
          <div className="space-y-2.5">
            {list.length === 0 && <p className="rounded-2xl bg-slate-50 py-10 text-center text-sm text-slate-400">Nothing matches your search</p>}
            {list.map((f) => {
              const on = open === f.i || (!!q.trim() && list.length <= 2);
              return (
                <div key={f.i} className={`rounded-2xl border transition ${on ? "border-blue-100 bg-blue-50/40" : "border-slate-100 bg-white"}`}>
                  <button onClick={() => setOpen(open === f.i ? null : f.i)} className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left"><span className="text-[14px] font-bold text-slate-900">{f.q}</span><ChevronDown size={18} className={`shrink-0 text-slate-400 transition ${on ? "rotate-180 text-blue-600" : ""}`} /></button>
                  {on && <p className="px-5 pb-4 text-[13.5px] leading-relaxed text-slate-600">{f.a}</p>}
                </div>
              );
            })}
          </div>
        </section>

        <div className="space-y-5">
          <section className="rounded-3xl border border-slate-100 bg-white p-6 shadow-[0_10px_40px_-12px_rgba(15,23,42,.10)]">
            <h3 className="mb-4 text-[17px] font-black tracking-tight text-slate-900">Contact</h3>
            <div className="space-y-3">
              <div className="flex items-center gap-3 rounded-2xl bg-gradient-to-r from-blue-600 to-cyan-600 p-4 text-white shadow-lg shadow-blue-500/25">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/20"><Phone size={21} /></span>
                <div><p className="text-xs font-semibold text-blue-100">Tshastho support hotline</p>{hotline ? <a href={`tel:${hotline}`} className="text-[19px] font-black">{hotline}</a> : <p className="text-sm font-bold">Not available right now</p>}</div>
              </div>
              {(center?.helpline || center?.email) && (
                <div className="space-y-2 rounded-2xl bg-slate-50/70 p-4">
                  <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">Your center</p>
                  {center.helpline && <p className="flex items-center gap-2 text-sm font-bold text-slate-800"><Phone size={15} className="text-blue-600" />{center.helpline}</p>}
                  {center.email && <p className="flex items-center gap-2 text-sm font-bold text-slate-800"><Mail size={15} className="text-blue-600" />{center.email}</p>}
                </div>
              )}
            </div>
          </section>
          <section className="rounded-3xl border border-slate-100 bg-white p-6 shadow-[0_10px_40px_-12px_rgba(15,23,42,.10)]">
            <h3 className="mb-4 text-[17px] font-black tracking-tight text-slate-900">Jump to</h3>
            <div className="grid grid-cols-2 gap-2.5">
              {GUIDES.filter((g) => !(staff && ["/diagnostic/staff", "/diagnostic/letterhead", "/diagnostic/signers", "/diagnostic/tests", "/diagnostic/accounts"].includes(g.href))).map((g) => (
                <Link key={g.href} href={g.href} className="flex items-center gap-2.5 rounded-xl border border-slate-100 px-3 py-2.5 transition hover:border-blue-100 hover:bg-blue-50/50"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600"><g.icon size={16} /></span><span className="text-[12.5px] font-bold leading-tight text-slate-800">{g.t}</span></Link>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
