"use client";
import Link from "next/link";
import { useBranding } from "@/hooks/useBranding";
import { useLanguage } from "@/i18n/LanguageProvider";

const LINKS = [
  ["/about", "w.About", "About Us"],
  ["/#services", "nav.services", "Services"],
  ["/help", "pt.helpCenter", "Help Center"],
  ["/faq", "pt.faq", "FAQ"],
  ["/privacy", "w.Privacy Policy", "Privacy Policy"],
  ["/terms", "w.Terms of Service", "Terms of Service"],
];

/** Desktop footer of the patient dashboard (phones have the bottom menu instead). */
export default function PatientFooter() {
  const { branding } = useBranding();
  const { t, locale } = useLanguage();
  return (
    <footer className="hidden lg:flex print:hidden! flex-wrap items-center gap-x-6 gap-y-2 px-8 py-2.5 bg-white/80 border-t border-blue-100 text-xs text-slate-500">
      <Link href="/"><img src={branding.logo || "/logo.png"} alt="Tshastho" className="h-10 object-contain" /></Link>
      <nav className="flex flex-wrap items-center justify-center mx-auto font-semibold text-blue-900 divide-x divide-blue-200 rtl:divide-x-reverse">
        {LINKS.map(([href, k, label]) => (
          <Link key={href} href={href} className="px-4 xl:px-6 py-1 leading-none hover:text-blue-600">{locale === "en" ? label : t(k, label)}</Link>
        ))}
      </nav>
      <span>© {new Date().getFullYear()} Tshastho. {t("pt.rights", "All rights reserved.")}</span>
    </footer>
  );
}
