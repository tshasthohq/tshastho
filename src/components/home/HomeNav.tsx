"use client";

import Link from "next/link";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { ChevronDown, Menu, Search, X } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";
import LanguageSwitcher from "@/components/LanguageSwitcher";

const services = [
  ["Find Doctors", "/doctors"], ["Hospitals", "/hospitals"], ["Pharmacy", "/medicines"], ["Diagnostics", "/diagnostics"],
  ["Ambulance", "/ambulance"], ["Blood Bank", "/blood-bank"], ["Telemedicine", "/telemedicine"], ["Home Care", "/home-care"],
];

function Drop({ label, items }: { label: string; items: string[][] }) {
  const { t } = useLanguage();
  return (
    <div className="relative group">
      <button type="button" className="flex items-center gap-1 py-2 hover:text-blue-600">{t("w." + label, label)} <ChevronDown size={14} /></button>
      <div className="invisible opacity-0 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100 transition absolute left-0 top-full w-48 p-2 rounded-2xl bg-white shadow-xl">
        {items.map(([name, href]) => (
          <Link key={href} href={href} className="block px-3 py-2 rounded-lg hover:bg-blue-50">{t("w." + name, name)}</Link>
        ))}
      </div>
    </div>
  );
}

export default function HomeNav({ logo }: { logo?: string | null }) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const path = usePathname() || "/";
  const link = "hover:text-blue-600 transition-colors";
  const here = "text-blue-600 border-b-2 border-blue-600 py-1";
  const onService = path !== "/" && services.some(([, href]) => href !== "/doctors" && path.startsWith(href));
  return (
    <nav className="fixed top-0 w-full z-50 bg-white/90 backdrop-blur-md shadow-sm">
      <div className="max-w-6xl mx-auto px-4 h-16 md:h-20 flex items-center justify-between gap-3">
        <Link href="/" className="min-w-0">
          <img src={logo || "/logo.png"} alt="Tshastho" className="h-10 md:h-11 w-auto object-contain" />
        </Link>
        <div className="hidden md:flex items-center gap-3 lg:gap-8 text-[13px] lg:text-sm font-semibold text-blue-950">
          <Link href="/" className={path === "/" ? here : link}>{t("w.Home", "Home")}</Link>
          <div className="relative group">
            <button type="button" className={`flex items-center gap-1 ${onService ? here : `py-2 ${link}`}`}>{t("w.Services", "Services")} <ChevronDown size={14} /></button>
            <div className="invisible opacity-0 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100 transition absolute left-0 top-full w-48 p-2 rounded-2xl bg-white shadow-xl">
              {services.map(([label, href]) => (
                <Link key={href} href={href} className="block px-3 py-2 rounded-lg hover:bg-blue-50">{t("w." + label, label)}</Link>
              ))}
            </div>
          </div>
          <Drop label="About" items={[["About Us", "/about"], ["Contact", "/contact"]]} />
          <Link href="/doctors" className={link}>{t("w.Doctors", "Doctors")}</Link>
          <Drop label="Resources" items={[["Help Center", "/help"], ["FAQ", "/faq"], ["Sitemap", "/site-map"], ["Privacy Policy", "/privacy"], ["Terms of Service", "/terms"]]} />
          <Link href="/contact" className={link}>{t("w.Contact", "Contact")}</Link>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Link href="/doctors" aria-label={t("nav.search", "Search")} className="hidden lg:block p-2 text-blue-700"><Search size={20} /></Link>
          <span aria-hidden="true" className="hidden lg:block w-px h-6 bg-slate-200" />
          <LanguageSwitcher />
          <Link href="/login" className="max-md:hidden px-3 md:px-5 py-2 rounded-full md:bg-sky-50 text-sm font-bold text-blue-950">{t("nav.login")}</Link>
          <Link href="/register" className="max-md:hidden px-4 md:px-6 py-2.5 rounded-full bg-blue-600 text-white text-sm font-bold shadow-lg shadow-blue-600/30">{t("w.Register", "Register")}</Link>
          <button type="button" aria-label={t("px.57f5f5ef", "Menu")} aria-expanded={open} onClick={() => setOpen(!open)} className="md:hidden p-2 rounded-xl bg-slate-100">
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>
      {open && (
        <div className="md:hidden grid grid-cols-2 gap-2 p-4 border-t border-slate-100 bg-white">
          {[...services, ["About", "/about"], ["Contact", "/contact"]].map(([label, href]) => (
            <Link key={href} href={href} onClick={() => setOpen(false)} className="px-4 py-3 rounded-xl bg-slate-50 text-sm font-semibold">{t("w." + label, label)}</Link>
          ))}
          {[["Help Center", "/help"], ["FAQ", "/faq"]].map(([label, href]) => (
            <Link key={href} href={href} onClick={() => setOpen(false)} className="px-4 py-3 rounded-xl bg-slate-50 text-sm font-semibold">{t("w." + label, label)}</Link>
          ))}
          <Link href="/login" onClick={() => setOpen(false)} className="px-4 py-3 rounded-full bg-sky-50 text-center text-sm font-bold text-blue-950">{t("nav.login")}</Link>
          <Link href="/register" onClick={() => setOpen(false)} className="px-4 py-3 rounded-full bg-blue-600 text-center text-sm font-bold text-white">{t("w.Register", "Register")}</Link>
        </div>
      )}
    </nav>
  );
}
