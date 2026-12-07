"use client";
import { useCallback, useEffect, useState } from "react";
import { useRequireAuth } from "@/hooks/useRequireAuth";

const DAYS = ["SATURDAY", "SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY"];
const RENT: Record<string, string> = { FREE: "Free", MONTHLY: "Monthly", PER_SESSION: "Per session" };
const inp = "w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400";

export default function DiagDoctorsPage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER"]);
  const [rows, setRows] = useState<any[]>([]);
  const [msg, setMsg] = useState("");
  const [add, setAdd] = useState<null | "link" | "create">(null);
  const [edit, setEdit] = useState<any>(null);
  const [sch, setSch] = useState<{ link: any; rows: any[] } | null>(null);

  const load = useCallback(async () => {
    const r = await fetch("/api/diagnostic/doctors");
    const j = await r.json().catch(() => ({}));
    if (j.success) setRows(j.rows);
  }, []);
  useEffect(() => { if (user) load(); }, [user, load]);
  if (loading || !user) return null;

  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(""), 3000); };
  const openSch = async (l: any) => {
    const r = await fetch(`/api/diagnostic/doctors/${l.id}/schedule`);
    const j = await r.json().catch(() => ({}));
    setSch({ link: l, rows: j.rows || [] });
  };

  return (
    <div className="mx-auto max-w-5xl space-y-4 p-4">
      <div className="flex items-center justify-between rounded-2xl bg-gradient-to-r from-blue-600 to-teal-500 p-5 text-white shadow">
        <div>
          <h1 className="text-xl font-bold">Chamber Doctors</h1>
          <p className="text-sm opacity-90">Center-e boshe jara, tader schedule ar rent</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setAdd("link")} className="rounded-xl bg-white/20 px-3 py-2 text-sm font-semibold hover:bg-white/30">+ Registered doctor</button>
          <button onClick={() => setAdd("create")} className="rounded-xl bg-white px-3 py-2 text-sm font-semibold text-blue-700">+ Notun doctor</button>
        </div>
      </div>
      {msg && <div className="rounded-xl bg-teal-50 p-3 text-sm text-teal-800">{msg}</div>}

      <div className="grid gap-3 md:grid-cols-2">
        {rows.map((r) => (
          <div key={r.id} className={`rounded-2xl border bg-white p-4 shadow-sm ${r.isActive ? "" : "opacity-60"}`}>
            <div className="flex items-start justify-between">
              <div>
                <div className="font-semibold text-slate-800">{r.name}{r.quickAdded && <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] text-amber-700">quick-add</span>}</div>
                <div className="text-xs text-slate-500">{[r.degrees, r.specialty].filter(Boolean).join(" · ")}</div>
              </div>
              <span className="rounded-full bg-blue-50 px-2 py-1 text-xs text-blue-700">{RENT[r.rentType]}{r.rentType !== "FREE" ? ` ৳${r.rentAmount}` : ""}</span>
            </div>
            <div className="mt-2 text-xs text-slate-500">Room: {r.room || "—"}</div>
            <div className="mt-2 flex flex-wrap gap-1">
              {r.schedules.length === 0 && <span className="text-xs text-rose-500">Schedule nai</span>}
              {r.schedules.map((s: any) => <span key={s.id} className="rounded-lg bg-teal-50 px-2 py-1 text-[11px] text-teal-700">{s.dayOfWeek.slice(0, 3)} {s.startTime}-{s.endTime}</span>)}
            </div>
            <div className="mt-3 flex gap-2">
              <a href={`/diagnostic/doctors/${r.id}/statement`} className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700">Statement</a>
              <button onClick={() => openSch(r)} className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium">Schedule</button>
              <button onClick={() => setEdit({ ...r })} className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium">Rent / Room</button>
              <button onClick={async () => { await fetch(`/api/diagnostic/doctors?id=${r.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ isActive: !r.isActive }) }); load(); }} className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium">{r.isActive ? "Deactivate" : "Activate"}</button>
            </div>
          </div>
        ))}
        {rows.length === 0 && <div className="col-span-full rounded-2xl border border-dashed p-8 text-center text-sm text-slate-500">Ekhono kono doctor jora hoyni</div>}
      </div>

      {add && <AddModal mode={add} onClose={() => setAdd(null)} onDone={() => { setAdd(null); load(); flash("Doctor jora hoyeche"); }} />}

      {edit && (
        <Modal title={`Rent / Room — ${edit.name}`} onClose={() => setEdit(null)}>
          <label className="text-xs">Room</label>
          <input className={inp} value={edit.room || ""} onChange={(e) => setEdit({ ...edit, room: e.target.value })} />
          <label className="text-xs">Rent type</label>
          <select className={inp} value={edit.rentType} onChange={(e) => setEdit({ ...edit, rentType: e.target.value })}>
            {Object.entries(RENT).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          {edit.rentType !== "FREE" && (<><label className="text-xs">Rent amount (৳ {edit.rentType === "MONTHLY" ? "per month" : "per session"})</label>
            <input type="number" className={inp} value={edit.rentAmount} onChange={(e) => setEdit({ ...edit, rentAmount: e.target.value })} /></>)}
          <button onClick={async () => {
            const r = await fetch(`/api/diagnostic/doctors?id=${edit.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ room: edit.room || "", rentType: edit.rentType, rentAmount: Number(edit.rentAmount) || 0 }) });
            if (r.ok) { setEdit(null); load(); flash("Save hoyeche"); } else flash("Save hoyni");
          }} className="mt-3 w-full rounded-xl bg-gradient-to-r from-blue-600 to-teal-500 py-2 font-semibold text-white">Save</button>
        </Modal>
      )}

      {sch && (
        <Modal title={`Schedule — ${sch.link.name}`} onClose={() => setSch(null)} wide>
          <div className="space-y-2">
            {sch.rows.map((s, i) => (
              <div key={i} className="grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-2 md:grid-cols-6">
                <select className={inp} value={s.dayOfWeek} onChange={(e) => setSch({ ...sch, rows: sch.rows.map((x, j) => (j === i ? { ...x, dayOfWeek: e.target.value } : x)) })}>
                  {DAYS.map((d) => <option key={d}>{d}</option>)}
                </select>
                <input type="time" className={inp} value={s.startTime} onChange={(e) => setSch({ ...sch, rows: sch.rows.map((x, j) => (j === i ? { ...x, startTime: e.target.value } : x)) })} />
                <input type="time" className={inp} value={s.endTime} onChange={(e) => setSch({ ...sch, rows: sch.rows.map((x, j) => (j === i ? { ...x, endTime: e.target.value } : x)) })} />
                <input type="number" placeholder="Fee ৳" className={inp} value={s.consultationFee} onChange={(e) => setSch({ ...sch, rows: sch.rows.map((x, j) => (j === i ? { ...x, consultationFee: e.target.value } : x)) })} />
                <input type="number" placeholder="Max serial" className={inp} value={s.maxSerials ?? ""} onChange={(e) => setSch({ ...sch, rows: sch.rows.map((x, j) => (j === i ? { ...x, maxSerials: e.target.value ? Number(e.target.value) : null } : x)) })} />
                <button onClick={() => setSch({ ...sch, rows: sch.rows.filter((_, j) => j !== i) })} className="rounded-xl bg-rose-50 text-sm text-rose-600">Remove</button>
              </div>
            ))}
            <button onClick={() => setSch({ ...sch, rows: [...sch.rows, { dayOfWeek: "SATURDAY", startTime: "17:00", endTime: "21:00", consultationFee: sch.link.schedules?.[0]?.consultationFee || 0, maxSerials: null, slotDuration: 10, bookingMode: "SERIAL" }] })} className="rounded-xl bg-slate-100 px-3 py-2 text-sm">+ Slot</button>
          </div>
          <button onClick={async () => {
            const body = { schedules: sch.rows.map((s) => ({ ...s, consultationFee: Number(s.consultationFee) || 0, maxSerials: s.maxSerials || null, slotDuration: Number(s.slotDuration) || 10 })) };
            const r = await fetch(`/api/diagnostic/doctors/${sch.link.id}/schedule`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
            const j = await r.json().catch(() => ({}));
            if (r.ok) { setSch(null); load(); flash("Schedule save hoyeche"); } else flash(j.message || "Save hoyni");
          }} className="mt-3 w-full rounded-xl bg-gradient-to-r from-blue-600 to-teal-500 py-2 font-semibold text-white">Save schedule</button>
        </Modal>
      )}
    </div>
  );
}

