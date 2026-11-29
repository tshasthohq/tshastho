"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Save, ShieldAlert } from "lucide-react";
import { useT } from "@/i18n/doctor-extra";
import { REGIONS, getRegion, AGENT_COMMISSION_NOTE } from "@/lib/region/presets";

const card = "bg-white rounded-2xl border border-slate-200 p-4 shadow-sm";
const inp = "w-full px-4 py-3 border border-slate-300 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-blue-500 outline-none bg-white";
const lbl = "text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1 block";
const chip = (on: boolean) => "px-3 py-1.5 rounded-lg text-xs font-bold border " + (on ? "bg-blue-600 text-white border-blue-600" : "bg-white text-slate-600 border-slate-200");
const LANGS: [string, string][] = [["en", "English"], ["bn", "বাংলা"], ["hi", "हिन्दी"], ["ur", "اردو"], ["ms", "Melayu"], ["ar", "العربية"]];
const DATES = ["DD/MM/YYYY", "MM/DD/YYYY", "YYYY-MM-DD"];

export default function PracticeSettingsPage() {
  const T = useT();
  const router = useRouter();
  const [f, setF] = useState<any>(null);
  const [saved, setSaved] = useState(true);
  const [msg, setMsg] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/doctor/practice-settings", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => { setF(d.settings || null); setSaved(!!d.saved); })
      .catch(() => setMsg(T("Failed")));
  }, []);

  const region = getRegion(f?.regionCode);

  const pickRegion = (code: string) => {
    const r = getRegion(code);
    setF({ ...f, regionCode: r.code, currency: r.currency, timezone: r.timezone, dateFormat: r.dateFormat, language: r.language, defaultBookingMode: r.bookingMode, feeCollector: r.feeCollector, reportVisitFreeDays: r.reportVisitFreeDays });
    setMsg(T("Region defaults applied. Review and save."));
  };

  const save = async () => {
    setSaving(true); setMsg("");
    try {
      const r = await fetch("/api/doctor/practice-settings", { method: "PUT", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify(f) });
      const d = await r.json().catch(() => ({}));
      if (r.ok) { setSaved(true); setMsg(T("Saved")); } else setMsg(d.message || d.error || T("Failed"));
    } catch { setMsg(T("Internet lagbe")); }
    setSaving(false);
  };

  if (!f) return <div className="p-10 text-center text-sm text-slate-400">{T("Loading...")}</div>;

  return (
    <div className="min-h-screen bg-slate-50 pb-28">
      <div className="bg-white border-b border-slate-200 px-4 py-3">
        <div className="max-w-3xl mx-auto flex items-center gap-3">
          <button onClick={() => router.back()} className="p-2 hover:bg-slate-100 rounded-lg"><ArrowLeft size={20} /></button>
          <h1 className="font-bold text-slate-800 flex-1">{T("Practice Settings")}</h1>
        </div>
      </div>

      <div className="max-w-3xl mx-auto p-4 space-y-4">
        {msg && <div className="rounded-xl bg-blue-50 border border-blue-100 text-blue-700 text-sm px-4 py-3">{msg}</div>}
        {!saved && <div className="rounded-xl bg-amber-50 border border-amber-100 text-amber-700 text-xs font-semibold px-4 py-3">{T("Not saved yet. Showing Bangladesh defaults.")}</div>}

        <div className={card}>
          <label className={lbl}>{T("Region")}</label>
          <div className="flex flex-wrap gap-2">{REGIONS.map((r) => (<button key={r.code} type="button" onClick={() => pickRegion(r.code)} className={chip(f.regionCode === r.code)}>{r.name}</button>))}</div>
          <p className="text-xs text-slate-500 mt-3">{T("Privacy law")}: {region.privacyLabel}</p>
        </div>

        <div className={card + " space-y-4"}>
          <div className="grid grid-cols-2 gap-3">
            <div><label className={lbl}>{T("Currency")}</label><input className={inp} maxLength={3} value={f.currency} onChange={(e) => setF({ ...f, currency: e.target.value.toUpperCase() })} /></div>
            <div><label className={lbl}>{T("Timezone")}</label><input className={inp} value={f.timezone} onChange={(e) => setF({ ...f, timezone: e.target.value })} /></div>
          </div>
          <div>
            <label className={lbl}>{T("Date format")}</label>
            <div className="flex flex-wrap gap-2">{DATES.map((d) => (<button key={d} type="button" onClick={() => setF({ ...f, dateFormat: d })} className={chip(f.dateFormat === d)}>{d}</button>))}</div>
          </div>
          <div>
            <label className={lbl}>{T("Language")}</label>
            <div className="flex flex-wrap gap-2">{LANGS.map(([c, n]) => (<button key={c} type="button" onClick={() => setF({ ...f, language: c })} className={chip(f.language === c)}>{n}</button>))}</div>
          </div>
        </div>

        <div className={card + " space-y-4"}>
          <div>
            <label className={lbl}>{T("Booking mode")}</label>
            <div className="flex gap-2">
              <button type="button" onClick={() => setF({ ...f, defaultBookingMode: "SERIAL" })} className={chip(f.defaultBookingMode === "SERIAL")}>{T("Serial (token)")}</button>
              <button type="button" onClick={() => setF({ ...f, defaultBookingMode: "SLOT" })} className={chip(f.defaultBookingMode === "SLOT")}>{T("Time slot")}</button>
            </div>
          </div>
          <div>
            <label className={lbl}>{T("Who collects the fee")}</label>
            <div className="flex gap-2">
              <button type="button" onClick={() => setF({ ...f, feeCollector: "RECEPTION" })} className={chip(f.feeCollector === "RECEPTION")}>{T("Reception / assistant")}</button>
              <button type="button" onClick={() => setF({ ...f, feeCollector: "DOCTOR" })} className={chip(f.feeCollector === "DOCTOR")}>{T("Doctor")}</button>
            </div>
          </div>
          <div>
            <label className={lbl}>{T("Free report-visit days")}</label>
            <input className={inp} type="number" min={0} max={90} inputMode="numeric" value={f.reportVisitFreeDays} onChange={(e) => setF({ ...f, reportVisitFreeDays: Number(e.target.value) || 0 })} />
          </div>
          <div>
            <label className={lbl}>{region.licenseLabel}</label>
            <input className={inp} value={f.licenseNumber || ""} onChange={(e) => setF({ ...f, licenseNumber: e.target.value })} />
          </div>
        </div>

        <div className={card}>
          <label className="flex items-center gap-2 text-sm font-semibold text-slate-700"><input type="checkbox" checked={!!f.agentCommissionEnabled} onChange={(e) => setF({ ...f, agentCommissionEnabled: e.target.checked })} /> {T("Enable agent commission")}</label>
          <div className="mt-3 flex gap-2 rounded-xl bg-amber-50 border border-amber-100 p-3 text-xs text-amber-800"><ShieldAlert size={16} className="shrink-0 mt-0.5" /><span>{AGENT_COMMISSION_NOTE}</span></div>
        </div>
      </div>

      <div className="fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-200 px-4 py-3">
        <div className="max-w-3xl mx-auto">
          <button disabled={saving} onClick={save} className="w-full py-3 rounded-xl bg-blue-600 text-white font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-50"><Save size={16} /> {saving ? T("Saving...") : T("Save settings")}</button>
        </div>
      </div>
    </div>
  );
}
