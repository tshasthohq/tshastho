"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { FileText, Upload, Trash2, ExternalLink, CheckCircle2, Clock } from "lucide-react";
import { useT } from "@/i18n/doctor-extra";
import { useAuth } from "@/hooks/useAuth";

const inp = "w-full px-4 py-3 border border-slate-300 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-blue-500 outline-none bg-white";
const chip = (on: boolean) => "px-3 py-1.5 rounded-lg text-xs font-bold border " + (on ? "bg-blue-600 text-white border-blue-600" : "bg-white text-slate-600 border-slate-200");
const fmt = (d: string) => { try { return new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }); } catch { return ""; } };

export default function RxReportsCard({ rxId, investigations }: { rxId: string; investigations?: string }) {
  const T = useT();
  const { user } = useAuth();
  const fileRef = useRef<HTMLInputElement>(null);
  const [reports, setReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [file, setFile] = useState<File | null>(null);
  const [testName, setTestName] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const tests = (investigations || "").split(/[,;\n]/).map((x) => x.trim()).filter(Boolean);

  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/doctor/rx-reports?localPrescriptionId=" + rxId, { credentials: "include" });
      const d = await r.json();
      setReports(d.reports || []);
    } catch {}
    setLoading(false);
  }, [rxId]);

  useEffect(() => { load(); }, [load]);

  const upload = async () => {
    if (!file) { setMsg(T("Choose a file first")); return; }
    setBusy(true); setMsg("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("localPrescriptionId", rxId);
      if (testName.trim()) fd.append("testName", testName.trim());
      if (note.trim()) fd.append("note", note.trim());
      const r = await fetch("/api/doctor/rx-reports", { method: "POST", credentials: "include", body: fd });
      const d = await r.json().catch(() => ({}));
      if (r.ok) { setFile(null); setTestName(""); setNote(""); if (fileRef.current) fileRef.current.value = ""; setMsg(T("Uploaded")); load(); }
      else setMsg(d.message || d.error || T("Failed"));
    } catch { setMsg(T("Internet connection required")); }
    setBusy(false);
  };

  const open = async (id: string) => {
    try {
      const r = await fetch("/api/doctor/rx-reports/" + id, { credentials: "include" });
      const d = await r.json();
      if (r.ok && d.url) window.open(d.url, "_blank");
      else alert(d.message || d.error || T("Failed"));
    } catch { alert(T("Internet connection required")); }
  };

  const remove = async (id: string) => {
    if (!confirm(T("Delete this report?"))) return;
    const r = await fetch("/api/doctor/rx-reports/" + id, { method: "DELETE", credentials: "include" });
    if (!r.ok) { const d = await r.json().catch(() => ({})); alert(d.message || d.error || T("Failed")); }
    load();
  };

  const got = (t: string) => reports.some((x) => (x.testName || "").toLowerCase() === t.toLowerCase());

  return (
    <div className="print:hidden max-w-3xl mx-auto px-4 pb-6">
      <div className="bg-white rounded-2xl shadow-sm p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-bold text-slate-800 flex items-center gap-2"><FileText size={18} className="text-blue-600" /> {T("Reports")}</h2>
          {tests.length > 0 && reports.length === 0 && <span className="text-[11px] font-bold px-2.5 py-1 rounded-md bg-amber-100 text-amber-700 flex items-center gap-1"><Clock size={12} /> {T("Report pending")}</span>}
          {reports.length > 0 && <span className="text-[11px] font-bold px-2.5 py-1 rounded-md bg-emerald-100 text-emerald-700 flex items-center gap-1"><CheckCircle2 size={12} /> {T("Report received")} ({reports.length})</span>}
        </div>

        {tests.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {tests.map((t) => (
              <button key={t} type="button" onClick={() => setTestName(t)} className={chip(testName === t)}>{got(t) ? "✓ " : ""}{t}</button>
            ))}
          </div>
        )}

        {loading && <p className="text-xs text-slate-400">{T("Loading...")}</p>}
        {!loading && reports.length === 0 && <p className="text-sm text-slate-400">{T("No reports yet")}</p>}
        <div className="space-y-2">
          {reports.map((r) => (
            <div key={r.id} className="flex items-center gap-3 rounded-xl bg-slate-50 px-3 py-2.5">
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-slate-800 truncate">{r.testName || T("Report")}</div>
                <div className="text-xs text-slate-500 truncate">{fmt(r.createdAt)}{r.note ? " · " + r.note : ""}</div>
              </div>
              <button onClick={() => open(r.id)} className="px-3 py-2 rounded-lg bg-blue-50 text-blue-700 text-xs font-bold flex items-center gap-1"><ExternalLink size={13} /> {T("Open")}</button>
              {user?.role === "DOCTOR" && <button onClick={() => remove(r.id)} className="p-2 rounded-lg text-red-500"><Trash2 size={15} /></button>}
            </div>
          ))}
        </div>

        <div className="border-t border-slate-100 pt-4 space-y-3">
          <input ref={fileRef} type="file" accept="image/*,application/pdf" onChange={(e) => setFile(e.target.files?.[0] || null)} className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-4 file:py-2 file:text-sm file:font-bold file:text-slate-700" />
          <p className="text-[11px] text-slate-400">{T("Max 5 MB (JPG, PNG, WebP, PDF)")}</p>
          <input className={inp} placeholder={T("Test name")} value={testName} onChange={(e) => setTestName(e.target.value)} />
          <input className={inp} placeholder={T("Note (optional)")} value={note} onChange={(e) => setNote(e.target.value)} />
          {msg && <p className="text-xs font-semibold text-blue-700">{msg}</p>}
          <button disabled={busy} onClick={upload} className="w-full py-3 rounded-xl bg-blue-600 text-white font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-50"><Upload size={16} /> {busy ? T("Uploading...") : T("Upload report")}</button>
        </div>
      </div>
    </div>
  );
}
