"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Building2, Star, Stethoscope, Users } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";

const icons: Record<string, typeof Star> = { patients: Users, doctors: Stethoscope, hospitals: Building2, rating: Star };

export default function HomeStats({ children }: { children: ReactNode }) {
  const { t } = useLanguage();
  const [stats, setStats] = useState<{ key: string; value: string; label: string }[]>([]);
  useEffect(() => {
    fetch("/api/home-stats").then((r) => (r.ok ? r.json() : null)).then((d) => setStats(d?.stats || [])).catch(() => {});
  }, []);
  if (!stats.length) return <>{children}</>;
  return (
    <div className="max-md:flex max-md:divide-x rounded-2xl md:rounded-3xl bg-gradient-to-b from-sky-50 to-blue-50 p-2 md:p-3 shadow-xl shadow-blue-900/10 md:divide-y divide-blue-100">
      {stats.map(({ key, value, label }) => {
        const Icon = icons[key] || Star;
        return (
          <div key={key} className="flex max-md:flex-1 max-md:flex-col max-md:text-center items-center gap-1 md:gap-4 p-1 md:p-3">
            <Icon size={32} className="max-md:size-6 text-blue-600 shrink-0" />
            <div><p className="text-base md:text-2xl font-black text-blue-950">{value}</p><p className="text-[10px] leading-tight md:text-xs md:leading-4 text-slate-600">{t("w." + label, label)}</p></div>
          </div>
        );
      })}
    </div>
  );
}
