"use client";
import { RxSettings, ADVICE_TEMPLATES, saveDoctorRxDefaults, localizeAdvice } from "@/lib/rx-settings";
export default function RxSettingsEditor({ value, onChange, advice, setAdvice, full }: { value: RxSettings; onChange: (v: RxSettings) => void; advice?: string; setAdvice?: (s: string) => void; full?: boolean }) {
  const s = value; const set = (p: Partial<RxSettings>) => { const next = { ...s, ...p }; if (next.onlyMedTest) { next.header = false; next.footer = false; } onChange(next); saveDoctorRxDefaults(next); };
  const inp = "w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-3 py-2 text-sm";
  const lbl = "text-xs font-bold text-slate-600 dark:text-slate-300";
  const tog = (on: boolean) => `px-3 py-2 rounded-xl text-sm font-bold border ${on ? "bg-gradient-to-r from-[#0456A8] to-[#20B884] text-white border-transparent" : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-600"}`;
  return (
    <div className="rounded-2xl border border-teal-200 dark:border-teal-800 bg-teal-50/60 dark:bg-slate-900 p-4 space-y-3 print:hidden">
      <div className="font-extrabold text-slate-800 dark:text-white">প্রেসক্রিপশন সেটিংস / Prescription Settings</div>
      <div className="flex flex-wrap gap-2 items-center">
        <span className={lbl}>ভাষা / Language:</span>
        <button type="button" className={tog(s.lang === "bn")} onClick={() => { set({ lang: "bn" }); if (setAdvice && advice) setAdvice(localizeAdvice(advice, "bn", s)); }}>বাংলা</button>
        <button type="button" className={tog(s.lang === "en")} onClick={() => { set({ lang: "en" }); if (setAdvice && advice) setAdvice(localizeAdvice(advice, "en", s)); }}>English</button>
        <span className={lbl}>নিজের প্যাডে প্রিন্ট:</span>
        <button type="button" className={tog(s.header)} onClick={() => set({ header: !s.header, onlyMedTest: false })}>Header {s.header ? "ON" : "OFF"}</button>
        <button type="button" className={tog(s.footer)} onClick={() => set({ footer: !s.footer, onlyMedTest: false })}>Footer {s.footer ? "ON" : "OFF"}</button>
        <button type="button" className={tog(s.onlyMedTest)} onClick={() => set({ onlyMedTest: !s.onlyMedTest })}>শুধু ওষুধ+টেস্ট {s.onlyMedTest ? "ON" : "OFF"}</button><span className={lbl}>সেটিংস ডাক্তারের ডিফল্ট হিসেবে মনে থাকবে</span>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <label className={lbl}>উপরে ফাঁকা জায়গা (mm)<input type="number" min={0} max={80} className={inp} value={s.topGapMm} onChange={(e) => set({ topGapMm: Number(e.target.value) })} /></label>
        <label className={lbl}>নিচে ফাঁকা জায়গা (mm)<input type="number" min={0} max={80} className={inp} value={s.bottomGapMm} onChange={(e) => set({ bottomGapMm: Number(e.target.value) })} /></label>
      </div>
      <div className="grid md:grid-cols-2 gap-3">
        <label className={lbl}>যেসব রোগের চিকিৎসা দেন (বাংলা, এক লাইন)<input className={inp} placeholder="ডায়াবেটিস | প্রেশার | থাইরয়েড | গ্যাস্ট্রিক" value={s.diseasesBn} onChange={(e) => set({ diseasesBn: e.target.value })} /></label>
        <label className={lbl}>Treats (English, one line)<input className={inp} placeholder="Diabetes • Pressure • Thyroid • Gastric" value={s.diseasesEn} onChange={(e) => set({ diseasesEn: e.target.value })} /></label>
        <label className={lbl}>ভালোবাসার লাইন (বাংলা)<textarea rows={2} className={inp} value={s.emotionBn} onChange={(e) => set({ emotionBn: e.target.value })} /></label>
        <label className={lbl}>Caring line (English)<textarea rows={2} className={inp} value={s.emotionEn} onChange={(e) => set({ emotionEn: e.target.value })} /></label>
        <label className={lbl}>সতর্ক সংকেত (বাংলা)<textarea rows={2} className={inp} value={s.warningBn} onChange={(e) => set({ warningBn: e.target.value })} /></label>
        <label className={lbl}>Warning signs (English)<textarea rows={2} className={inp} value={s.warningEn} onChange={(e) => set({ warningEn: e.target.value })} /></label>
      </div>
      {full && (<>
      <div className="flex flex-wrap gap-2 items-center"><span className={lbl}>রোগীর অনলাইন ভাষা / Patient view:</span>
        <button type="button" className={tog(s.patientLang === "bn")} onClick={() => set({ patientLang: "bn" })}>বাংলা</button>
        <button type="button" className={tog(s.patientLang === "en")} onClick={() => set({ patientLang: "en" })}>English</button>
        <span className={lbl}>কাগজ / Paper: A4</span>
        <span className={lbl}>ঘনত্ব / Density:</span>
        {(["auto","normal","dense"] as const).map(d => <button key={d} type="button" className={tog(s.density === d)} onClick={() => set({ density: d })}>{d === "auto" ? "Auto (12 ওষুধ+20 টেস্ট)" : d}</button>)}
      </div>
      <div className="flex flex-wrap gap-2">
        {([["showBranding","Tshastho লোগো ব্র্যান্ডিং"],["showTee","Tee 💚"],["showQr","QR যাচাই"],["showSignature","স্বাক্ষর"],["showChamber","চেম্বার"],["showVerified","যাচাইকৃত লাইন"],["showWarning","সতর্ক সংকেত"],["showFollowUp","পরবর্তী সাক্ষাৎ"],["showAdvice","পরামর্শ"]] as const).map(([k,label]) => (
          <button key={k} type="button" className={tog((s as any)[k])} onClick={() => set({ [k]: !(s as any)[k] } as any)}>{label} {(s as any)[k] ? "ON" : "OFF"}</button>))}
      </div>
      <div className="grid md:grid-cols-2 gap-3">
        <label className={lbl}>ডিফল্ট পরামর্শ (বাংলা)<textarea rows={3} className={inp} value={s.adviceBn} onChange={(e) => set({ adviceBn: e.target.value })} /></label>
        <label className={lbl}>Default advice (English)<textarea rows={3} className={inp} value={s.adviceEn} onChange={(e) => set({ adviceEn: e.target.value })} /></label>
      </div>
      </>)}
      {setAdvice && <div className="flex flex-wrap gap-1.5">{ADVICE_TEMPLATES.map((t, i) => (
        <button key={i} type="button" className="text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-teal-300 text-teal-800 dark:text-teal-200"
          onClick={() => setAdvice(((advice || "") + "\n" + (s.lang === "bn" ? t.bn : t.en)).trim())}>+ {s.lang === "bn" ? t.bn : t.en}</button>))}
      </div>}
      {!full && <label className={lbl}>কেস হিস্ট্রি — শুধু সেভ হবে, প্রিন্টে কখনো আসবে না
        <textarea rows={4} className={inp} placeholder="Chief complaints, HTN/DM, allergy, BP/pulse, examination…" value={s.caseHistory} onChange={(e) => set({ caseHistory: e.target.value })} /></label>}
    </div>
  );
}
