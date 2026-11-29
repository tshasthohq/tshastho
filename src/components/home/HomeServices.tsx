"use client";

import Link from "next/link";
import { useState } from "react";
import { LayoutGrid, type LucideIcon } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";
import { SOON_ROUTES } from "@/lib/soon";

type Service = { title: string; icon: LucideIcon; desc: string; href: string };
const main = ["/doctors", "/hospitals", "/diagnostics", "/medicines", "/ambulance", "/blood-bank", "/home-care", "/telemedicine", "/vaccination"];
const colors: Record<string, string> = {
  "/doctors": "from-sky-400 to-blue-600", "/hospitals": "from-teal-400 to-emerald-600",
  "/diagnostics": "from-violet-400 to-indigo-600", "/medicines": "from-emerald-400 to-green-600",
  "/ambulance": "from-red-400 to-red-600", "/blood-bank": "from-rose-400 to-red-700",
  "/home-care": "from-cyan-400 to-blue-600", "/telemedicine": "from-blue-400 to-indigo-600",
  "/vaccination": "from-sky-400 to-cyan-600",
};
const card = "relative flex flex-col items-center text-center gap-1 px-0.5 py-2 md:gap-2 md:p-4 rounded-2xl bg-white border border-slate-100 shadow-md shadow-blue-900/5 md:shadow-sm md:shadow-black/10 hover:shadow-lg hover:-translate-y-1 transition";
// mobile e 8 ta ghor: ei 7 ta + More
const phone: Record<string, string> = {
  "/doctors": "max-md:order-1", "/hospitals": "max-md:order-2", "/diagnostics": "max-md:order-3", "/medicines": "max-md:order-4",
  "/telemedicine": "max-md:order-5", "/blood-bank": "max-md:order-6", "/home-care": "max-md:order-7",
};

export default function HomeServices({ services }: { services: Service[] }) {
  const { t } = useLanguage();
  const [all, setAll] = useState(false);
  const first = main.flatMap((h) => services.filter((s) => s.href === h));
  const list = all ? [...first, ...services.filter((s) => !main.includes(s.href))] : first;

  return (
    <section id="services" className="relative z-20 scroll-mt-20 bg-sky-50 pt-3 pb-3 md:pt-0 md:pb-8">
      <div className="max-w-6xl mx-auto px-3 md:px-4">
        <h2 className="sr-only">{t("services.title")}</h2>
        <div className="grid grid-cols-4 md:grid-cols-5 gap-2 md:gap-3 md:p-4 md:rounded-3xl md:bg-white md:shadow-xl md:shadow-blue-500/10">
          {list.map(({ title, icon: Icon, href }) => (
            <Link key={href} href={href} className={`${card} ${phone[href] || (all ? "max-md:order-8" : "max-md:hidden")}`}>
              {SOON_ROUTES.includes(href) && (
                <span className="absolute top-1 end-1 md:top-1.5 md:end-1.5 text-[8px] md:text-[9px] font-bold bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded-full">{t("soon.badge")}</span>
              )}
              {main.includes(href) ? (
                <img src={`/images/icons${href}.webp`} alt="" className="w-11 h-11 md:w-16 md:h-16 object-contain mix-blend-multiply brightness-[1.06]" />
              ) : (
                <span className={`w-11 h-11 md:w-14 md:h-14 rounded-2xl flex items-center justify-center text-white bg-gradient-to-br shadow-lg ${colors[href] || "from-blue-400 to-blue-700"}`}>
                <Icon size={28} strokeWidth={2.2} />
              </span>
              )}
              <span className="text-[11px] leading-tight md:text-sm md:leading-5 font-bold text-blue-950">{t("w." + title, title)}</span>
            </Link>
          ))}
          <button type="button" aria-expanded={all} onClick={() => setAll(!all)} className={`${card} max-md:order-9`}>
            <img src="/images/icons/more.webp" alt="" className="w-11 h-11 md:w-16 md:h-16 object-contain mix-blend-multiply brightness-[1.06]" />
            <span className="text-[11px] leading-tight md:text-sm md:leading-5 font-bold text-blue-950">{all ? t("w.Show Less", "Show Less") : <><span className="md:hidden">{t("w.More", "More")}</span><span className="hidden md:inline">{t("w.More Services", "More Services")}</span></>}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
