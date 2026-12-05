"use client";
import Link from "next/link";
import { Home, Calendar, ShoppingBag, Receipt, FileText, User } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useLanguage } from "@/i18n/LanguageProvider";

const ITEMS = [
  { href: "/dashboard", k: "dn.home", label: "Home", Icon: Home },
  { href: "/dashboard/appointments", k: "dn.appointments", label: "Appointments", Icon: Calendar },
  { href: "/dashboard/orders", k: "dn.orders", label: "Orders", Icon: ShoppingBag },
  { href: "/dashboard/dues", k: "dn.dues", label: "Dues", Icon: Receipt },
  { href: "/dashboard/prescriptions", k: "dh.svc.prescriptions", label: "Prescriptions", Icon: FileText },
  { href: "/dashboard/profile", k: "dn.profile", label: "Profile", Icon: User },
];

/** Same bottom bar as the patient dashboard, shown on the phone doctor pages when a patient is logged in. */
export default function PatientBottomNav({ active: activeIdx = 0 }: { active?: number | null } = {}) {
  const { user } = useAuth();
  const { t } = useLanguage();
  if (!user || user.role !== "CUSTOMER") return null;
  return (
    <>
      <div className="h-[76px]" aria-hidden />
      <nav data-patient-nav className="fixed bottom-0 inset-x-0 z-50 bg-white/95 backdrop-blur-xl border-t border-white/70 rounded-t-3xl shadow-[0_-8px_30px_rgba(30,64,175,0.12)] pb-[env(safe-area-inset-bottom)] print:hidden">
        <div className="max-w-2xl mx-auto flex justify-between px-1">
          {ITEMS.map(({ href, k, label, Icon }, i) => {
            const active = i === activeIdx; // doctor pages sit under Home; hospital pages highlight nothing
            return (
              <Link key={href} href={href} className={`relative min-w-0 flex-auto flex flex-col items-center gap-1 px-0.5 pt-2.5 pb-2.5 ${active ? "text-blue-600" : "text-slate-500"}`}>
                <Icon size={22} strokeWidth={active ? 2.5 : 1.8} />
                <span className="max-w-full truncate text-[clamp(9px,2.65vw,11.5px)] tracking-tight font-bold">{t(k, label)}</span>
                {active && <span aria-hidden className="absolute bottom-0.5 h-[3px] w-8 rounded-full bg-blue-600" />}
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
