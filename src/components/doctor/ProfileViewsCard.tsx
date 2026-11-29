'use client';
import { useEffect, useState } from 'react';
import { useLanguage } from "@/i18n/LanguageProvider";

export default function ProfileViewsCard() {
  const { t: tr } = useLanguage();
  const [d, setD] = useState<any>(null);
  useEffect(() => {
    fetch('/api/doctor/profile-views', { credentials: 'include' })
      .then((r) => r.json()).then((j) => j.success && setD(j)).catch(() => {});
  }, []);
  if (!d) return null;
  const diff = d.views.thisWeek - d.views.lastWeek;
  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4">
      <p className="text-xs font-semibold text-slate-500 mb-3">{tr("px.0ac24bfb", "Profile Analytics (last 7 days)")}</p>
      <div className="grid grid-cols-3 gap-3 text-center">
        <div><p className="text-2xl font-extrabold text-blue-700">{d.views.thisWeek}</p><p className="text-[11px] text-slate-500">{tr("px.7c0b9013", "Profile views")}</p></div>
        <div><p className="text-2xl font-extrabold text-emerald-600">{d.bookings.thisWeek}</p><p className="text-[11px] text-slate-500">{tr("px.135229c7", "Bookings")}</p></div>
        <div><p className="text-2xl font-extrabold text-slate-700">{d.views.total}</p><p className="text-[11px] text-slate-500">{tr("px.da6d7fd2", "Total views")}</p></div>
      </div>
      <p className="text-[11px] text-slate-400 mt-3">
        {diff === 0 ? tr("px.63b1ea9b", "Same as last week") : `${diff > 0 ? '+' : ''}${diff} vs last week`}
        {d.views.trackingSince ? ` · tracking since ${new Date(d.views.trackingSince).toLocaleDateString()}` : ''}
      </p>
    </div>
  );
}
