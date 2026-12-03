"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { Home, Calendar, ShoppingBag, Receipt, FileText, User, X } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useNotifications } from "@/hooks/useNotifications";
import { useBranding } from "@/hooks/useBranding";
import { useLanguage } from "@/i18n/LanguageProvider";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import PatientMenu, { isActive } from "@/components/patient/PatientMenu";
import PatientFooter from "@/components/patient/PatientFooter";
import { useArt } from "@/components/patient/art";
import { PatientShellContext } from "@/components/patient/shell";

const BOTTOM = [
  { href: "/dashboard", k: "dn.home", label: "Home", Icon: Home },
  { href: "/dashboard/appointments", k: "dn.appointments", label: "Appointments", Icon: Calendar },
  { href: "/dashboard/orders", k: "dn.orders", label: "Orders", Icon: ShoppingBag },
  { href: "/dashboard/dues", k: "dn.dues", label: "Dues", Icon: Receipt },
  { href: "/dashboard/prescriptions", k: "dh.svc.prescriptions", label: "Prescriptions", Icon: FileText },
  { href: "/dashboard/profile", k: "dn.profile", label: "Profile", Icon: User },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "";
  const { user, loading: authLoading, logout } = useAuth();
  const { unread, notifications, loading: notifLoading, markRead } = useNotifications();
  const { branding } = useBranding();
  const { t: tr } = useLanguage();
  const [menu, setMenu] = useState(false);
  const [appointments, setAppointments] = useState<any[] | null | undefined>(undefined);
  const whiteLogo = useArt("/images/dash/logo-white.webp");

  const reloadAppointments = useCallback(() => {
    fetch("/api/appointments/list", { cache: "no-store", credentials: "include" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => setAppointments(d.appointments || []))
      .catch(() => setAppointments((old) => old ?? null));
  }, []);

  // page bodlale abar ane, jate cancel/reschedule er por purono tothyo na thake
  useEffect(() => { reloadAppointments(); setMenu(false); }, [pathname, reloadAppointments]);

  useEffect(() => {
    if (!menu) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setMenu(false); };
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = old; window.removeEventListener("keydown", onKey); };
  }, [menu]);

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-slate-500">{tr("dn.loading", "Loading...")}</p>
      </div>
    );
  }

  const home = pathname === "/dashboard";
  // print korar memo page e side menu thakbe na
  const bare = pathname.endsWith("/memo");

  // an uploaded brand logo stays on a white card; the default logo has a white version for the blue menu
  const logo = (
    <Link href="/" className="block" onClick={() => setMenu(false)}>
      {!branding.logo && whiteLogo !== false ? (
        <img src="/images/dash/logo-white.webp" alt="Tshastho" className="h-12 w-full object-contain object-left rtl:object-right" />
      ) : (
        <span className="block bg-white rounded-2xl px-3 py-2.5">
          <img src={branding.logo || "/logo.png"} alt="Tshastho" className="h-9 w-full object-contain" />
        </span>
      )}
    </Link>
  );

  return (
    <PatientShellContext.Provider
      value={{ user, logout, unread, notifications, notifLoading, markRead, appointments, reloadAppointments, openMenu: () => setMenu(true) }}
    >
      <div
        className={`min-h-screen pb-24 print:pb-0 ${bare ? "" : "lg:pb-0"}`}
        style={{ background: "linear-gradient(180deg,#dbeafe 0%,#eff6ff 38%,#f8fafc 100%)" }}
      >
        <div className={bare ? "" : `lg:flex print:block ${home ? "" : "lg:min-h-screen"}`}>
          {!bare && (
            <aside className="hidden lg:block print:hidden! shrink-0 w-60 2xl:w-64 z-40 rounded-ee-3xl bg-gradient-to-b from-[#06245c] via-[#0a2f78] to-[#041a45]">
              <div className="sticky top-0 max-h-screen overflow-y-auto flex flex-col">
                <div className="px-4 pt-4 pb-3">{logo}</div>
                <PatientMenu />
              </div>
            </aside>
          )}
          <div className="min-w-0 flex-1">
            <main className={home ? "" : "max-w-4xl mx-auto p-4 print:pb-0"}>{children}</main>
          </div>
        </div>
        {home && <PatientFooter />}

        {menu && (
          <div className="fixed inset-0 z-[70] lg:hidden print:hidden" role="dialog" aria-modal="true" aria-label={tr("pt.menu", "Patient menu")}>
            <button type="button" aria-label={tr("pt.close", "Close menu")} onClick={() => setMenu(false)} className="absolute inset-0 w-full bg-slate-950/50" />
            <div className="absolute inset-y-0 end-0 w-[82%] max-w-xs flex flex-col overflow-y-auto bg-gradient-to-b from-[#06245c] via-[#0a2f78] to-[#041a45] shadow-2xl">
              <div className="flex items-center gap-2 p-3">
                <div className="flex-1 min-w-0">{logo}</div>
                <LanguageSwitcher />
                <button type="button" autoFocus aria-label={tr("pt.close", "Close menu")} onClick={() => setMenu(false)} className="h-11 w-11 shrink-0 rounded-xl bg-white/10 text-white flex items-center justify-center">
                  <X size={20} />
                </button>
              </div>
              <PatientMenu onNavigate={() => setMenu(false)} />
            </div>
          </div>
        )}

        <nav className={`fixed bottom-0 inset-x-0 z-50 bg-white/95 backdrop-blur-xl border-t border-white/70 rounded-t-3xl shadow-[0_-8px_30px_rgba(30,64,175,0.12)] pb-[env(safe-area-inset-bottom)] print:hidden ${bare ? "" : "lg:hidden"}`}>
          <div className="max-w-2xl mx-auto flex justify-between px-1">
            {BOTTOM.map(({ href, k, label, Icon }) => {
              const active = isActive(pathname, href);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`relative min-w-0 flex-auto flex flex-col items-center gap-1 px-0.5 pt-2.5 pb-2.5 ${active ? "text-blue-600" : "text-slate-500"}`}
                >
                  <span className="relative">
                    <Icon size={22} strokeWidth={active ? 2.5 : 1.8} />
                    {/* onno page e thakle notun notification er chinho Home e */}
                    {href === "/dashboard" && !home && unread > 0 && (
                      <span className="absolute -top-0.5 -end-1 w-2.5 h-2.5 rounded-full bg-red-500 border-2 border-white" />
                    )}
                  </span>
                  <span className="max-w-full truncate text-[clamp(9px,2.65vw,11.5px)] tracking-tight font-bold">{tr(k, label)}</span>
                  {active && <span aria-hidden className="absolute bottom-0.5 h-[3px] w-8 rounded-full bg-blue-600" />}
                </Link>
              );
            })}
          </div>
        </nav>
      </div>
    </PatientShellContext.Provider>
  );
}
