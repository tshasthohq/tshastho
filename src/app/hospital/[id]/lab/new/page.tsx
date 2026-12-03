"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";

const card =
  "rounded-3xl border border-white/70 bg-white/95 backdrop-blur-xl shadow-[0_8px_30px_rgba(30,64,175,0.08)]";
const input =
  "w-full rounded-2xl border border-blue-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500";

export default function NewLabOrderPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [branches, setBranches] = useState<any[]>([]);
  const [tests, setTests] = useState<any[]>([]);
  const [branchId, setBranchId] = useState("");
  const [patientName, setPatientName] = useState("");
  const [patientPhone, setPatientPhone] = useState("");
  const [doctorName, setDoctorName] = useState("");
  const [notes, setNotes] = useState("");
  const [search, setSearch] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [appt, setAppt] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const [b, t] = await Promise.all([
          fetch(`/api/hospitals/${id}/branches`, { credentials: "include" }).then((r) => r.json()),
          fetch(`/api/hospitals/${id}/lab-tests`, { credentials: "include" }).then((r) => r.json()),
        ]);
        const bl = b.branches || [];
        setBranches(bl);
        const q = new URLSearchParams(window.location.search);
        const qb = q.get("branch");
        if (qb && bl.some((x: any) => x.id === qb)) setBranchId(qb);
        else if (bl[0]) setBranchId(bl[0].id);
        setPatientName(q.get("name") || "");
        setPatientPhone(q.get("phone") || "");
        setDoctorName(q.get("doctor") || "");
        setAppt(q.get("appt") || "");
        setTests(t.tests || []);
      } catch {
        setError("Could not load data");
      }
    })();
  }, [id]);

  const shown = tests.filter((t) => t.name.toLowerCase().includes(search.trim().toLowerCase()));
  const total = tests.filter((t) => picked.includes(t.id)).reduce((s, t) => s + t.price, 0);
  const toggle = (tid: string) => setPicked((p) => (p.includes(tid) ? p.filter((x) => x !== tid) : [...p, tid]));

  async function submit() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/hospitals/${id}/lab-orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          branchId,
          hospitalAppointmentId: appt || undefined,
          patientName,
          patientPhone: patientPhone || undefined,
          doctorName: doctorName || undefined,
          notes: notes || undefined,
          testIds: picked,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) setError(d.error || d.message || "Could not create order");
      else router.push(`/hospital/${id}/lab/${d.order.id}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-6 pb-20">
      <Link href={`/hospital/${id}/lab`} className="text-sm font-semibold text-blue-700">
        ← Lab orders
      </Link>
      <h1 className="mt-2 text-2xl font-bold text-slate-900">New lab order</h1>

      <div className={`${card} mt-4 grid grid-cols-2 gap-2 p-4`}>
        <div className="col-span-2">
          <p className="text-xs font-medium text-slate-500">Branch</p>
          <select value={branchId} onChange={(e) => setBranchId(e.target.value)} className={input}>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <p className="text-xs font-medium text-slate-500">Patient name</p>
          <input value={patientName} onChange={(e) => setPatientName(e.target.value)} className={input} />
        </div>
        <div>
          <p className="text-xs font-medium text-slate-500">Phone</p>
          <input value={patientPhone} onChange={(e) => setPatientPhone(e.target.value)} className={input} />
        </div>
        <div className="col-span-2">
          <p className="text-xs font-medium text-slate-500">Doctor (optional)</p>
          <input value={doctorName} onChange={(e) => setDoctorName(e.target.value)} className={input} />
        </div>
        <div className="col-span-2">
          <p className="text-xs font-medium text-slate-500">Notes (optional)</p>
          <input value={notes} onChange={(e) => setNotes(e.target.value)} className={input} />
        </div>
      </div>

      <div className={`${card} mt-4 p-4`}>
        <p className="font-semibold text-slate-900">Select tests</p>
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search test" className={`${input} mt-2`} />
        {tests.length === 0 && <p className="mt-3 text-sm text-slate-500">No tests yet. Add them in Test list first.</p>}
        <div className="mt-2 max-h-80 space-y-1 overflow-y-auto">
          {shown.map((t) => (
            <label key={t.id} className="flex items-center justify-between gap-2 rounded-2xl px-2 py-2 text-sm hover:bg-blue-50">
              <span className="flex min-w-0 items-center gap-2 text-slate-800">
                <input type="checkbox" checked={picked.includes(t.id)} onChange={() => toggle(t.id)} />
                <span className="truncate">{t.name}</span>
              </span>
              <span className="shrink-0 font-semibold text-slate-900">৳{t.price.toLocaleString("en-US")}</span>
            </label>
          ))}
        </div>
      </div>

      {error && <p className="mt-3 rounded-2xl bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>}
      <div className="mt-4 flex items-center justify-between gap-3">
        <p className="text-sm text-slate-700">
          {picked.length} test(s) · <span className="font-bold text-slate-900">৳{total.toLocaleString("en-US")}</span>
        </p>
        <button
          disabled={busy || picked.length === 0 || patientName.trim().length < 2 || !branchId}
          onClick={submit}
          className="rounded-2xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white disabled:opacity-50"
        >
          {busy ? "Creating…" : "Create order"}
        </button>
      </div>
    </main>
  );
}
