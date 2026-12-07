"use client";
import Link from "next/link";
import { ChevronRight, FileText, Globe, Lock, ShieldCheck } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";
import { LOCALES } from "@/i18n/dictionaries";
import { CARD, SubPage } from "@/components/profile/shared";

export default function AppSettingsPage() {
  const { t, locale, setLocale } = useLanguage();
  return (
    <SubPage title={t("pf.appSet", "App Settings")} subtitle={t("pf.appSetSub", "Customize your app experience")}>
      <section className={`${CARD} p-4`}>
        <h2 className="flex items-center gap-2 text-[17px] font-black text-blue-950"><Globe size={20} className="text-blue-600" />{t("nav.language", "Language")}</h2>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {LOCALES.map((l) => (
            <button key={l.code} type="button" onClick={() => setLocale(l.code)} aria-pressed={locale === l.code} className={`h-12 rounded-2xl border text-[14px] font-bold px-3 truncate ${locale === l.code ? "bg-blue-600 border-blue-600 text-white" : "bg-white border-slate-200 text-slate-700"}`}>{l.name}</button>
          ))}
        </div>
      </section>
      <section className={`${CARD} divide-y divide-slate-100`}>
        {([[Lock, t("pf.accSec", "Account Security"), "/dashboard/profile/security"], [ShieldCheck, t("dh.privacy", "Doctor Access & Privacy"), "/dashboard/consents"], [FileText, t("auth.privacy", "Privacy Policy"), "/privacy"], [FileText, t("auth.terms", "Terms of Service"), "/terms"]] as [typeof Lock, string, string][]).map(([I, l, h]) => (
          <Link key={h} href={h} className="flex items-center gap-3 px-4 py-3.5 active:bg-slate-50"><I size={20} className="text-blue-600" /><b className="flex-1 text-[14px] text-slate-900">{l}</b><ChevronRight size={16} className="text-slate-400 rtl:rotate-180" /></Link>
        ))}
      </section>
    </SubPage>
  );
}
