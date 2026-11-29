"use client";

import { Heart, Mail } from "lucide-react";

import Link from "next/link";
import { HeartPulse, MapPin, Phone } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";

const columns = [
  { title: "Quick Links", links: [["Home", "/"], ["Services", "/#services"], ["About", "/about"], ["Contact", "/contact"]] },
  { title: "Our Services", links: [["Doctors", "/doctors"], ["Hospitals", "/hospitals"], ["Diagnostics", "/diagnostics"], ["Medicines", "/medicines"], ["Ambulance", "/ambulance"], ["Blood Bank", "/blood-bank"]] },
  { title: "Support", links: [["Help Center", "/help"], ["FAQ", "/faq"], ["Privacy Policy", "/privacy"], ["Terms of Service", "/terms"], ["Sitemap", "/site-map"]] },
];

export default function HomeFooter({ logo, hotline }: { logo?: string | null; hotline: string }) {
  const { t } = useLanguage();
  return (
    <footer className="bg-gradient-to-br from-blue-950 via-blue-900 to-emerald-700 text-blue-100 pt-10 pb-6">
      <div className="max-w-6xl mx-auto px-4">
        <div className="grid grid-cols-2 md:grid-cols-[1.1fr_0.8fr_0.9fr_0.9fr_1.3fr] gap-6">
          <div className="col-span-2 md:col-span-1">
            <img src={logo || "/logo.png"} alt="Tshastho" className="h-11 object-contain bg-white rounded-xl px-3 py-1.5" />
            <p className="mt-3 text-sm">{t("w.foot.tag2", "Integrated HealthTech Platform for a Healthier Bangladesh.")}</p>
          </div>
          {columns.map((c) => (
            <div key={c.title}>
              <h4 className="mb-3 text-sm font-bold text-white">{t("w." + c.title, c.title)}</h4>
              <ul className="space-y-2 text-sm">
                {c.links.map(([label, href]) => (<li key={href}><Link href={href} className="hover:text-white">{t("w." + label, label)}</Link></li>))}
              </ul>
            </div>
          ))}
          <div className="col-span-2 md:col-span-1 text-sm space-y-3">
            <h4 className="font-bold text-white">{t("w.Contact Us", "Contact Us")}</h4>
            {hotline && <a href={`tel:${hotline}`} className="flex items-center gap-2"><Phone size={16} />{hotline}</a>}
            <p className="flex items-center gap-2"><MapPin size={16} />{t("w.Rajshahi, Bangladesh", "Rajshahi, Bangladesh")}</p>
            <a href="mailto:hamzahtamim0@gmail.com" className="flex items-center gap-1.5 break-all md:text-xs"><Mail size={16} className="shrink-0" />hamzahtamim0@gmail.com</a>
            <p className="flex items-center gap-2 pt-2 font-black text-white"><HeartPulse size={52} className="text-emerald-300 shrink-0" />{t("w.A Healthier Bangladesh Together", "A Healthier Bangladesh Together")}</p>
          </div>
        </div>
        <div className="mt-8 pt-5 border-t border-white/15 flex flex-col md:flex-row justify-between gap-2 text-sm text-center">
          <p>© {new Date().getFullYear()} Tshastho. {t("foot.rights")}</p>
          <p className="flex items-center justify-center gap-1">{t("w.Designed with", "Designed with")} <Heart size={14} className="fill-red-500 text-red-500" /> {t("w.for a Healthier Bangladesh", "for a Healthier Bangladesh")}</p>
        </div>
      </div>
    </footer>
  );
}
