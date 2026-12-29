"use client";
import Link from "next/link";
import {usePathname} from "next/navigation";

// Super-admin contrast guard: phone dark/light mode jai hok, admin-er
// lekha jeno sada/jhapsha na hoy. Sob /admin page ei layout-er niche,
// tai doctor add/edit modal shoho sob form ekhane thekei thik hobe.
const ADMIN_CONTRAST_CSS = `
.tsh-admin{color-scheme:light;background:#f1f5f9;color:#0f172a}
.tsh-admin input:not([type="checkbox"]):not([type="radio"]):not([type="file"]):not([type="range"]):not([type="color"]),
.tsh-admin select,
.tsh-admin textarea{background-color:#ffffff !important;color:#0f172a !important;-webkit-text-fill-color:#0f172a;caret-color:#0f172a}
.tsh-admin input::placeholder,
.tsh-admin textarea::placeholder{color:#64748b !important;opacity:1 !important;-webkit-text-fill-color:#64748b}
.tsh-admin select option{color:#0f172a;background:#ffffff}
.tsh-admin label:not(.text-white){color:#1e293b}
.tsh-admin th{color:#334155}
.tsh-admin input:-webkit-autofill{-webkit-text-fill-color:#0f172a;box-shadow:0 0 0 1000px #ffffff inset}
`;

export default function AdminLayout({children}:{children:React.ReactNode}){
 const path=usePathname();
 return <div dir="ltr" className="tsh-admin min-h-screen" style={{colorScheme:"light"}}>
  <style>{ADMIN_CONTRAST_CSS}</style>
  {path!=="/admin"&&<div className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200 px-4 py-2 flex items-center gap-3">
   <Link href="/admin" className="px-3 py-1.5 rounded-full bg-slate-900 text-white text-sm font-bold">← Admin Home</Link>
   <span className="text-xs font-medium text-slate-600 truncate">{path}</span>
  </div>}
  {children}
 </div>;
}
