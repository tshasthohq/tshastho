"use client";
import { useEffect, useState, use } from "react";
import { Briefcase, Loader2, CheckCircle2 } from "lucide-react";

const money = (n: any) => (n == null ? "" : "৳" + Math.round(Number(n)).toLocaleString("en-BD"));
const field = "w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500";

export default function CareersPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [d, setD] = useState<any>(null);
  const [err, setErr] = useState("");
  const [job, setJob] = useState<any>(null);
  const [f, setF] = useState({ name: "", phone: "", email: "", experience: "", expectedSalary: "", note: "" });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    fetch("/api/diagnostics/" + id + "/jobs")
      .then((r) => r.json().then((j) => ({ ok: r.ok, j })))
      .then(({ ok, j }) => (ok ? setD(j) : setErr(j.message || "Page paowa jayni")))
      .catch(() => setErr("Load hoyni"));
  }, [id]);

  async function apply() {
    setBusy(true); setMsg("");
    const r = await fetch("/api/diagnostics/" + id + "/jobs", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jobId: job.id, ...f, expectedSalary: f.expectedSalary === "" ? null : Number(f.expectedSalary) }),
    });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return setMsg(j.message || "Hoyni");
    setDone(true);
  }

  if (err) return <div className="p-10 text-center text-slate-500">{err}</div>;
  if (!d) return <div className="p-10 flex justify-center"><Loader2 className="animate-spin" /></div>;

  return (
    <div className="mx-auto max-w-2xl space-y-4 p-4">
      <div className="rounded-3xl bg-gradient-to-r from-blue-600 to-teal-500 p-6 text-white">
        <div className="flex items-center gap-2 text-xl font-bold"><Briefcase size={22} /> Career</div>
        <div className="text-sm opacity-90">{d.center}</div>
      </div>

      {done ? (
        <div className="rounded-3xl border border-emerald-200 bg-emerald-50 p-6 text-center space-y-2">
          <CheckCircle2 className="mx-auto text-emerald-600" size={40} />
          <div className="font-bold text-emerald-800">Apnar application peyechi</div>
          <div className="text-sm text-emerald-700">Shortlist hole amra phone-e jogajog korbo. Dhonnobad.</div>
        </div>
      ) : job ? (
        <div className="rounded-3xl border border-slate-100 bg-white p-5 shadow-sm space-y-3">
          <div className="font-bold">{job.title} <span className="text-xs font-normal text-slate-400">er jonno apply</span></div>
          <input className={field} placeholder="Apnar nam" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          <input className={field} inputMode="tel" placeholder="Mobile (01XXXXXXXXX)" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
          <input className={field} placeholder="Email (optional)" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
          <input className={field} placeholder="Obhiggota (jemon: 2 bochor, ABC Diagnostic)" value={f.experience} onChange={(e) => setF({ ...f, experience: e.target.value })} />
          <input className={field} type="number" placeholder="Expected salary (optional)" value={f.expectedSalary} onChange={(e) => setF({ ...f, expectedSalary: e.target.value })} />
          <textarea className={field} rows={3} placeholder="Kichu bolar thakle (optional)" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} />
          {msg && <div className="text-sm text-rose-600">{msg}</div>}
          <div className="flex gap-2">
            <button disabled={busy || f.name.trim().length < 2 || f.phone.trim().length < 11} onClick={apply} className="flex-1 rounded-2xl bg-gradient-to-r from-blue-600 to-teal-500 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Pathachchi..." : "Apply korun"}</button>
            <button onClick={() => setJob(null)} className="rounded-2xl border border-slate-200 px-4 text-sm">Back</button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {d.jobs.length === 0 && <div className="rounded-3xl border border-slate-100 bg-white p-6 text-center text-sm text-slate-500">Ekhon kono khola position nai</div>}
          {d.jobs.map((j: any) => (
            <div key={j.id} className="rounded-3xl border border-slate-100 bg-white p-5 shadow-sm space-y-2">
              <div className="flex items-start justify-between gap-3">
                <div><div className="font-bold">{j.title}</div><div className="text-xs text-slate-500">{j.department ? j.department + " · " : ""}{j.vacancies} jon{j.closeDate ? " · shesh tarikh " + j.closeDate : ""}</div></div>
                <button onClick={() => setJob(j)} className="shrink-0 rounded-2xl bg-gradient-to-r from-blue-600 to-teal-500 px-4 py-2 text-sm font-semibold text-white">Apply</button>
              </div>
              {j.description && <div className="text-sm text-slate-600 whitespace-pre-line">{j.description}</div>}
              {j.requirements && <div className="text-sm text-slate-600 whitespace-pre-line"><b>Joggota:</b> {j.requirements}</div>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
