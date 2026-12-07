"use client";
import { useT } from "@/i18n/doctor-extra";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Plus, Phone, Check, X, UserCheck, Banknote, RefreshCw } from "lucide-react";

const card = "bg-white rounded-2xl border border-slate-200 p-4 shadow-sm";
const inp = "w-full px-4 py-3 border border-slate-300 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-blue-500 outline-none bg-white";
const lbl = "text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1 block";
const chip = (on: boolean) => "px-3 py-1.5 rounded-lg text-xs font-bold border " + (on ? "bg-blue-600 text-white border-blue-600" : "bg-white text-slate-600 border-slate-200");
const pad = (n: number) => String(n).padStart(2, "0");
const d0 = new Date();
const todayStr = d0.getFullYear() + "-" + pad(d0.getMonth() + 1) + "-" + pad(d0.getDate());
const tk = (n: number) => "৳" + Math.round(n || 0).toLocaleString("en-US");
const SOURCES: [string, string][] = [["WALK_IN", "Walk-in"], ["PHONE", "Phone"], ["AGENT", "Agent"]];
const emptyF = { name: "", phone: "", source: "WALK_IN", fee: "", collectNow: true };

export default function ReceptionPage() {
  const T = useT();
  const router = useRouter();
  const [date, setDate] = useState(todayStr);
  const [serials, setSerials] = useState<any[]>([]);
  const [schedules, setSchedules] = useState<any[]>([]);
  const [schedId, setSchedId] = useState("");
  const [loading, setLoading] = useState(true);
  const [show, setShow] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const [f, setF] = useState<any>(emptyF);
  const [lookupRes, setLookupRes] = useState<any[]>([]);
  const [picked, setPicked] = useState<any>(null);
  const [asReport, setAsReport] = useState(false);

  useEffect(() => {
    if (!show || picked) { setLookupRes([]); return; }
    const q = (f.name || "").trim();
    if (q.length < 2) { setLookupRes([]); return; }
    const t = setTimeout(async () => {
      try {
        const r = await fetch("/api/doctor/reception/lookup?q=" + encodeURIComponent(q), { credentials: "include" });
        const d = await r.json();
        setLookupRes(d.patients || []);
      } catch {}
    }, 300);
    return () => clearTimeout(t);
  }, [f.name, show, picked]);

  const pickPatient = (pt: any) => {
    setPicked(pt);
    setF((x: any) => ({ ...x, name: pt.name, phone: pt.phone || x.phone }));
    setAsReport(false);
    setLookupRes([]);
  };
  const clearPicked = () => { setPicked(null); setAsReport(false); };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch("/api/doctor/reception/serial?date=" + date, { credentials: "include" });
      const d = await r.json();
      setSerials(d.serials || []);
      setSchedules(d.schedules || []);
      setSchedId((cur) => cur && (d.schedules || []).some((s: any) => s.id === cur) ? cur : ((d.schedules || [])[0]?.id || ""));
    } catch {}
    setLoading(false);
  }, [date]);

  useEffect(() => { load(); const t = setInterval(load, 30000); return () => clearInterval(t); }, [load]);

  const sched = schedules.find((s) => s.id === schedId);
  const list = serials.filter((s) => !schedId || s.scheduleId === schedId);
  const active = list.filter((s) => !["CANCELLED", "NO_SHOW"].includes(s.status));

  const openNew = () => { setF({ ...emptyF, fee: sched ? String(sched.consultationFee || "") : "" }); setMsg(""); setPicked(null); setAsReport(false); setLookupRes([]); setShow(true); };

  const create = async () => {
    if (!sched) { setMsg(T("Age session select korun")); return; }
    if (!f.name.trim()) { setMsg(T("Rogi-r naam likhun")); return; }
    setSaving(true); setMsg("");
    try {
      const r = await fetch("/api/doctor/reception/serial", {
        method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include",
        body: JSON.stringify({ scheduleId: sched.id, date, source: f.source, localPatientId: picked ? picked.id : undefined, reportVisit: asReport && !!picked, name: f.name, phone: f.phone || undefined, fee: f.fee === "" ? undefined : Number(f.fee), collectNow: !!f.collectNow }),
      });
      const d = await r.json();
      if (r.ok) { setShow(false); load(); alert(T("Serial") + " #" + d.serialNo + " (~" + d.time + ")"); }
      else setMsg(d.message || d.error || T("Failed"));
    } catch { setMsg(T("Internet lagbe")); }
    setSaving(false);
  };

  const act = async (id: string, action: string, confirmMsg?: string) => {
    if (confirmMsg && !confirm(confirmMsg)) return;
    const r = await fetch("/api/doctor/reception/serial", { method: "PATCH", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify({ id, action }) });
    if (!r.ok) { const d = await r.json().catch(() => ({})); alert(d.message || d.error || T("Failed")); }
    load();
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      <div className="bg-white border-b border-slate-200 px-4 py-3">
        <div className="max-w-3xl mx-auto flex items-center gap-3">
          <button onClick={() => router.back()} className="p-2 hover:bg-slate-100 rounded-lg"><ArrowLeft size={20} /></button>
          <h1 className="font-bold text-slate-800 flex-1">{T("Reception")}</h1>
          <button onClick={load} className="p-2 rounded-lg bg-slate-100 text-slate-600"><RefreshCw size={16} /></button>
          <button onClick={openNew} className="flex items-center gap-1.5 bg-blue-600 text-white text-sm font-bold px-4 py-2 rounded-xl"><Plus size={16} /> {T("Serial")}</button>
        </div>
      </div>

      <div className="max-w-3xl mx-auto p-4 space-y-4">
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inp} />

        {schedules.length === 0 && !loading && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-700">{T("Ei tarikhe kono Serial session nei. Doctor-er Schedule page-e Booking Mode = Serial korun.")}</div>
        )}

        {schedules.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {schedules.map((s) => (
              <button key={s.id} onClick={() => setSchedId(s.id)} className={chip(schedId === s.id)}>{s.chamber?.name || T("Session")} {s.startTime}-{s.endTime}</button>
            ))}
          </div>
        )}

        {sched && (
          <div className="grid grid-cols-3 gap-3">
            <div className={card}><div className="text-[11px] font-bold uppercase text-slate-400">{T("Serial")}</div><div className="text-xl font-bold text-slate-800">{active.length}{sched.maxSerials ? "/" + sched.maxSerials : ""}</div></div>
            <div className={card}><div className="text-[11px] font-bold uppercase text-slate-400">{T("Esheche")}</div><div className="text-xl font-bold text-emerald-600">{active.filter((s) => s.arrivedAt).length}</div></div>
            <div className={card}><div className="text-[11px] font-bold uppercase text-slate-400">{T("Fee baki")}</div><div className="text-xl font-bold text-red-600">{active.filter((s) => s.paymentStatus !== "PAID").length}</div></div>
          </div>
        )}

        {loading && <p className="text-center text-sm text-slate-400 py-6">{T("Loading...")}</p>}
        {!loading && sched && list.length === 0 && <p className="text-center text-sm text-slate-400 py-8">{T("Ekhono kono serial nei.")}</p>}

        <div className="space-y-2">
          {list.map((s) => {
            const dead = ["CANCELLED", "NO_SHOW"].includes(s.status);
            return (
              <div key={s.id} className={card + (dead ? " opacity-50" : "")}>
                <div className="flex items-start gap-3">
                  <div className="w-12 h-12 rounded-xl bg-blue-600 text-white flex flex-col items-center justify-center shrink-0">
                    <span className="text-[9px] font-bold opacity-80">{T("Serial").toUpperCase()}</span>
                    <span className="text-lg font-bold leading-none">{s.serialNo}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-slate-800 truncate">{s.name}</div>
                    <div className="text-xs text-slate-500 flex flex-wrap gap-x-3">
                      <span>~{s.time}</span>
                      {s.phone && <span className="flex items-center gap-1"><Phone size={11} /> {s.phone}</span>}
                      <span>{s.source}</span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-bold text-slate-800">{tk(s.fee)}</div>
                    <span className={"text-[10px] font-bold px-2 py-0.5 rounded-md " + (s.paymentStatus === "PAID" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700")}>{s.paymentStatus === "PAID" ? T("Paid") : T("Baki")}</span>
                  </div>
                </div>
                {!dead && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {!s.arrivedAt && <button onClick={() => act(s.id, "ARRIVED")} className="flex-1 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold flex items-center justify-center gap-1"><UserCheck size={14} /> {T("Esheche")}</button>}
                    {s.arrivedAt && <span className="flex-1 py-2.5 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-bold flex items-center justify-center gap-1"><Check size={14} /> {T("Chamber-e")}</span>}
                    {s.paymentStatus !== "PAID" && <button onClick={() => act(s.id, "COLLECT_FEE", T("Collect fee?") + " " + tk(s.fee))} className="flex-1 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center justify-center gap-1"><Banknote size={14} /> {T("Fee nilam")}</button>}
                    <button onClick={() => act(s.id, "NO_SHOW", T("Mark as no-show?"))} className="px-3 py-2.5 rounded-xl bg-amber-50 text-amber-700 text-xs font-bold">{T("No-show")}</button>
                    <button onClick={() => act(s.id, "CANCEL", T("Cancel this serial?"))} className="px-3 py-2.5 rounded-xl bg-red-50 text-red-600"><X size={14} /></button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {show && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-3">
          <div className="bg-white rounded-2xl w-full max-w-md p-5 max-h-[90vh] overflow-y-auto space-y-3">
            <h2 className="font-bold text-slate-800">{T("New serial")}</h2>
            {msg && <div className="bg-red-50 text-red-700 text-sm rounded-xl px-3 py-2">{msg}</div>}
            <div>
              <label className={lbl}>{T("Rogi-r naam *")}</label>
              <input className={inp} value={f.name} onChange={(e) => { if (picked) clearPicked(); setF({ ...f, name: e.target.value }); }} />
              {!picked && lookupRes.length > 0 && (
                <div className="mt-1 rounded-xl border border-slate-200 bg-white shadow-lg overflow-hidden">
                  <div className="px-3 py-1.5 text-[10px] font-bold uppercase text-slate-400 bg-slate-50">{T("Existing patients")}</div>
                  {lookupRes.map((pt) => (
                    <button key={pt.id} type="button" onClick={() => pickPatient(pt)} className="w-full text-left px-4 py-2.5 border-t border-slate-100 active:bg-blue-50">
                      <div className="text-sm font-semibold text-slate-800 flex items-center gap-2">{pt.name}{pt.reportVisit && <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700">{T("Report?")}</span>}</div>
                      <div className="text-xs text-slate-500">{pt.phone || ""}{pt.lastRxDate ? " · Rx " + new Date(pt.lastRxDate).toLocaleDateString("en-GB", { day: "2-digit", month: "short" }) : ""}</div>
                    </button>
                  ))}
                </div>
              )}
              {picked && (
                <div className="mt-2 rounded-xl bg-blue-50 border border-blue-100 px-3 py-2 text-xs font-semibold text-blue-700 flex items-center justify-between">
                  <span>{T("Existing patient selected")}</span>
                  <button type="button" onClick={clearPicked} className="underline">{T("Change")}</button>
                </div>
              )}
              {picked && picked.reportVisit && (
                <label className="mt-2 flex items-start gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2.5 text-sm font-semibold text-emerald-800">
                  <input type="checkbox" className="mt-0.5" checked={asReport} onChange={(e) => setAsReport(e.target.checked)} />
                  <span>{T("Report visit (no fee)")}<span className="block text-[11px] font-normal opacity-80">{T("Last Rx")}: {picked.lastRxNo} · {picked.freeDays} {T("days")}</span></span>
                </label>
              )}
            </div>
            <div><label className={lbl}>{T("Phone")}</label><input className={inp} inputMode="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></div>
            <div>
              <label className={lbl}>{T("Kibhabe elo")}</label>
              <div className="flex gap-2">{SOURCES.map(([v, l]) => (<button key={v} type="button" onClick={() => setF({ ...f, source: v })} className={chip(f.source === v)}>{T(l)}</button>))}</div>
            </div>
            <div><label className={lbl}>{T("Fee (৳)")}</label><input className={inp} type="number" min={0} inputMode="numeric" value={f.fee} onChange={(e) => setF({ ...f, fee: e.target.value })} /></div>
            <label className="flex items-center gap-2 text-sm font-semibold text-slate-700"><input type="checkbox" checked={f.collectNow} onChange={(e) => setF({ ...f, collectNow: e.target.checked })} /> {T("Ekhoni fee nilam")}</label>
            <div className="flex gap-2 pt-1">
              <button onClick={() => setShow(false)} className="flex-1 py-3 rounded-xl bg-slate-100 font-bold text-slate-600 text-sm">{T("Cancel")}</button>
              <button disabled={saving} onClick={create} className="flex-1 py-3 rounded-xl bg-blue-600 text-white font-bold text-sm disabled:opacity-50">{saving ? T("Saving...") : T("Serial dao")}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
