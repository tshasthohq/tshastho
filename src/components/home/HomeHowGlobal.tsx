"use client";

import Link from "next/link";
import { ArrowRight, CalendarCheck, Globe, Plane, Search, Video } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";

const steps = [
  { n: 1, Icon: Search, color: "bg-blue-600" },
  { n: 2, Icon: CalendarCheck, color: "bg-emerald-500" },
  { n: 3, Icon: Video, color: "bg-sky-500" },
];

export default function HomeHowGlobal() {
  const { t } = useLanguage();
  return (
    <section className="bg-white py-3 md:py-8">
      <div className="max-w-6xl mx-auto px-3 md:px-4 grid md:grid-cols-2 gap-3 md:gap-5">
        <div className="md:rounded-3xl md:bg-gradient-to-br md:from-sky-50 md:to-blue-50 md:p-6 md:shadow-lg md:shadow-blue-900/5 text-center">
          <span className="max-md:hidden inline-block mb-2 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">{t("w.Simple Steps", "Simple Steps")}</span>
          <h2 className="flex items-center justify-center gap-3 text-lg md:text-2xl font-black text-blue-950"><span aria-hidden="true" className="md:hidden h-0.5 w-12 rounded-full bg-emerald-400" />{t("how.title")}<span aria-hidden="true" className="md:hidden h-0.5 w-12 rounded-full bg-emerald-400" /></h2>
          <p className="mt-0.5 md:mt-1 text-[11px] md:text-sm text-slate-600">{t("how.sub")}</p>
          <div className="mt-2 md:mt-6 grid grid-cols-3 gap-3 max-md:rounded-2xl max-md:bg-white max-md:border max-md:border-slate-100 max-md:px-2 max-md:pt-4 max-md:pb-3 max-md:shadow-lg max-md:shadow-blue-900/10">
            {steps.map(({ n, Icon, color }) => (
              <div key={n} className="relative">
                {n < 3 && <ArrowRight aria-hidden="true" size={18} className="absolute -right-3 top-3 max-md:size-3.5 md:top-5 text-blue-900" />}
                <span className={`relative mx-auto w-11 h-11 md:w-14 md:h-14 rounded-2xl ${color} text-white flex items-center justify-center shadow-lg`}><Icon size={26} className="max-md:size-5" /><span className="absolute -top-2 -left-2 w-5 h-5 md:w-6 md:h-6 rounded-full bg-white text-blue-700 text-[11px] md:text-xs font-black flex items-center justify-center shadow">{n}</span></span>
                <div>
                <h3 className="mt-2 md:mt-3 text-[13px] md:text-sm font-black text-blue-950">{String(t("how.s" + n)).replace(/^[0-9০-৯]+[.।)]\s*/, "")}</h3>
                <p className="mt-0.5 md:mt-1 text-[10.5px] leading-snug md:text-xs md:leading-4 text-slate-500">{t("how.d" + n)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-950 via-blue-800 to-sky-600 p-4 md:p-8 text-white shadow-xl">
          <div aria-hidden="true" className="absolute inset-0 bg-cover bg-right" style={{ backgroundImage: "url('/images/global.webp')" }} />
          <div aria-hidden="true" className="absolute inset-y-0 left-0 w-full bg-gradient-to-r from-blue-950 via-blue-950/60 md:via-blue-950/80 to-transparent" />
          <div className="relative max-w-[84%] md:max-w-[62%]"><span className="inline-block mb-2 px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 text-xs font-bold">{t("soon.badge")}</span>
            <h2 className="text-lg md:text-2xl lg:text-3xl font-black leading-tight md:leading-tight lg:leading-tight">{t("glob.h1")} {t("glob.h2")}</h2>
            <p className="mt-1.5 text-[11px] leading-snug md:mt-3 md:text-sm md:leading-5 text-blue-100">{t("glob.p")}</p>
            <Link href="/international" className="whitespace-nowrap mt-2.5 md:mt-5 inline-flex items-center gap-2 px-4 py-2 text-xs md:px-6 md:py-3 md:text-sm rounded-full bg-white text-blue-950 font-bold">{t("glob.cta")} <ArrowRight size={16} /></Link>
          </div>
        </div>
      </div>
    </section>
  );
}
