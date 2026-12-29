"use client";
import { useEffect, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { parseRxSettings, RX_LABELS, mealLabel, freqLabel, RxLang, saveDoctorRxDefaults, loadRxDetailSettings, saveRxDetailSettings, localizeAdvice, durationLabel, ageGenderLabel, followLabel, rxText } from "@/lib/rx-settings";

export interface RxSheetData {
  prescriptionNo?: string; createdAt?: string; patientName?: string; ageGender?: string; weight?: string; phone?: string;
  chiefComplaint?: string; diagnosis?: string; investigations?: string; advice?: string; followUpDate?: string; followUpNotes?: string;
  items: any[]; doctorName: string; degrees?: string; specialty?: string; hospital?: string; license?: string; chamber?: string; signatureUrl?: string;
  settings?: any; adviceBn?: string; adviceEn?: string; onArchive?: () => Promise<void>; viewer?: "doctor" | "patient"; preview?: boolean;
}
export default function PrescriptionSheet({ data }: { data: RxSheetData }) {
  const saved = parseRxSettings(data.settings);
  const [lang, setLang] = useState<RxLang>(data.viewer === "patient" ? saved.patientLang : saved.lang);
  const [header, setHeader] = useState(saved.header);
  const [footer, setFooter] = useState(saved.footer);
  const [topGap, setTopGap] = useState(saved.topGapMm);
  const [bottomGap, setBottomGap] = useState(saved.bottomGapMm);
  const [only, setOnly] = useState(saved.onlyMedTest);
  const [logoOk, setLogoOk] = useState(true);
  const [archiving, setArchiving] = useState(false); const [confirmArchive, setConfirmArchive] = useState(false); const [archiveError, setArchiveError] = useState("");
  const printedRef = useRef(false);
  // ?lang=en|bn wins over saved language; ?print=true prints AFTER language is applied.
  useEffect(() => {
    const det = data.preview ? null : loadRxDetailSettings(data.prescriptionNo);
    if (det) { const d = parseRxSettings({ ...saved, ...det }); setLang(d.lang); setHeader(d.header); setFooter(d.footer); setOnly(d.onlyMedTest); setTopGap(d.topGapMm); setBottomGap(d.bottomGapMm); }
    const q = new URLSearchParams(window.location.search);
    const qLang = q.get("lang");
    if (qLang === "en" || qLang === "bn") setLang(qLang);
    if (q.get("print") === "true" && !printedRef.current) {
      printedRef.current = true;
      const timer = setTimeout(() => window.print(), 900);
      return () => clearTimeout(timer);
    }
  }, []);
  // Live-preview sync: when the parent settings change (Rx Settings page editor /
  // saved settings arriving after load), toolbar + sheet follow them. Initial
  // mount is skipped so per-prescription detail overrides still win on detail pages.
  const prevSavedRef = useRef<string | null>(null);
  const savedKey = [saved.lang, saved.patientLang, saved.header, saved.footer, saved.onlyMedTest, saved.topGapMm, saved.bottomGapMm].join("|");
  useEffect(() => {
    if (prevSavedRef.current === null && !data.preview) { prevSavedRef.current = savedKey; return; }
    if (prevSavedRef.current === savedKey) return;
    prevSavedRef.current = savedKey;
    setLang(data.viewer === "patient" ? saved.patientLang : saved.lang);
    setHeader(saved.header); setFooter(saved.footer); setOnly(saved.onlyMedTest);
    setTopGap(saved.topGapMm); setBottomGap(saved.bottomGapMm);
  }, [savedKey]);
  const persist = (patch: any) => { if (data.preview) return; const next = parseRxSettings({ ...saved, lang, header, footer, onlyMedTest: only, topGapMm: topGap, bottomGapMm: bottomGap, ...patch }); saveDoctorRxDefaults(next); saveRxDetailSettings(data.prescriptionNo, next); };
  const L = RX_LABELS[lang];
  const tests = (data.investigations || "").split(/[,\n]/).map((t) => t.trim()).filter(Boolean);
  const dense = saved.density === "dense" || (saved.density !== "normal" && (data.items.length > 8 || tests.length > 10));
  const diseases = lang === "bn" ? saved.diseasesBn : saved.diseasesEn;
  const emotion = lang === "bn" ? saved.emotionBn : saved.emotionEn;
  const warning = lang === "bn" ? saved.warningBn : saved.warningEn;
  const tog = (on: boolean) => `px-3 py-1.5 rounded-lg text-xs font-bold border ${on ? "bg-gradient-to-r from-[#0456A8] to-[#20B884] text-white border-transparent" : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-600"}`;
  return (
    <div>
      <style>{`@media print{ @page{size:A4 portrait;margin:0} html,body{margin:0!important;padding:0!important;background:#fff!important;-webkit-print-color-adjust:exact;print-color-adjust:exact} body *:not(:has(.rx-sheet)):not(.rx-sheet):not(.rx-sheet *){display:none!important} body :has(.rx-sheet){margin:0!important;padding:0!important;min-height:0!important;height:auto!important;max-width:none!important;background:#fff!important;box-shadow:none!important;border:0!important} .rx-sheet{position:relative!important;box-shadow:none!important;margin:0 auto!important;width:210mm!important;max-width:100vw!important;height:calc(100vh - 1mm)!important;max-height:296mm!important;min-height:0!important;overflow:hidden!important;page-break-inside:avoid;break-inside:avoid;page-break-after:avoid;break-after:avoid} }`}</style>
      <div className="print:hidden flex flex-wrap gap-2 items-center mb-3 p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
        <button className={tog(lang === "bn")} onClick={() => { setLang("bn"); persist({ lang: "bn" }); }}>বাংলা</button>
        <button className={tog(lang === "en")} onClick={() => { setLang("en"); persist({ lang: "en" }); }}>English</button>
        <button className={tog(header)} onClick={() => { setHeader(!header); setOnly(false); persist({ header: !header, onlyMedTest: false }); }}>Header {header ? "ON" : "OFF"}</button>
        <button className={tog(footer)} onClick={() => { setFooter(!footer); setOnly(false); persist({ footer: !footer, onlyMedTest: false }); }}>Footer {footer ? "ON" : "OFF"}</button>
        <button className={tog(only)} onClick={() => { const v = !only; setOnly(v); if (v) { setHeader(false); setFooter(false); } persist({ onlyMedTest: v, header: v ? false : header, footer: v ? false : footer }); }}>শুধু ওষুধ+টেস্ট {only ? "ON" : "OFF"}</button>
        <label className="text-xs font-bold text-slate-600 dark:text-slate-300">Top gap mm <input type="number" min={0} max={80} value={topGap} onChange={(e) => { const v = Number(e.target.value); setTopGap(v); persist({ topGapMm: v }); }} className="w-16 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-2 py-1" /></label>
        <label className="text-xs font-bold text-slate-600 dark:text-slate-300">Bottom gap mm <input type="number" min={0} max={80} value={bottomGap} onChange={(e) => { const v = Number(e.target.value); setBottomGap(v); persist({ bottomGapMm: v }); }} className="w-16 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-2 py-1" /></label>
        <button className={tog(true)} onClick={() => window.print()}>Print / PDF (A4)</button>
        {data.onArchive && !confirmArchive && <button type="button" disabled={archiving} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 bg-red-50 text-red-700" onClick={() => { setArchiveError(""); setConfirmArchive(true); }}>{lang === "bn" ? "আর্কাইভ / মুছুন" : "Archive / Delete"}</button>}
        {data.onArchive && confirmArchive && <span className="flex items-center gap-2 text-xs font-bold text-red-700">{lang === "bn" ? "নিশ্চিত আর্কাইভ করবেন?" : "Archive for sure?"}
          <button type="button" disabled={archiving} className="px-3 py-1.5 rounded-lg bg-red-600 text-white" onClick={async () => { setArchiving(true); setArchiveError(""); try { await data.onArchive!(); } catch { setArchiveError(lang === "bn" ? "আর্কাইভ হয়নি — আবার চেষ্টা করুন" : "Archive failed — try again"); } finally { setArchiving(false); } }}>{archiving ? "…" : (lang === "bn" ? "হ্যাঁ, আর্কাইভ" : "Yes, archive")}</button>
          <button type="button" disabled={archiving} className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700" onClick={() => setConfirmArchive(false)}>{lang === "bn" ? "বাতিল" : "Cancel"}</button></span>}
        {archiveError && <span className="text-xs font-bold text-red-600">{archiveError}</span>}
      </div>
      {saved.caseHistory && (
        <div className="print:hidden mb-3 p-4 rounded-2xl bg-amber-50 dark:bg-slate-900 border border-amber-200 dark:border-slate-700 text-sm text-slate-800 dark:text-slate-100 whitespace-pre-wrap">
          <div className="font-extrabold mb-1">{L.caseSaved}</div>{saved.caseHistory}
        </div>
      )}
      <div className="rx-sheet relative mx-auto bg-[#fffdf5] text-slate-900 shadow-xl flex flex-col" style={{ width: "210mm", maxWidth: "100%", minHeight: "297mm", padding: `${8 + topGap}mm 10mm ${8 + bottomGap}mm`, boxSizing: "border-box", fontSize: dense ? 11 : 12.5, lineHeight: 1.35 }}>
        {header && !only && (<>
          {saved.showBranding && <div className="rounded-xl text-white px-4 py-2 flex items-center justify-between" style={{ background: "linear-gradient(90deg,#0456A8,#0672CA,#0EA0A9,#20B884,#47C799)" }}>
            <div className="flex items-center gap-2">{logoOk ? <span className="bg-white rounded-lg px-2 py-1 inline-flex"><img src="/logo.png" alt="Tshastho" onError={() => setLogoOk(false)} style={{ height: dense ? 22 : 26, width: "auto", objectFit: "contain", printColorAdjust: "exact", WebkitPrintColorAdjust: "exact" }} /></span> : <span className="font-black text-lg">tshastho.com</span>}<span className="font-black text-sm">tshastho.com</span></div>
            <div className="text-[11px] font-semibold">Connected Healthcare. Trusted Care.{saved.showTee ? " 💚" : ""}</div>
          </div>}
          <div className="text-center mt-2">
            <div className="font-black" style={{ fontSize: dense ? 18 : 21 }}>{rxText(data.doctorName, lang)}</div>
            {data.degrees && <div className="text-[11px]">{rxText(data.degrees, lang)}</div>}
            {data.specialty && <div className="font-bold text-[#0672CA]">{rxText(data.specialty, lang)}</div>}
            {data.hospital && <div className="text-[11px]">{rxText(data.hospital, lang)}</div>}
          </div>
          {diseases && <div className="mt-2 rounded-lg bg-[#0b2a4a] text-amber-200 text-center font-bold px-3 py-1.5" style={{ fontSize: dense ? 11 : 12 }}>{L.treats}: {rxText(diseases, lang)}</div>}
          {saved.showVerified && <div className="mt-1.5 text-center text-[11px] font-bold text-emerald-700">✓ {L.verified} · {L.genuine}{data.prescriptionNo ? ` · ${data.prescriptionNo}` : ""}{data.license ? ` · ${lang === "bn" ? "বিএমডিসি" : "BMDC"} ${rxText(data.license, lang)}` : ""}</div>}
        </>)}
        {only ? <div className="mt-1 pb-1.5 border-b border-slate-300 text-[11px] text-slate-600">{[rxText(data.patientName, lang), ageGenderLabel(data.ageGender, lang), data.createdAt ? new Date(data.createdAt).toLocaleDateString(lang === "bn" ? "bn-BD" : "en-GB") : ""].filter(Boolean).join(" · ")}</div>
        : <div className="flex flex-wrap gap-x-6 gap-y-1 mt-2 pb-2 border-b-2 border-[#0EA0A9] font-semibold">
          <span>{L.patient}: {rxText(data.patientName, lang) || "—"}</span>
          {data.ageGender && <span>{L.age}: {ageGenderLabel(data.ageGender, lang)}</span>}
          {data.weight && <span>{L.weight}: {rxText(data.weight, lang)}</span>}
          {data.phone && <span>📞 {rxText(data.phone, lang)}</span>}
          <span className="ml-auto">{L.date}: {data.createdAt ? new Date(data.createdAt).toLocaleDateString(lang === "bn" ? "bn-BD" : "en-GB") : ""}</span>
        </div>}
        <div className={only ? "grid grid-cols-1 gap-3 mt-3" : "grid grid-cols-[1fr_1.6fr] gap-4 mt-3"}>
          <div className="space-y-2.5 min-w-0">
            {!only && data.chiefComplaint && <div><div className="font-extrabold text-[#0456A8]">{L.complaint}</div><div className="whitespace-pre-wrap">{rxText(data.chiefComplaint, lang)}</div></div>}
            {!only && data.diagnosis && <div><div className="font-extrabold text-[#0456A8]">{L.diagnosis}</div><div className="whitespace-pre-wrap font-semibold">{rxText(data.diagnosis, lang)}</div></div>}
            {tests.length > 0 && <div>{!only && <div className="font-extrabold text-[#0456A8]">{L.tests} ({lang === "bn" ? String(tests.length).replace(/\d/g, d => "০১২৩৪৫৬৭৮৯"[Number(d)]) : tests.length})</div>}
              <div className="grid grid-cols-2 gap-1 mt-1">{tests.map((t, i) => <div key={i} className="rounded-md bg-blue-50 border border-blue-100 px-1.5 py-0.5" style={{ fontSize: dense ? 9.5 : 11 }}>{lang === "bn" ? String(i + 1).replace(/\d/g, d => "০১২৩৪৫৬৭৮৯"[Number(d)]) : i + 1}. {rxText(t, lang)}</div>)}</div></div>}
            {!only && saved.showAdvice && (data.advice || data.adviceBn || data.adviceEn) && <div><div className="font-extrabold text-emerald-700">{L.advice}</div><div className="whitespace-pre-wrap">{localizeAdvice(lang === "bn" ? (data.adviceBn ?? data.advice) : (data.adviceEn ?? data.advice), lang, saved)}</div></div>}
          </div>
          <div className="min-w-0">
            {!only && <div className="font-serif font-black text-[#0456A8]" style={{ fontSize: dense ? 20 : 24 }}>℞</div>}
            <div className={dense ? "grid grid-cols-2 gap-1.5" : "space-y-1.5"}>
              {data.items.map((it: any, i: number) => (
                <div key={i} className="rounded-lg border border-teal-100 bg-white px-2 py-1.5 break-inside-avoid">
                  <div className="font-extrabold">{lang === "bn" ? String(i + 1).replace(/\d/g, d => "০১২৩৪৫৬৭৮৯"[Number(d)]) : i + 1}. {rxText([it.route || it.dosageForm || "", it.medicineName, it.strength || ""].filter(Boolean).join(" "), lang)}</div>
                  <div className="text-slate-700">{[freqLabel(it.frequency, lang), rxText(it.dosage, lang), mealLabel(it.beforeAfterMeal, lang), durationLabel(it.duration, lang), rxText(it.instructions, lang)].filter(Boolean).join(" · ")}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
        {!only && saved.showWarning && warning && <div className="mt-3 rounded-lg bg-red-50 border border-red-200 text-red-800 px-3 py-1.5 font-semibold">⚠ {L.warning}: {rxText(warning, lang)}</div>}
        {!only && saved.showFollowUp && (data.followUpDate || data.followUpNotes) && <div className="mt-2 font-bold">{L.follow}: {rxText(data.followUpDate, lang)} {followLabel(data.followUpNotes, lang)} — {L.bring}</div>}
        {footer && !only && (<div className="mt-auto pt-2 border-t border-slate-300">
          <div className="flex items-end justify-between gap-4">
            <div className="text-center">{saved.showQr && data.prescriptionNo && <QRCodeSVG value={`https://tshastho.com/verify/rx/${data.prescriptionNo}`} size={dense ? 52 : 64} />}{saved.showQr && <div className="text-[9px]">{L.scan}</div>}</div>
            <div className="flex-1 text-center font-semibold text-emerald-800">{rxText(emotion, lang)}{saved.showBranding && <div className="text-[10px] text-slate-500 mt-1 flex items-center justify-center gap-1.5">{logoOk && <img src="/logo.png" alt="Tshastho" onError={() => setLogoOk(false)} style={{ height: 16, width: "auto", objectFit: "contain", printColorAdjust: "exact", WebkitPrintColorAdjust: "exact" }} />}<span>tshastho.com · Connected Healthcare. Trusted Care.{saved.showTee ? " 💚" : ""}</span></div>}</div>
            <div className="text-center w-36">{saved.showSignature && data.signatureUrl ? <img src={data.signatureUrl} alt="signature" className="h-10 mx-auto object-contain" /> : <div className="h-10" />}<div className="border-t border-slate-500 text-[10px] font-bold">{rxText(data.doctorName, lang)}<br />{L.sign}</div></div>
          </div>
          {saved.showChamber && data.chamber && <div className="text-center text-[11px] mt-1.5 font-semibold">{L.chamber}: {rxText(data.chamber, lang)}</div>}
        </div>)}
        {saved.showBranding && (only || (!header && !footer)) && (
          <div aria-hidden="true" className="absolute flex items-center gap-1 bg-white/90 rounded-md px-1.5 py-0.5 pointer-events-none" style={{ right: "6mm", bottom: `${4 + bottomGap}mm` }}>
            {logoOk ? <img src="/logo.png" alt="Tshastho" onError={() => setLogoOk(false)} style={{ height: 14, width: "auto", objectFit: "contain", printColorAdjust: "exact", WebkitPrintColorAdjust: "exact" }} /> : null}
            <span className="font-black text-slate-500" style={{ fontSize: 8 }}>tshastho.com</span>
          </div>
        )}
      </div>
    </div>
  );
}
