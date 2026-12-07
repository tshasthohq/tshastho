"use client";
import { useT } from "@/i18n/doctor-extra";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Play, Check, Clock, RefreshCw, UserCheck, Stethoscope } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";

const card = "bg-white rounded-2xl border border-slate-200 p-4 shadow-sm";
const inp = "w-full px-4 py-3 border border-slate-300 rounded-xl text-sm text-slate-900 outline-none focus:ring-2 focus:ring-blue-500 bg-white";
const chip = (on: boolean) => "px-3 py-1.5 rounded-lg text-xs font-bold border " + (on ? "bg-blue-600 text-white border-blue-600" : "bg-white text-slate-600 border-slate-200");
const pad = (n: number) => String(n).padStart(2, "0");
const d0 = new Date();
const todayStr = d0.getFullYear() + "-" + pad(d0.getMonth() + 1) + "-" + pad(d0.getDate());
const DEAD = ["CANCELLED", "NO_SHOW"];

export default function QueuePage() {
  const { t: tr } = useLanguage();
  const T = useT();
  const router = useRouter();
  const [date, setDate] = useState(todayStr);
  const [serials, setSerials] = useState<any[]>([]);
  const [schedules, setSchedules] = useState<any[]>([]);
  const [schedId, setSchedId] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");

  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/doctor/reception/serial?date=" + date, { credentials: "include" });
      const d = await r.json();
      setSerials(d.serials || []);
      setSchedules(d.schedules || []);
      setSchedId((cur) => cur && (d.schedules || []).some((s: any) => s.id === cur) ? cur : ((d.schedules || [])[0]?.id || ""));
    } catch {}
    setLoading(false);
  }, [date]);

  useEffect(() => { load(); const t = setInterval(load, 15000); return () => clearInterval(t); }, [load]);

  const list = serials.filter((s) => !schedId || s.scheduleId === schedId);
  const waiting = list.filter((s) => !DEAD.includes(s.status) && s.status !== "COMPLETED");
  const done = list.filter((s) => s.status === "COMPLETED");
  const absent = list.filter((s) => DEAD.includes(s.status));
  const arrived = waiting.filter((s) => s.arrivedAt);
  const next = arrived[0] || waiting[0];

  const patch = async (id: string, action: string) => {
    const r = await fetch("/api/doctor/reception/serial", { method: "PATCH", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify({ id, action }) });
    return r.json().catch(() => ({}));
  };

  const open = async (s: any) => {
    setBusy(s.id);
    try {
      await patch(s.id, "START");
      const d = await patch(s.id, "LINK_PATIENT");
      if (d.onlinePatientId) router.push("/doctor/prescriptions/new?patientId=" + d.onlinePatientId + "&appointmentId=" + s.id);
      else if (d.localPatientId) router.push("/doctor/local-rx/new?patientId=" + d.localPatientId);
      else alert(d.message || d.error || T("Failed"));
    } catch { alert(T("Internet lagbe")); }
    setBusy("");
  };

  const finish = async (s: any) => {
    if (!confirm(T("Ei rogi-r dekha shesh?"))) return;
    setBusy(s.id);
    if (s.source === "ONLINE") {
      await fetch("/api/doctor/appointments/update", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify({ appointmentId: s.id, status: "COMPLETED" }) });
    } else {
      await patch(s.id, "DONE");
    }
    setBusy(""); load();
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      <div className="bg-white border-b border-slate-200 px-4 py-3">
        <div className="max-w-3xl mx-auto flex items-center gap-3">
          <button onClick={() => router.back()} className="p-2 hover:bg-slate-100 rounded-lg"><ArrowLeft size={20} /></button>
          <h1 className="font-bold text-slate-800 flex-1">{T("Queue")}</h1>
          <button onClick={load} className="p-2 rounded-lg bg-slate-100 text-slate-600"><RefreshCw size={16} /></button>
        </div>
      </div>

      <div className="max-w-3xl mx-auto p-4 space-y-4">
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inp} />
        {schedules.length > 1 && (
          <div className="flex flex-wrap gap-2">
            {schedules.map((s) => (<button key={s.id} onClick={() => setSchedId(s.id)} className={chip(schedId === s.id)}>{s.chamber?.name || T("Session")} {s.startTime}-{s.endTime}</button>))}
          </div>
        )}

        <div className="grid grid-cols-3 gap-3">
          <div className={card}><div className="text-[11px] font-bold uppercase text-slate-400">{T("Opekkhay")}</div><div className="text-xl font-bold text-slate-800">{waiting.length}</div></div>
          <div className={card}><div className="text-[11px] font-bold uppercase text-slate-400">{T("Chamber-e")}</div><div className="text-xl font-bold text-emerald-600">{arrived.length}</div></div>
          <div className={card}><div className="text-[11px] font-bold uppercase text-slate-400">{T("Dekha shesh")}</div><div className="text-xl font-bold text-blue-600">{done.length}</div></div>
        </div>

        {loading && <p className="text-center text-sm text-slate-400 py-6">{T("Loading...")}</p>}
        {!loading && list.length === 0 && <p className="text-center text-sm text-slate-400 py-8">{T("Ei tarikhe kono serial nei.")}</p>}

        {next && (
          <div className="rounded-2xl bg-gradient-to-br from-blue-600 to-blue-700 text-white p-5 shadow-lg">
            <div className="text-[11px] font-bold uppercase tracking-wider opacity-80">{T("Porer rogi")}</div>
            <div className="flex items-center gap-4 mt-2">
              <div className="w-16 h-16 rounded-2xl bg-white/20 flex items-center justify-center text-3xl font-bold">{next.serialNo}</div>
              <div className="min-w-0 flex-1">
                <div className="text-lg font-bold truncate flex items-center gap-2">{next.name}{next.isReportVisit && <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-400 text-white shrink-0">{T("Report")}</span>}</div>
                <div className="text-xs opacity-80">~{next.time} · {next.source}{next.arrivedAt ? " · " + T("Chamber-e") : " · " + T("Ekhono ashe ni")}</div>
              </div>
            </div>
            <button disabled={busy === next.id} onClick={() => open(next)} className="mt-4 w-full py-3 rounded-xl bg-white text-blue-700 font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-60"><Play size={16} /> {T("Dekhte shuru korun (Rx)")}</button>
          </div>
        )}

        {waiting.filter((s) => s.id !== next?.id).length > 0 && (
          <div className="space-y-2">
            <div className="text-xs font-bold uppercase text-slate-400">{T("Opekkhay")}</div>
            {waiting.filter((s) => s.id !== next?.id).map((s) => (
              <div key={s.id} className={card + " flex items-center gap-3"}>
                <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center font-bold shrink-0">{s.serialNo}</div>
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-slate-800 truncate flex items-center gap-2">{s.name}{s.isReportVisit && <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 shrink-0">{T("Report")}</span>}</div>
                  <div className="text-xs text-slate-500 flex items-center gap-2"><Clock size={11} /> ~{s.time}{s.arrivedAt && <span className="flex items-center gap-1 text-emerald-600 font-bold"><UserCheck size={11} /> {T("Chamber-e")}</span>}</div>
                </div>
                <button disabled={busy === s.id} onClick={() => open(s)} className="px-3 py-2 rounded-xl bg-blue-50 text-blue-700 text-xs font-bold flex items-center gap-1"><Stethoscope size={13} />{" "}{tr("px.6f31b584", "Rx")}</button>
                <button disabled={busy === s.id} onClick={() => finish(s)} className="px-3 py-2 rounded-xl bg-emerald-50 text-emerald-700"><Check size={14} /></button>
              </div>
            ))}
          </div>
        )}

        {done.length > 0 && (
          <div className="space-y-2">
            <div className="text-xs font-bold uppercase text-slate-400">{T("Dekha shesh")}</div>
            {done.map((s) => (<div key={s.id} className={card + " flex items-center gap-3 opacity-70"}><div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold shrink-0">{s.serialNo}</div><div className="font-semibold text-slate-700 truncate flex-1">{s.name}</div><Check size={16} className="text-emerald-600" /></div>))}
          </div>
        )}
        {absent.length > 0 && <p className="text-center text-xs text-slate-400">{absent.length} {T("cancel/no-show")}</p>}
      </div>
    </div>
  );
}
