"use client";
import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";

const TEMPLATES: any[] = [
  { category: "Cardiology", title: "Echocardiography Report", findings: "M-Mode / 2D:\nLV dimension: Normal\nLVEF: [__]%\nValves: Normal, no significant regurgitation/stenosis\nPericardium: No effusion\nChambers: Normal size", impression: "Normal echocardiogram. LVEF [__]%." },
  { category: "Cardiology", title: "ECG Report", findings: "Rate: [__] bpm, Rhythm: Sinus rhythm\nAxis: Normal\nPR / QRS / QTc: Within normal limit\nST-T: No significant change", impression: "Normal ECG." },
  { category: "Sonology", title: "Ultrasonography of Whole Abdomen", findings: "Liver: Normal size and echotexture, no focal lesion\nGallbladder: Normal, no stone\nPancreas / Spleen: Normal\nKidneys: Both normal, no stone/hydronephrosis\nUrinary bladder: Normal\nNo free fluid", impression: "Normal ultrasonogram of whole abdomen." },
  { category: "Sonology", title: "Ultrasonography of Pregnancy Profile", findings: "Single live intrauterine fetus\nFHR: [__] bpm\nCRL / BPD / FL: [__]\nPlacenta: [__]\nLiquor: Adequate\nEDD by USG: [__]", impression: "Single live intrauterine pregnancy of [__] weeks maturity." },
  { category: "Radiology", title: "X-Ray Chest P/A View", findings: "Lung fields: Clear, no consolidation\nCardiac shadow: Normal size\nCostophrenic angles: Clear\nBony thorax: Normal", impression: "Normal chest X-ray." },
  { category: "Radiology", title: "CT Scan of Head", findings: "Brain parenchyma: No hemorrhage/infarct\nVentricles: Normal\nMidline: No shift\nBones: Normal", impression: "Normal CT scan of head." },
  { category: "Radiology", title: "MRI of Brain", findings: "Brain parenchyma: Normal signal\nNo mass, infarct or hemorrhage\nVentricles and sulci: Normal", impression: "Normal MRI of brain." },
];
const blank = () => ({ id: "", patientName: "", age: "", sex: "", phone: "", refBy: "", category: "Sonology", title: "Ultrasonography Report", findings: "", impression: "", status: "DRAFT" });

