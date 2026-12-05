"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Stethoscope, Pill, ClipboardList, User, LayoutGrid, Droplet, Users, Headphones, type LucideIcon } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";
import { useAuth } from "@/hooks/useAuth";

const SHOW = ["/", "/doctors", "/medicines", "/diagnostics", "/hospitals", "/blood-bank", "/ambulance", "/about", "/contact"];

type Item = { href: string; label: string; Icon: LucideIcon; event?: string };

export default function MobileBottomNav() {
  const path = usePathname() || "/";
  const { t } = useLanguage();
  const { user } = useAuth(); // tsh-patient-nav
  if (!SHOW.includes(path)) return null;
  // a logged-in patient gets the patient bottom bar (rendered by the doctors page itself)
  if ((path === "/doctors" || path === "/hospitals") && user?.role === "CUSTOMER") return null; // tsh-patient-hosp

  const blood: Item[] = [
    { href: "/", label: t("w.Home", "Home"), Icon: Home },
    { href: "/#services", label: t("w.Services", "Services"), Icon: LayoutGrid },
    { href: "/blood-bank", label: t("w.Blood Bank", "Blood Bank"), Icon: Droplet },
    { href: "/blood-bank#people", label: t("w.Donor", "Donor"), Icon: Users, event: "bb:donors" },
    { href: "/help", label: t("w.Support", "Support"), Icon: Headphones },
  ];
  const main: Item[] = [
    { href: "/", label: t("nav.home"), Icon: Home },
    { href: "/doctors", label: t("w.Doctors"), Icon: Stethoscope },
    { href: "/medicines", label: t("w.Pharmacy"), Icon: Pill },
    { href: "/dashboard/orders", label: t("nav.orders"), Icon: ClipboardList },
    { href: "/dashboard", label: t("nav.profile"), Icon: User },
  ];
  const items = path === "/blood-bank" ? blood : main;

  return (
    <>
      <div className="h-16 md:hidden" aria-hidden />
      <nav className="fixed bottom-0 inset-x-0 z-40 md:hidden bg-white/90 backdrop-blur-md border-t border-slate-200 pb-[env(safe-area-inset-bottom)]">
        <div className="grid grid-cols-5">
          {items.map(({ href, label, Icon, event }) => {
            const active = path === href;
            return (
              <Link
                key={href}
                href={href}
                onClick={event ? (e) => { e.preventDefault(); window.dispatchEvent(new Event(event)); } : undefined}
                className={`relative flex flex-col items-center justify-center gap-0.5 pt-2.5 pb-2.5 text-[11px] font-semibold ${
                  active ? "text-blue-600" : "text-blue-950/70"
                }`}
              >
                <Icon size={22} strokeWidth={active ? 2.4 : 1.8} />
                <span className="truncate max-w-full px-1">{label}</span>
                {active && <span aria-hidden className="absolute bottom-1 h-[3px] w-8 rounded-full bg-blue-600" />}
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
