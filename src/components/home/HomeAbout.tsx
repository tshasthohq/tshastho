"use client";

import HomeStats from "@/components/home/HomeStats";

import { HeartPulse, ShieldPlus } from "lucide-react";

import Link from "next/link";
import { ArrowRight, Building2, CircleCheck, Droplets, Pill, Stethoscope } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";

const points = ["Find Doctors & Hospitals", "Easy Online Booking", "Video Consultation"];
const cards = [
  { title: "Doctors", desc: "Book appointments", href: "/doctors", Icon: Stethoscope },
  { title: "Hospitals", desc: "Find and book", href: "/hospitals", Icon: Building2 },
  { title: "Pharmacy", desc: "Order medicine", href: "/medicines", Icon: Pill },
  { title: "Blood Bank", desc: "Find donors", href: "/blood-bank", Icon: Droplets },
];

export default function HomeAbout() {
  const { t } = useLanguage();
  return (
    <section className="bg-gradient-to-b from-sky-50 to-white py-1 md:py-10">
      <div className="max-w-6xl mx-auto px-3 md:px-4 grid md:grid-cols-[1fr_1.1fr_0.8fr] gap-3 md:gap-6 items-center">
        <div className="max-md:grid max-md:grid-cols-[1fr_1.04fr] max-md:items-center max-md:overflow-hidden max-md:rounded-3xl max-md:bg-gradient-to-br max-md:from-white max-md:to-sky-100 max-md:shadow-lg max-md:shadow-blue-900/10 md:contents">
        <div className="max-md:py-3.5 max-md:pl-3.5">
          <span className="inline-block px-2.5 py-0.5 md:px-3 md:py-1 rounded-full bg-emerald-100 text-emerald-800 text-[10px] md:text-xs font-bold">{t("w.About Tshastho", "About Tshastho")}</span>
          <h2 className="mt-2 text-[17px] md:mt-3 md:text-2xl lg:text-3xl font-black leading-tight md:leading-tight lg:leading-tight text-blue-950">{t("w.Everything You Need for Better Healthcare", "Everything You Need for Better Healthcare")}</h2>
          <p className="mt-1.5 text-[11px] leading-snug md:mt-3 md:text-sm md:leading-5 text-slate-600">{t("w.about.text", "Tshastho connects you with healthcare services, making your life easier and healthier.")}</p>
          <ul className="max-md:hidden mt-4 space-y-2">
            {points.map((p) => (
              <li key={p} className="flex items-center gap-2 text-sm font-semibold text-blue-950"><CircleCheck size={18} className="text-emerald-600" />{t("w." + p, p)}</li>
            ))}
          </ul>
          <Link href="/about" className="mt-2.5 md:mt-5 inline-flex items-center gap-2 px-4 py-2 text-xs md:px-6 md:py-3 md:text-sm rounded-full bg-blue-600 text-white font-bold shadow-lg shadow-blue-600/30">{t("w.Learn More", "Learn More")} <ArrowRight size={16} /></Link>
        </div>
        <div aria-hidden="true" className="self-stretch min-h-[185px] md:self-auto md:min-h-96 bg-contain max-md:bg-[length:100%_auto] max-md:bg-[position:center_bottom] md:bg-center bg-no-repeat md:scale-110"
          style={{ backgroundImage: "url('/images/about-main.webp')" }} />
        </div>
        <HomeStats>
        <div className="max-md:hidden rounded-3xl bg-white p-3 shadow-xl shadow-blue-900/10 divide-y divide-slate-100">
          {cards.map(({ title, desc, href, Icon }) => (
            <Link key={href} href={href} className="flex items-center gap-3 p-3">
              <img src={`/images/icons${href}.webp`} alt="" className="w-11 h-11 shrink-0 object-contain mix-blend-multiply brightness-[1.06]" />
              <span><span className="block font-black text-blue-950">{t("w." + title, title)}</span><span className="block text-xs text-slate-500">{t("w." + desc, desc)}</span></span>
            </Link>
          ))}
        </div>
        </HomeStats>
      </div>
    </section>
  );
}