export default function DoctorReports() {
  const [tab, setTab] = useState<"personal" | "linked">("personal");
  const [personal, setPersonal] = useState<any[]>([]);
  const [linked, setLinked] = useState<any[]>([]);
  const [centers, setCenters] = useState<string[]>([]);
  const [doctor, setDoctor] = useState<any>(null);
  const [form, setForm] = useState<any>(blank());
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(true);
  const [accepted, setAccepted] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const load = async () => {
    const r = await fetch("/api/doctor/reports", { credentials: "include", cache: "no-store" });
    const d = await r.json().catch(() => ({}));
    setPersonal(d.personal || []); setLinked(d.linked || []); setCenters(d.linkedCenters || []); setDoctor(d.doctor || null); setAccepted(!!d.linkAccepted); setLoading(false);
  };
  useEffect(() => { load(); }, []);
  const locked = form.status === "VERIFIED";
  const hasPlaceholder = /\[__\]/.test((form.findings || "") + " " + (form.impression || ""));
  const guardPlaceholder = (verify: boolean) => {
    if (hasPlaceholder) { setMsg("⚠ [__] placeholder ache — measurement/value fill kore tarpor " + (verify ? "verify" : "save/print") + " korun. Faka [__] shoho report jabe na."); return true; }
    return false;
  };
  const del = async () => {
    if (!form.id) return; setBusy(true);
    const r = await fetch("/api/doctor/reports?id=" + encodeURIComponent(form.id), { method: "DELETE", credentials: "include" });
    setBusy(false); setConfirmDelete(false);
    if (r.ok) { setPersonal((x: any[]) => x.filter((y: any) => y.id !== form.id)); setForm(blank()); setMsg("✅ Report delete hoyeche"); load(); }
    else setMsg("⚠ Delete hoyni, abar try korun");
  };
  const reopen = async () => {
    // Verified report edit korte hole age reopen (DRAFT) — audit-safe
    const r = await fetch("/api/doctor/reports", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "reopen", id: form.id, itemId: form.itemId }) });
    if (r.ok) { setForm({ ...form, status: "DRAFT", verifiedAt: null }); setMsg("🔓 Report reopen hoyeche — ekhon edit kore abar verify korun"); load(); }
    else setMsg("⚠ Reopen hoyni");
  };
  const save = async (verify = false) => {
    if (locked) { setMsg("🔒 Verified report lock — edit korte age Reopen korun"); return; }
    if (guardPlaceholder(verify)) return;
    const report = { ...form, status: verify ? "VERIFIED" : form.status, verifiedAt: verify ? new Date().toISOString() : form.verifiedAt };
    const r = await fetch("/api/doctor/reports", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ report }) });
    const d = await r.json().catch(() => ({}));
    setMsg(r.ok ? (verify ? "✅ Report verified + saved" : "✅ Report saved") : "⚠ " + (d.message || d.error || "Save hoyni"));
    if (r.ok) { setForm(d.report); setPersonal((x: any[]) => { const i = x.findIndex((y: any) => y.id === d.report.id); return i >= 0 ? x.map((y: any) => y.id === d.report.id ? d.report : y) : [d.report, ...x]; }); load(); }
  };
  const saveLinked = async (verify = false) => {
    if (locked) { setMsg("🔒 Verified report lock — edit korte age Reopen korun"); return; }
    if (guardPlaceholder(verify)) return;
    const r = await fetch("/api/doctor/reports", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "diagnostic", itemId: form.itemId, findings: form.findings, impression: form.impression, verify }) });
    const d = await r.json().catch(() => ({}));
    setMsg(r.ok ? (verify ? "✅ Diagnostic report verified" : "✅ Diagnostic report saved") : "⚠ " + (d.message || d.error || "Save hoyni"));
    if (r.ok) { const st = verify ? "VERIFIED" : "RESULT_ENTERED"; setForm((f: any) => ({ ...f, status: st })); setLinked((x: any[]) => x.map((y: any) => y.itemId === form.itemId ? { ...y, status: st } : y)); load(); }
  };
  const docName = doctor?.fullName || doctor?.user?.name || "Doctor";
  const inp = "w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm bg-white text-slate-900";
  return (
    <div className="p-4 md:p-6 max-w-6xl mx-auto">
      <style>{`@media print{body *{visibility:hidden}#doc-report-sheet,#doc-report-sheet *{visibility:visible}#doc-report-sheet{position:absolute;inset:0;width:100%}}`}</style>
      <div className="print:hidden">
        <div className="rounded-3xl p-5 text-white mb-4" style={{ background: "linear-gradient(90deg,#0456A8,#0672CA,#0EA0A9,#20B884)" }}>
          <h1 className="text-xl font-black">Reports / রিপোর্ট</h1>
          <p className="text-sm text-white/90">Cardiology, Sonology, Radiology — personal report likhun, diagnostic linked report verify korun.</p>
        </div>
        <div className="flex gap-2 mb-4">
          {(["personal", "linked"] as const).map(t => (
            <button key={t} onClick={() => setTab(t)} className={`px-4 py-2 rounded-full text-sm font-bold ${tab === t ? "bg-teal-600 text-white" : "bg-white border border-slate-300 text-slate-700"}`}>
              {t === "personal" ? `Personal Reports (${personal.length})` : `Diagnostic Linked (${linked.length})`}
            </button>
          ))}
          <button onClick={() => setForm(blank())} className="ml-auto px-4 py-2 rounded-full bg-blue-600 text-white text-sm font-bold">+ New Report</button>
        </div>
        {msg && <p className="mb-3 text-sm font-semibold text-teal-800 bg-teal-50 border border-teal-200 rounded-xl px-3 py-2">{msg}</p>}
        {centers.length > 0 && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-teal-200 bg-teal-50 p-3 text-sm font-bold text-teal-900">
            <span>🔗 Linked diagnostic: {centers.join(", ")} {accepted ? "· ✅ Accepted" : "· ⏳ Accept baki"}</span>
            {!accepted && <button className="rounded-xl bg-teal-600 px-4 py-2 text-white" onClick={async () => { await fetch("/api/doctor/reports", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "acceptLink" }) }); setAccepted(true); }}>Accept link ✓</button>}
          </div>)}
        {tab === "linked" && !centers.length && !loading && (
          <div className="mb-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            <p className="font-black">🔗 Diagnostic link: ekhono nai</p>
            <p className="mt-1">Diagnostic owner Doctors &amp; Agents → Add/Edit Doctor → naam/BMDC search kore apnake link korle ekhane <b>Accept link ✓</b> button asbe. Accept korlei sei centre-er imaging report ekhane dekhabe.</p>
          </div>)}
        {loading ? <p className="text-slate-500">Loading…</p> : tab === "linked" && !linked.length && centers.length > 0 && (
          <p className="bg-amber-50 border border-amber-200 text-amber-900 rounded-2xl p-4 text-sm mb-4">
            {centers.length ? `Linked center: ${centers.join(", ")} — ekhono imaging report nai.` : "Kono diagnostic-er sathe link nai. Diagnostic owner apnake referrer hisebe add kore platform doctor/BMDC link korlei ekhane report asbe."}
          </p>
        )}
        <div className="grid md:grid-cols-3 gap-4 mb-6">
          <div className="space-y-2">
            {(tab === "personal" ? personal : linked).map((r: any) => (
              <button key={r.id || r.itemId} onClick={() => { setConfirmDelete(false); setForm(tab === "personal" ? r : { ...blank(), itemId: r.itemId, patientName: r.patientName || "", age: r.age || "", sex: r.sex || "", title: r.testName, findings: Array.isArray(r.results) ? r.results.map((x: any) => x.value || x.tx || "").join("\n") : "", impression: r.interpretation || "", status: r.status, center: r.center, orderNo: r.orderNo }); }}
                className="w-full text-left bg-white border border-slate-200 rounded-2xl p-3 hover:shadow">
                <p className="font-bold text-sm text-slate-900">{r.patientName || "Patient"}</p>
                <p className="text-xs text-slate-600">{r.title || r.testName} {r.center ? "· " + r.center : ""}</p>
                <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${r.status === "VERIFIED" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>{r.status}</span>
              </button>
            ))}
          </div>
          <fieldset disabled={locked} className="md:col-span-2 bg-white border border-slate-200 rounded-3xl p-4 space-y-3 disabled:opacity-70">
            {locked && <p className="text-sm font-bold text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">🔒 Verified report — lock kora ache, edit hobe na. Bodlate hole niche Reopen korun, tarpor abar verify korte hobe.</p>}
            {hasPlaceholder && !locked && <p className="text-sm font-bold text-amber-900 bg-amber-50 border border-amber-300 rounded-xl px-3 py-2">⚠ [__] placeholder baki ache — value fill na kore Save/Verify/Print hobe na.</p>}
            <div className="flex flex-wrap gap-2">
              {TEMPLATES.map(t => <button key={t.title} onClick={() => setForm({ ...form, category: t.category, title: t.title, findings: t.findings, impression: t.impression })} className="text-xs font-bold px-3 py-1.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200">{t.title}</button>)}
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              <input className={inp} placeholder="Patient name" value={form.patientName} onChange={e => setForm({ ...form, patientName: e.target.value })} />
              <input className={inp} placeholder="Age" value={form.age} onChange={e => setForm({ ...form, age: e.target.value })} />
              <input className={inp} placeholder="Sex" value={form.sex} onChange={e => setForm({ ...form, sex: e.target.value })} />
              <input className={inp} placeholder="Phone" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
            </div>
            <input className={inp} placeholder="Report title" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
            <input className={inp} placeholder="Referred by" value={form.refBy} onChange={e => setForm({ ...form, refBy: e.target.value })} />
            <textarea className={inp} rows={10} placeholder="Findings likhun…" value={form.findings} onChange={e => setForm({ ...form, findings: e.target.value })} />
            <textarea className={inp} rows={3} placeholder="Impression / Opinion" value={form.impression} onChange={e => setForm({ ...form, impression: e.target.value })} />
            </fieldset>
            <div className="md:col-span-2 md:col-start-2 flex flex-wrap gap-2">
              {!locked && <button onClick={() => tab === "linked" && form.itemId ? saveLinked(false) : save(false)} className="px-4 py-2.5 rounded-xl bg-blue-600 text-white font-bold text-sm">Save</button>}
              {!locked && <button onClick={() => tab === "linked" && form.itemId ? saveLinked(true) : save(true)} className="px-4 py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-sm">Verify ✓</button>}
              {locked && <button onClick={reopen} className="px-4 py-2.5 rounded-xl bg-amber-500 text-white font-bold text-sm">🔓 Reopen (edit)</button>}
              <button onClick={() => { if (guardPlaceholder(false)) return; window.print(); }} className="px-4 py-2.5 rounded-xl bg-slate-900 text-white font-bold text-sm">Print / PDF (A4)</button>
              {tab === "personal" && form.id && !confirmDelete && <button onClick={() => setConfirmDelete(true)} className="px-4 py-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 font-bold text-sm">🗑 Delete</button>}
              {confirmDelete && <span className="flex items-center gap-2 text-sm font-bold text-red-700">Sure delete? <button disabled={busy} onClick={del} className="px-3 py-2 rounded-xl bg-red-600 text-white">Ha, delete</button><button onClick={() => setConfirmDelete(false)} className="px-3 py-2 rounded-xl border border-slate-300 text-slate-700 bg-white">Na</button></span>}
            </div>
        </div>
      </div>
      {/* Premium print sheet — diagnostic report system copy style */}
      <div id="doc-report-sheet" className="bg-white border border-slate-200 rounded-3xl overflow-hidden max-w-[820px] mx-auto">
        <div className="p-4 text-white flex items-center gap-3" style={{ background: "linear-gradient(90deg,#0456A8,#0672CA,#0EA0A9,#20B884,#47C799)" }}>
          <span className="bg-white rounded-full px-2 py-1"><img src="/logo.png" alt="Tshastho" className="h-6 object-contain" /></span>
          <div><p className="font-black">{form.center || docName}</p><p className="text-xs text-white/90">{doctor?.degrees || ""} {doctor?.specialty ? "· " + doctor.specialty : ""}</p></div>
          <span className="ml-auto text-xs font-bold">tshastho.com</span>
        </div>
        <div className="p-6">
          <h2 className="text-center font-black text-lg text-slate-900 underline">{form.title || "Report"}</h2>
          <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm mt-4 border-y border-teal-200 py-2 text-slate-800">
            <span><b>Patient:</b> {form.patientName || "—"}</span><span><b>Age:</b> {form.age || "—"}</span>
            <span><b>Sex:</b> {form.sex || "—"}</span><span><b>Date:</b> {new Date().toLocaleDateString("en-GB", { timeZone: "Asia/Dhaka" })}</span>
            {form.orderNo && <span><b>Memo:</b> {form.orderNo}</span>}{form.refBy && <span><b>Ref:</b> {form.refBy}</span>}
          </div>
          <h3 className="font-black text-teal-800 mt-5">Findings</h3>
          <p className="whitespace-pre-wrap text-sm leading-6 text-slate-900 mt-1">{form.findings || "—"}</p>
          {form.impression && <div className="mt-5 bg-teal-50 border border-teal-200 rounded-2xl p-4"><h3 className="font-black text-teal-900">Impression</h3><p className="whitespace-pre-wrap text-sm text-slate-900 mt-1">{form.impression}</p></div>}
          <div className="flex items-end justify-between mt-10">
            <div className="text-center"><QRCodeSVG value={`https://tshastho.com/verify/report/${form.id || form.itemId || "personal"}`} size={64} /><p className="text-[9px] text-slate-500 mt-1">Scan to verify</p></div>
            <div className="text-center w-52">
              {doctor?.signatureUrl && <img src={doctor.signatureUrl} alt="signature" className="max-h-12 mx-auto object-contain" />}
              <div className="border-t border-slate-700 pt-1"><p className="font-black text-sm text-slate-900">{doctor?.designation ? doctor.designation + " " : ""}Dr. {docName.replace(/^Dr\.?\s*/i, "")}</p>
              <p className="text-[10px] text-slate-600">{doctor?.degrees || ""}</p>
              {doctor?.licenseNumber && <p className="text-[10px] text-slate-500">BMDC Reg: {doctor.licenseNumber}</p>}
              <p className="text-[9px] font-black uppercase text-blue-700">{form.status === "VERIFIED" ? "Verified · Reporting Doctor" : "Reporting Doctor"}</p></div>
            </div>
          </div>
          <p className="text-center text-[10px] text-slate-500 mt-6">tshastho.com · Connected Healthcare. Trusted Care. 💚</p>
        </div>
      </div>
    </div>
  );
}
