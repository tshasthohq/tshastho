"use client";
// Reporting Account: Echo + Ultrasound + X-Ray ek computer theke, doctor change PIN diye
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import { Loader2, Stethoscope, FileText, FlaskConical } from "lucide-react";

type Signer = { id: string; name: string; role: string; degree?: string | null; designation?: string | null; isDefault?: boolean };
const TABS = [
  { key: "ULTRASOUND", label: "Echo / Ultrasound", hint: "Echo, USG, Doppler report" },
  { key: "XRAY_ECG", label: "X-Ray / ECG", hint: "X-Ray, ECG report" },
  { key: "LAB", label: "Lab Report", hint: "Lab verify / report" },
];

export default function ReportingPage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER", "DIAGNOSTIC_STAFF"]);
  const [signers, setSigners] = useState<Signer[]>([]);
  const [doctorId, setDoctorId] = useState("");
  const [pin, setPin] = useState("");
  const [tab, setTab] = useState("ULTRASOUND");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [signersLoading, setSignersLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const load = useCallback(async () => {
    setSignersLoading(true); setLoadError("");
    try {
      const ctl = new AbortController();
      const timer = setTimeout(() => ctl.abort(), 20000);
      let r: Response;
      try { r = await fetch(`/api/diagnostic/signers?t=${Date.now()}`, { credentials: "include", cache: "no-store", signal: ctl.signal }); }
      finally { clearTimeout(timer); }
      const d = await r.json().catch(() => ({}));
      if (d.success) {
        setSigners(d.signers);
        const saved = localStorage.getItem("diag-reporting-doctor");
        const pick = d.signers.find((s: Signer) => s.id === saved) || d.signers.find((s: Signer) => s.isDefault) || d.signers[0];
        if (pick) setDoctorId(pick.id);
      } else setLoadError(d.message || "Doctor list load hoyni — abar try korun");
    } catch { setLoadError("Doctor list load hoyni (slow/timeout) — abar try korun"); }
    finally { setSignersLoading(false); }
  }, []);
  useEffect(() => { if (user) load(); }, [user, load]);

  const doctor = signers.find((s) => s.id === doctorId);
  async function changeDoctor(id: string) {
    if (id === doctorId) return;
    setBusy(true); setMsg("Doctor change hocche…");
    try {
    const r = await fetch("/api/diagnostic/staff/pin", {
      method: "POST", credentials: "include", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ signerId: id, pin: pin || "0000" }),
    });
    const d = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return setMsg(d.message || "Doctor change hoyni — PIN din");
    setDoctorId(id); setPin("");
    localStorage.setItem("diag-reporting-doctor", id);
    setMsg(d.message || "Doctor change ✓");
    } catch { setBusy(false); setMsg("Doctor change hoyni — abar try korun"); }
  }

  if (loading || !user) return <div className="flex items-center justify-center gap-2 p-10 font-bold text-slate-700" role="status"><Loader2 className="animate-spin" />Load hocche — ektu opekkha korun…</div>;
  return (
    <div className="space-y-5">
      <div className="rounded-3xl bg-gradient-to-r from-[#0456a8] via-[#0ea0a9] to-[#20b884] px-6 py-7 text-white shadow-lg">
        <p className="text-[12px] font-black uppercase tracking-[.2em] text-cyan-100">Reporting Account</p>
        <h1 className="mt-1 text-[28px] font-black">Echo + Ultrasound + X-Ray — Ek Jayga Theke</h1>
        <p className="mt-1 text-[15px] font-semibold text-cyan-50">Computer ekta, account ekta — sudhu reporting doctor change hobe, signature auto bodle jabe.</p>
      </div>

      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2 text-[17px] font-black text-slate-900"><Stethoscope size={20} /> Ekhonkar Reporting Doctor</div>
        {signersLoading ? (
          <p className="mt-2 flex items-center gap-2 text-[15px] font-bold text-slate-700"><Loader2 size={18} className="animate-spin" /> Doctor list load hocche — ektu opekkha korun…</p>
        ) : loadError ? (
          <p className="mt-2 text-[15px] font-bold text-rose-700">{loadError} <button onClick={load} className="ml-2 rounded-full bg-rose-600 px-3 py-1 text-sm font-black text-white">Abar try koro</button></p>
        ) : doctor ? (
          <p className="mt-2 text-[16px] font-bold text-slate-800">{doctor.name}
            {doctor.designation ? <span className="font-semibold text-slate-600"> — {doctor.designation}</span> : null}
            {doctor.degree ? <span className="font-semibold text-slate-600">, {doctor.degree}</span> : null}
          </p>
        ) : <p className="mt-2 text-[15px] font-semibold text-slate-600">Doctor (signer) add kora nai — Signers page theke add korun.</p>}
        <div className="mt-4 grid gap-3 min-[900px]:grid-cols-2">
          <div><label className={ui.label}>Doctor change korun</label>
            <select className={ui.field} value={doctorId} disabled={busy || signersLoading} onChange={(e) => changeDoctor(e.target.value)}>
              {signersLoading && <option value="">Doctor load hocche…</option>}
              {signers.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.role})</option>)}
            </select></div>
          <div><label className={ui.label}>Doctor PIN (set kora thakle)</label>
            <input className={ui.field} inputMode="numeric" maxLength={4} type="password" autoComplete="off" placeholder="••••" value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} /></div>
        </div>
        <p className="mt-2 text-[13px] font-semibold text-slate-600">Age PIN likhe tarpor doctor select korun. Owner Staff page theke doctor PIN set korte parbe.</p>
        {msg && <div className="mt-3 rounded-2xl bg-blue-50 p-3 text-[15px] font-bold text-blue-900">{msg}</div>}
      </div>

      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`rounded-full px-5 py-2.5 text-[15px] font-black ${tab === t.key ? "bg-gradient-to-r from-[#0456a8] to-[#20b884] text-white" : "bg-white text-slate-800 border border-slate-300"}`}>
            {t.label}
          </button>
        ))}
      </div>
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-[16px] font-bold text-slate-800">{TABS.find((t) => t.key === tab)?.hint} — {doctor?.name ?? "doctor"} hisebe likhben.</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link href="/diagnostic/lab?tab=RESULT_ENTERED" className={ui.btn}><FileText size={17} /> Report Likha / Verify</Link>
          <Link href="/diagnostic/report-templates" className={ui.btnGhost}><FlaskConical size={17} /> Report Template</Link>
          <Link href="/diagnostic/lab" className={ui.btnGhost}>Lab Queue</Link>
        </div>
      </div>
    </div>
  );
}
