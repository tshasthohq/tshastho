"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import RxSettingsEditor from "@/components/doctor/RxSettingsEditor";
import PrescriptionSheet from "@/components/doctor/PrescriptionSheet";
import { RX_DEFAULTS, fetchDoctorRxSettings, saveDoctorRxSettings } from "@/lib/rx-settings";

export default function RxSettingsPage() {
  const [s, setS] = useState<any>(null);
  const [msg, setMsg] = useState(""); const [saving, setSaving] = useState(false);
  useEffect(() => { let live = true; fetchDoctorRxSettings().then((d) => { if (live) setS(d); }); return () => { live = false; }; }, []);
  const save = async () => { setSaving(true); const ok = await saveDoctorRxSettings(s); setSaving(false);
    setMsg(ok ? "✅ সেভ হয়েছে — এখন থেকে নতুন প্রেসক্রিপশন, প্রিন্ট ও রোগীর অনলাইন প্রোফাইলে এই সেটিংসই দেখাবে।" : "⚠ সার্ভারে সেভ হয়নি — এই ডিভাইসে মনে থাকবে, আবার চেষ্টা করুন।"); };
  if (!s) return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950 pb-24" aria-busy="true">
      <div className="px-4 py-4 text-white" style={{ background: "linear-gradient(90deg,#0456A8,#0672CA,#0EA0A9,#20B884)" }}>
        <div className="max-w-5xl mx-auto font-black text-xl">প্রেসক্রিপশন সেটিংস / Rx Settings</div>
      </div>
      <div className="max-w-5xl mx-auto p-3 space-y-4 animate-pulse">
        <div className="h-64 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700" />
        <div className="h-12 w-72 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700" />
        <div className="h-96 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700" />
        <div className="text-sm font-bold text-slate-600 dark:text-slate-300">সেভ করা সেটিংস লোড হচ্ছে… / Loading saved settings…</div>
      </div>
    </div>
  );
  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950 pb-24 print:bg-white print:pb-0 print:min-h-0">
      <div className="print:hidden px-4 py-4 text-white" style={{ background: "linear-gradient(90deg,#0456A8,#0672CA,#0EA0A9,#20B884)" }}>
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
          <div><div className="font-black text-xl">প্রেসক্রিপশন সেটিংস / Rx Settings</div>
          <div className="text-sm text-white/90">A-to-Z সেটিংস একবার সেভ করুন — প্রিন্ট ও রোগীর অনলাইন ভিউতে একই রকম দেখাবে 💚</div></div>
          <Link href="/doctor/prescriptions/new" className="shrink-0 bg-white text-teal-800 font-bold px-4 py-2 rounded-xl text-sm">নতুন Rx</Link>
        </div>
      </div>
      <div className="max-w-5xl mx-auto p-3 space-y-4 print:p-0 print:space-y-0 print:max-w-none">
        <RxSettingsEditor full value={s} onChange={setS} />
        <div className="print:hidden flex flex-wrap gap-2 items-center">
          <button type="button" disabled={saving} onClick={save} className="px-6 py-3 rounded-xl font-black text-white bg-gradient-to-r from-[#0456A8] to-[#20B884] disabled:opacity-60">{saving ? "সেভ হচ্ছে…" : "💾 সেটিংস সেভ করুন / Save Settings"}</button>
          <button type="button" onClick={() => setS({ ...RX_DEFAULTS })} className="px-4 py-3 rounded-xl font-bold bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200">ডিফল্টে ফিরুন</button>
          {msg && <span className="font-bold text-sm text-slate-800 dark:text-slate-100">{msg}</span>}
        </div>
        <div className="print:hidden font-extrabold text-slate-800 dark:text-white">লাইভ প্রিভিউ (উদাহরণ) — সেভ করা সেটিংসে প্রিন্ট এমনই হবে</div>
        <PrescriptionSheet key={JSON.stringify(s)} data={{ preview: true, prescriptionNo: "RX-EXAMPLE", createdAt: new Date().toISOString(), patientName: "উদাহরণ রোগী", ageGender: "45 / Male", weight: "68 kg",
          chiefComplaint: s.lang === "bn" ? "জ্বর, দুর্বলতা" : "Fever, weakness", diagnosis: s.lang === "bn" ? "ভাইরাল জ্বর" : "Viral fever", investigations: "CBC, FBS, HbA1c, Lipid Profile, SGPT, Creatinine",
          advice: s.lang === "bn" ? s.adviceBn : s.adviceEn, adviceBn: s.adviceBn, adviceEn: s.adviceEn, followUpNotes: s.lang === "bn" ? "৭ দিন পর" : "After 7 days", items: [
            { medicineName: "Napa", strength: "500mg", dosageForm: "Tab.", frequency: "1+1+1", duration: "5 days", beforeAfterMeal: "After meal" },
            { medicineName: "Seclo", strength: "20mg", dosageForm: "Cap.", frequency: "1+0+1", duration: "14 days", beforeAfterMeal: "30m Before" }],
          doctorName: "Asst. Prof. Dr. Example", degrees: "MBBS, BCS (Health), FCPS (Medicine)", specialty: "Medicine Specialist",
          hospital: "Rajshahi Medical College Hospital", license: "A-00000", chamber: "Saad Diagnostic Centre, Rajshahi", settings: s }} />
      </div>
    </div>
  );
}