function Modal({ title, children, onClose, wide }: any) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-3 md:items-center" onClick={onClose}>
      <div className={`max-h-[90vh] w-full overflow-auto rounded-2xl bg-white p-4 ${wide ? "max-w-3xl" : "max-w-md"}`} onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex justify-between"><h3 className="font-semibold">{title}</h3><button onClick={onClose}>✕</button></div>
        <div className="space-y-2">{children}</div>
      </div>
    </div>
  );
}

function AddModal({ mode, onClose, onDone }: { mode: "link" | "create"; onClose: () => void; onDone: () => void }) {
  const [q, setQ] = useState("");
  const [cands, setCands] = useState<any[]>([]);
  const [pick, setPick] = useState<any>(null);
  const [f, setF] = useState<any>({ fullName: "", degrees: "", specialty: "", phone: "", consultationFee: "", room: "", rentType: "FREE", rentAmount: "" });
  const [err, setErr] = useState("");
  const set = (k: string, v: any) => setF((p: any) => ({ ...p, [k]: v }));
  const search = async () => {
    const r = await fetch(`/api/diagnostic/doctors?search=${encodeURIComponent(q)}`);
    const j = await r.json().catch(() => ({}));
    setCands(j.candidates || []);
  };
  const save = async () => {
    const base = { room: f.room || undefined, rentType: f.rentType, rentAmount: Number(f.rentAmount) || 0 };
    const body = mode === "link" ? { action: "link", doctorId: pick?.id, ...base } : { action: "create", fullName: f.fullName, degrees: f.degrees || undefined, specialty: f.specialty, phone: f.phone || undefined, consultationFee: Number(f.consultationFee) || 0, ...base };
    const r = await fetch("/api/diagnostic/doctors", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (r.ok) onDone(); else setErr(j.message || "Save hoyni");
  };
  return (
    <Modal title={mode === "link" ? "Registered doctor jora" : "Notun doctor (quick add)"} onClose={onClose}>
      {mode === "link" ? (
        <>
          <div className="flex gap-2"><input className={inp} placeholder="Naam ba license" value={q} onChange={(e) => setQ(e.target.value)} /><button onClick={search} className="rounded-xl bg-blue-600 px-3 text-sm text-white">Search</button></div>
          {cands.map((c) => (
            <button key={c.id} onClick={() => setPick(c)} className={`block w-full rounded-xl border p-2 text-left text-sm ${pick?.id === c.id ? "border-teal-500 bg-teal-50" : ""}`}>
              {c.name} <span className="text-xs text-slate-500">{c.specialty} · {c.license}</span>
            </button>
          ))}
        </>
      ) : (
        <>
          <input className={inp} placeholder="Full name" value={f.fullName} onChange={(e) => set("fullName", e.target.value)} />
          <input className={inp} placeholder="Degrees (MBBS, FCPS)" value={f.degrees} onChange={(e) => set("degrees", e.target.value)} />
          <input className={inp} placeholder="Specialty" value={f.specialty} onChange={(e) => set("specialty", e.target.value)} />
          <input className={inp} placeholder="Phone" value={f.phone} onChange={(e) => set("phone", e.target.value)} />
          <input type="number" className={inp} placeholder="Visit fee ৳" value={f.consultationFee} onChange={(e) => set("consultationFee", e.target.value)} />
        </>
      )}
      <input className={inp} placeholder="Room (optional)" value={f.room} onChange={(e) => set("room", e.target.value)} />
      <select className={inp} value={f.rentType} onChange={(e) => set("rentType", e.target.value)}>{Object.entries(RENT).map(([k, v]) => <option key={k} value={k}>Rent: {v}</option>)}</select>
      {f.rentType !== "FREE" && <input type="number" className={inp} placeholder="Rent amount ৳" value={f.rentAmount} onChange={(e) => set("rentAmount", e.target.value)} />}
      {err && <div className="text-sm text-rose-600">{err}</div>}
      <button disabled={mode === "link" && !pick} onClick={save} className="w-full rounded-xl bg-gradient-to-r from-blue-600 to-teal-500 py-2 font-semibold text-white disabled:opacity-40">Add</button>
    </Modal>
  );
}
