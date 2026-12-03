"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Bell } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useNotifications } from "@/hooks/useNotifications";
import { useLanguage } from "@/i18n/LanguageProvider";
import LanguageSwitcher from "@/components/LanguageSwitcher";

function Bell2() {
  const { unread } = useNotifications({ sound: false });
  return (
    <Link href="/dashboard/notifications" aria-label="Notifications" className="relative h-10 w-10 shrink-0 rounded-full flex items-center justify-center text-blue-700 active:bg-blue-50">
      <Bell size={23} />
      {unread > 0 && <span className="absolute top-0 end-0 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white">{unread > 99 ? "99+" : unread}</span>}
    </Link>
  );
}

/** Top bar of the phone doctor pages: logo (or back button), language, bell, avatar. */
export default function MobileTopBar({ back = false, fallback = "/doctors" }: { back?: boolean; fallback?: string }) {
  const router = useRouter();
  const { user } = useAuth();
  const { t, dir } = useLanguage();
  const goBack = () => {
    try {
      if (window.history.length > 1 && (!document.referrer || document.referrer.startsWith(window.location.origin))) { router.back(); return; }
    } catch {}
    router.push(fallback);
  };
  return (
    <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b border-slate-200/60">
      <div className="h-[60px] px-3 flex items-center gap-1.5">
        {back && (
          <button type="button" onClick={goBack} aria-label={t("nav.back", "Back")} className="h-10 w-10 -ms-1 shrink-0 rounded-full flex items-center justify-center text-slate-800 active:bg-slate-100">
            <ArrowLeft size={22} className={dir === "rtl" ? "rotate-180" : ""} />
          </button>
        )}
        <Link href="/" className="shrink min-w-0"><img src="/logo.png" alt="Tshastho" className="h-8 w-auto object-contain" /></Link>
        <div className="ms-auto flex items-center gap-1 shrink-0">
          <LanguageSwitcher />
          {user ? (
            <>
              <Bell2 />
              <Link href="/dashboard" aria-label={t("nav.dashboard", "Dashboard")} className="h-10 w-10 shrink-0 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center overflow-hidden ring-2 ring-white shadow">
                {user.avatarUrl ? <img src={user.avatarUrl} alt="" className="w-full h-full object-cover" /> : (user.name || "U").charAt(0).toUpperCase()}
              </Link>
            </>
          ) : (
            <Link href="/login" className="h-9 px-4 rounded-full bg-blue-600 text-white text-sm font-bold flex items-center shadow-md shadow-blue-600/25 whitespace-nowrap">{t("nav.login", "Login")}</Link>
          )}
        </div>
      </div>
    </header>
  );
}
