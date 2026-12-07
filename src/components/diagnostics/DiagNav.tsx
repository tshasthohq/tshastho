"use client";
import { useState } from "react";
import Link from "next/link";
import { Home, Stethoscope, Building2, Pill, TestTube, Bell, ChevronDown } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useNotifications } from "@/hooks/useNotifications";
import { useLanguage } from "@/i18n/LanguageProvider";
import LanguageSwitcher from "@/components/LanguageSwitcher";

function Bell2() {
  const { unread } = useNotifications({ sound: false });
  return (
    <Link href="/dashboard/notifications" aria-label="Notifications" className="relative h-11 w-11 rounded-full bg-white shadow-sm border border-slate-100 flex items-center justify-center text-blue-700 hover:bg-blue-50">
      <Bell size={21} />
      {unread > 0 && <span className="absolute -top-1 -end-1 min-w-[19px] h-[19px] px-1 rounded-full bg-red-500 text-white text-[11px] font-bold flex items-center justify-center ring-2 ring-white">{unread > 99 ? "99+" : unread}</span>}
    </Link>
  );
}

export default function DiagNav() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [more, setMore] = useState(false);
  const link = "h-11 px-4 rounded-full flex items-center gap-2 text-[14.5px] font-semibold text-slate-700 hover:bg-white/70 whitespace-nowrap";
  const moreItems: [string, string][] = [["/blood-bank", t("w.Blood Bank", "Blood Bank")], ["/ambulance", t("nav.ambulance", "Ambulance")], ["/home-care", t("nav.homeCare", "Home Care")], ["/vaccination", t("nav.vaccination", "Vaccination")], ["/insurance", t("nav.insurance", "Insurance")], ["/faq", t("nav.faq", "FAQ")]];
  return (
    <header className="sticky top-0 z-50 bg-white/85 backdrop-blur-md border-b border-slate-200/60">
      <div className="max-w-[1680px] mx-auto px-4 @min-[1240px]:px-6 @min-[1280px]:px-8 h-[76px] flex items-center gap-4 @max-[1239px]:justify-between">
        <Link href="/" className="shrink-0"><img src="/logo.png" alt="Tshastho" className="h-11 w-auto object-contain" /></Link>
        <nav className="flex-1 hidden @min-[1240px]:flex items-center justify-center gap-1">
          <Link href="/" className={link}><Home size={18} className="text-blue-600" />{t("nav.home", "Home")}</Link>
          <Link href="/doctors" className={link}><Stethoscope size={18} className="text-blue-600" />{t("w.Doctors", "Doctors")}</Link>
          <Link href="/hospitals" className={link}><Building2 size={18} className="text-blue-600" />{t("w.Hospitals", "Hospitals")}</Link>
          <Link href="/diagnostics" aria-current="page" className="h-11 px-5 rounded-full flex items-center gap-2 text-[14.5px] font-bold text-white bg-gradient-to-r from-blue-700 to-blue-500 shadow-md shadow-blue-600/30"><TestTube size={18} />{t("w.Diagnostics", "Diagnostics")}</Link>
          <Link href="/medicines" className={link}><Pill size={18} className="text-blue-600" />{t("w.Pharmacy", "Pharmacy")}</Link>
          <div className="relative" onMouseLeave={() => setMore(false)}>
            <button type="button" onClick={() => setMore((v) => !v)} aria-expanded={more} aria-haspopup="menu" className={link}>{t("nav.more", "More")}<ChevronDown size={16} className={`text-slate-500 transition ${more ? "rotate-180" : ""}`} /></button>
            {more && (
              <div role="menu" className="absolute start-0 top-full pt-2 z-50"><div className="w-48 rounded-2xl bg-white border border-slate-100 shadow-xl p-1.5">
                {moreItems.map(([h, l]) => <Link key={h} href={h} role="menuitem" onClick={() => setMore(false)} className="block px-3.5 py-2.5 rounded-xl text-[14px] font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-700">{l}</Link>)}
              </div></div>
            )}
          </div>
        </nav>
        <div className="shrink-0 flex items-center gap-2.5">
          <LanguageSwitcher />
                    {user ? (<>
            <Bell2 />
            <Link href="/dashboard" className="h-11 pe-3 ps-1.5 rounded-full bg-white border border-slate-100 shadow-sm flex items-center gap-2 text-sm font-bold text-slate-800">
              <span className="h-8 w-8 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center overflow-hidden">{user.avatarUrl ? <img src={user.avatarUrl} alt="" className="h-full w-full object-cover" /> : (user.name || "U").charAt(0).toUpperCase()}</span>
              <ChevronDown size={16} className="text-slate-500" />
            </Link>
          </>) : (<>
            <Link href="/login" className="h-11 px-4 rounded-full flex items-center text-sm font-bold text-slate-700 hover:bg-white/70">{t("nav.login", "Login")}</Link>
            <Link href="/register" className="h-11 px-6 rounded-full flex items-center text-sm font-bold text-white bg-blue-600 shadow-md shadow-blue-600/25 hover:bg-blue-700">{t("nav.signup", "Sign up")}</Link>
          </>)}
        </div>
      </div>
    </header>
  );
}
