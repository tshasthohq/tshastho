"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home, Calendar, Video, FileText, ShoppingBag, Receipt, Wallet, MessageSquare, FolderHeart, ShieldCheck,
  Droplet, Ambulance, ClipboardCheck, Globe, Bell, Settings, Headphones, LogOut, Plane, ArrowRight, type LucideIcon,
} from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";
import { SOON_ROUTES } from "@/lib/soon";
import { usePatientShell, upcomingAppointments } from "./shell";

type Item = { href: string; k: string; label: string; Icon: LucideIcon };

const ITEMS: Item[] = [
  { href: "/dashboard", k: "nav.dashboard", label: "Dashboard", Icon: Home },
  { href: "/dashboard/appointments", k: "ap.title", label: "My Appointments", Icon: Calendar },
  { href: "/dashboard/telemedicine", k: "trust.b", label: "Video Consultation", Icon: Video },
  { href: "/dashboard/prescriptions", k: "dh.myRx", label: "My Prescriptions", Icon: FileText },
  { href: "/dashboard/orders", k: "pt.orders", label: "Pharmacy Orders", Icon: ShoppingBag },
  { href: "/dashboard/dues", k: "dh.dues", label: "My Dues", Icon: Receipt },
  { href: "/wallet", k: "dh.wallet", label: "My Wallet", Icon: Wallet },
  { href: "/ambulance", k: "w.Ambulance", label: "Ambulance", Icon: Ambulance },
  { href: "/blood-bank", k: "w.Blood Bank", label: "Blood Bank", Icon: Droplet },
  { href: "/dashboard/medical-history", k: "dh.svc.healthrecords", label: "Health Records", Icon: FolderHeart },
  { href: "/dashboard/consents", k: "cs.title", label: "Doctor Access", Icon: ShieldCheck },
  { href: "/dashboard/chat", k: "pt.messages", label: "Messages", Icon: MessageSquare },
  { href: "/packages", k: "pt.packages", label: "Health Packages", Icon: ClipboardCheck },
  { href: "/international", k: "w.International", label: "International Care", Icon: Globe },
  { href: "/dashboard/notifications", k: "dn.notifications", label: "Notifications", Icon: Bell },
  { href: "/dashboard/profile", k: "pt.settings", label: "Profile & Settings", Icon: Settings },
  { href: "/help", k: "pt.help", label: "Help & Support", Icon: Headphones },
];

export function isActive(pathname: string, href: string) {
  return href === "/dashboard" ? pathname === href : pathname === href || pathname.startsWith(href + "/");
}

export default function PatientMenu({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname() || "";
  const { t, locale } = useLanguage();
  const { unread, appointments, logout } = usePatientShell();
  const counts: Record<string, number> = {
    "/dashboard/appointments": upcomingAppointments(appointments).length,
    "/dashboard/notifications": unread,
  };

  const row = ({ href, k, label, Icon }: Item) => {
    const active = isActive(pathname, href);
    const count = counts[href] || 0;
    return (
      <li key={href}>
        <Link
          href={href}
          onClick={onNavigate}
          aria-current={active ? "page" : undefined}
          className={`flex items-center gap-2.5 h-11 lg:h-9 lg:[@media(max-height:820px)]:h-8 px-3 rounded-xl text-[13.5px] font-semibold transition-colors ${
            active ? "bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-lg shadow-blue-950/40" : "text-blue-100/90 hover:bg-white/10 hover:text-white"
          }`}
        >
          <Icon size={18} className="shrink-0" />
          <span className="truncate">{locale === "en" ? label : t(k, label)}</span>
          {count > 0 && (
            <span className={`ms-auto min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-black flex items-center justify-center ${href.endsWith("notifications") ? "bg-red-500 text-white" : "bg-sky-400 text-blue-950"}`}>
              {count > 9 ? "9+" : count}
            </span>
          )}
          {SOON_ROUTES.includes(href) && (
            <span className="ms-auto text-[9px] font-bold bg-white/10 text-amber-200 px-1.5 py-0.5 rounded-full">{t("soon.badge", "Soon")}</span>
          )}
        </Link>
      </li>
    );
  };

  return (
    <nav aria-label={t("pt.menu", "Patient menu")} className="flex-1 flex flex-col px-3 pb-3">
      <ul className="space-y-0.5">{ITEMS.map(row)}</ul>
      <button
        type="button"
        onClick={logout}
        className="mt-0.5 shrink-0 flex items-center gap-2.5 h-11 lg:h-9 lg:[@media(max-height:820px)]:h-8 px-3 rounded-xl text-[13.5px] font-semibold text-blue-100/90 hover:bg-red-500/20 hover:text-white transition-colors"
      >
        <LogOut size={18} className="rtl:rotate-180" /> {t("pf.logout", "Log Out")}
      </button>

      {/* lomba screen e sudhu dekhabe, jate menu chapa na pore */}
      <Link
        href="/international"
        onClick={onNavigate}
        className="hidden lg:[@media(min-height:920px)]:block shrink-0 mt-2 relative overflow-hidden rounded-2xl p-3.5 min-h-[108px] bg-blue-900 border border-white/10"
      >
        <img src="/images/global.webp" alt="" className="absolute inset-0 w-full h-full object-cover object-right opacity-80" onError={(e) => { e.currentTarget.style.display = "none"; }} />
        <div className="absolute inset-0 bg-gradient-to-r from-blue-950/90 to-blue-950/10" />
        <div className="relative">
          <Plane size={18} className="absolute end-0 top-0 text-sky-200" />
          <p className="text-white text-sm font-black leading-snug max-w-[130px]">{t("dh.global", "Global Healthcare")}</p>
          <span className="mt-2 inline-flex items-center gap-1 bg-white text-blue-700 text-[11px] font-bold px-3 py-1 rounded-full">
            {t("soon.title", "Coming Soon")} <ArrowRight size={12} className="rtl:rotate-180" />
          </span>
        </div>
      </Link>
    </nav>
  );
}
