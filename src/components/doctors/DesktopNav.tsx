"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Search, Stethoscope, Building2, Pill, Droplet, TestTube, Bell } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useNotifications } from "@/hooks/useNotifications";
import { useLanguage } from "@/i18n/LanguageProvider";
import LanguageSwitcher from "@/components/LanguageSwitcher";

function Bell2() {
  const { unread } = useNotifications({ sound: false });
  return (
    <Link href="/dashboard/notifications" aria-label="Notifications" className="relative h-11 w-11 rounded-full bg-white border border-slate-200 shadow-sm flex items-center justify-center text-slate-700 hover:text-blue-600">
      <Bell size={20} />
      {unread > 0 && <span className="absolute -top-1 -end-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">{unread > 99 ? "99+" : unread}</span>}
    </Link>
  );
}

const ROLE: Record<string, string> = { CUSTOMER: "Patient", DOCTOR: "Doctor", SUPER_ADMIN: "Admin" };

/** Top bar for the desktop (lg+) doctor pages. */
export default function DesktopNav({ onSearch, initialSearch = "" }: { onSearch?: (q: string) => void; initialSearch?: string }) {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [q, setQ] = useState(initialSearch);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (onSearch) onSearch(q.trim());
    else window.location.href = "/doctors" + (q.trim() ? `?q=${encodeURIComponent(q.trim())}` : "");
  };
  const link = "inline-flex items-center gap-1.5 px-1 xl:px-2 py-2 text-sm font-semibold text-slate-700 hover:text-blue-600 whitespace-nowrap";
  return (
    <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b border-slate-200/60">
      <div className="max-w-[1680px] mx-auto px-4 xl:px-8 h-[76px] flex items-center gap-3 xl:gap-6">
        <Link href="/" className="shrink-0"><img src="/logo.png" alt="Tshastho" className="h-10 xl:h-11 w-auto object-contain" /></Link>
        <form onSubmit={submit} className="relative flex-1 xl:max-w-[360px] max-w-[150px] min-w-[120px]">
          <Search size={18} className="absolute start-4 top-1/2 -translate-y-1/2 text-blue-600 pointer-events-none" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("dd.navSearch", "Search doctors, specialties...")}
            className="w-full h-11 ps-11 pe-4 rounded-full bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </form>
        <nav className="flex items-center gap-1 xl:gap-3 min-w-0">
          <Link href="/doctors" className="inline-flex items-center gap-2 h-11 px-3.5 xl:px-4 rounded-full bg-blue-600 text-white text-sm font-bold shadow-md shadow-blue-600/25 whitespace-nowrap"><Stethoscope size={18} />{t("w.Find Doctors", "Find Doctors")}</Link>
          <Link href="/hospitals" title="Hospitals" aria-label="Hospitals" className={link}><Building2 size={17} className="text-blue-600" /><span className="max-xl:hidden">Hospitals</span></Link>
          <Link href="/medicines" title="Pharmacy" aria-label="Pharmacy" className={link}><Pill size={17} className="text-blue-600" /><span className="max-xl:hidden">{t("w.Pharmacy", "Pharmacy")}</span></Link>
          <Link href="/blood-bank" className={link + " max-xl:!hidden"}><Droplet size={17} className="text-blue-600" /><span className="max-xl:hidden">{t("w.Blood Bank", "Blood Bank")}</span></Link>
          <Link href="/diagnostics" className={link + " max-xl:!hidden"}><TestTube size={17} className="text-blue-600" />{t("w.Diagnostics", "Diagnostics")}</Link>
        </nav>
        <div className="ms-auto flex items-center gap-2 xl:gap-3 shrink-0">
          <LanguageSwitcher />
          {user ? (
            <>
              <Bell2 />
              <Link href="/dashboard" className="flex items-center gap-2.5 ps-1.5 pe-4 h-12 rounded-full bg-white border border-slate-200 shadow-sm hover:shadow">
                <span className="h-9 w-9 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center overflow-hidden text-sm">
                  {user.avatarUrl ? <img src={user.avatarUrl} alt="" className="w-full h-full object-cover" /> : (user.name || "U").charAt(0).toUpperCase()}
                </span>
                <span className="leading-tight text-start hidden xl:block max-w-[150px]">
                  <span className="block text-sm font-bold text-slate-900 truncate">{user.name}</span>
                  <span className="block text-xs text-slate-500">{ROLE[user.role] || t("nav.dashboard", "Dashboard")}</span>
                </span>
              </Link>
            </>
          ) : (
            <>
              <Link href="/login" className="text-sm font-bold text-slate-700 hover:text-blue-600 px-2">{t("nav.login", "Login")}</Link>
              <Link href="/register" className="bg-blue-600 text-white px-6 py-2.5 rounded-full text-sm font-bold shadow-lg shadow-blue-500/30">{t("nav.signup", "Sign up")}</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
