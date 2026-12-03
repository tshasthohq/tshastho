"use client";
import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Loader2, MapPin, Phone, Clock, Home, Search, Check, Plus, Package, ArrowLeft } from "lucide-react";

const money = (n: number) => "৳" + Math.round(n).toLocaleString("en-US");
const dhakaToday = (add = 0) => new Date(Date.now() + 6 * 3600000 + add * 86400000).toISOString().slice(0, 10);
const FIELD = "w-full rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500";

export default function CenterPage() {
  const { id } = useParams<{ id: string }>();
  const [c, setC] = useState<any>(null);
  const [err, setErr] = useState("");
  const [q, setQ] = useState("");
  const [selT, setSelT] = useState<string[]>([]);
  const [selP, setSelP] = useState<string[]>([]);
  const [f, setF] = useState({ name: "", phone: "", age: "", gender: "", date: dhakaToday(), slot: "", branchId: "", home: false, address: "", note: "" });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [done, setDone] = useState<any>(null);

  useEffect(() => {
    if (!id) return;
    fetch("/api/diagnostics/" + id).then(async (r) => {
      const d = await r.json().catch(() => ({}));
      if (r.ok) setC(d.center); else setErr(d.message || "Center paowa jayni");
    }).catch(() => setErr("Load hoyni"));
  }, [id]);

  const tests: any[] = c?.tests || [];
  const pkgs: any[] = c?.packages || [];
  const covered = useMemo(() => {
    const s = new Set<string>();
    pkgs.filter((p) => selP.includes(p.id)).forEach((p) => p.items.forEach((i: any) => s.add(i.test.id)));
    return s;
  }, [pkgs, selP]);
  const lines = useMemo(() => [
    ...pkgs.filter((p) => selP.includes(p.id)).map((p) => ({ key: "p" + p.id, name: p.name, price: Number(p.price) })),
    ...tests.filter((t) => selT.includes(t.id) && !covered.has(t.id)).map((t) => ({ key: "t" + t.id, name: t.name, price: Number(t.price) })),
  ], [pkgs, tests, selP, selT, covered]);
  const total = lines.reduce((a, l) => a + l.price, 0);
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return (s ? tests.filter((t) => t.name.toLowerCase().includes(s) || t.code.toLowerCase().includes(s)) : tests).slice(0, 40);
  }, [tests, q]);
  const tog = (arr: string[], set: (v: string[]) => void, x: string) => set(arr.includes(x) ? arr.filter((y) => y !== x) : [...arr, x]);

  async function submit() {
    setMsg("");
    if (!lines.length) return setMsg("Ekta test ba package nirbachon korun");
    if (f.name.trim().length < 2) return setMsg("Nam likhun");
    if (!/^(\+?88)?01[3-9]\d{8}$/.test(f.phone.replace(/[\s-]/g, ""))) return setMsg("Valid mobile number din (01XXXXXXXXX)");
    if (f.home && !f.address.trim()) return setMsg("Home collection-er jonno thikana din");
    setBusy(true);
    const body: any = {
      name: f.name, phone: f.phone, preferredDate: f.date, testIds: selT, packageIds: selP, homeCollection: f.home,
    };
    if (f.age) body.age = Number(f.age);
    if (f.gender) body.gender = f.gender;
    if (f.slot) body.preferredSlot = f.slot;
    if (f.branchId) body.branchId = f.branchId;
    if (f.address.trim()) body.address = f.address;
    if (f.note.trim()) body.note = f.note;
    const r = await fetch("/api/diagnostics/" + id + "/bookings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return setMsg(j.message || "Booking hoyni");
    setDone(j.booking);
  }

  if (err) return <div className="p-10 text-center text-slate-500">{err}</div>;
  if (!c) return <div className="flex justify-center p-10"><Loader2 className="animate-spin" /></div>;

  if (done) {
    return (
      <div className="min-h-screen bg-slate-50 p-4">
        <div className="mx-auto mt-10 max-w-md rounded-3xl bg-white p-6 text-center shadow-sm ring-1 ring-slate-100">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600"><Check /></div>
          <h2 className="mt-3 text-xl font-black text-slate-900">Booking request pathano hoyeche</h2>
          <div className="mt-2 text-3xl font-black text-blue-700">{done.bookingNo}</div>
          <p className="mt-2 text-sm text-slate-600">Total {money(done.total)}. {c.centerName} apnake call kore confirm korbe. Booking number ta rekhe din.</p>
          <Link href="/diagnostics" className="mt-4 inline-block rounded-2xl bg-gradient-to-r from-blue-600 to-teal-500 px-5 py-2.5 text-sm font-semibold text-white">Aro center dekhun</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-10">
      <div className="bg-gradient-to-r from-blue-600 to-teal-500 px-4 py-8 text-white">
        <div className="mx-auto max-w-3xl">
          <Link href="/diagnostics" className="mb-2 inline-flex items-center gap-1 text-xs opacity-90"><ArrowLeft size={12} /> Shob center</Link>
        <Link href={"/diagnostics/" + id + "/portal"} className="mb-2 ml-3 inline-flex items-center gap-1 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold">Report / Payment (Patient Portal)</Link>
          <h1 className="text-2xl font-black">{c.centerName}</h1>
          {c.tagline && <div className="text-sm italic opacity-90">{c.tagline}</div>}
          <div className="mt-2 space-y-1 text-xs opacity-95">
            <div className="flex items-center gap-1"><MapPin size={12} /> {[c.address, c.area, c.city].filter(Boolean).join(", ")}</div>
            {c.phone && <div className="flex items-center gap-1"><Phone size={12} /> {c.phone}</div>}
            {c.openTime && c.closeTime && <div className="flex items-center gap-1"><Clock size={12} /> {c.openTime} - {c.closeTime} · {c.isOpen ? "Open" : "Closed"}</div>}
            {c.homeCollection && <div className="flex items-center gap-1"><Home size={12} /> Home collection ache</div>}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-3xl space-y-4 p-4">
        {pkgs.length > 0 && (
          <section>
            <h2 className="mb-2 flex items-center gap-2 font-bold text-slate-900"><Package size={16} /> Packages</h2>
            <div className="space-y-2">
              {pkgs.map((p) => {
                const sum = p.items.reduce((a: number, i: any) => a + Number(i.test.price), 0);
                const on = selP.includes(p.id);
                return (
                  <div key={p.id} className={"rounded-3xl bg-white p-4 ring-1 " + (on ? "ring-blue-500" : "ring-slate-100")}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="font-bold">{p.name}</div>
                        {p.description && <div className="text-xs text-slate-500">{p.description}</div>}
                        <div className="mt-1 text-xs text-slate-600">{p.items.map((i: any) => i.test.name).join(", ")}</div>
                      </div>
                      <div className="shrink-0 text-right">
                        <div className="text-lg font-black text-blue-700">{money(Number(p.price))}</div>
                        {sum > Number(p.price) && <div className="text-[11px] text-slate-400 line-through">{money(sum)}</div>}
                      </div>
                    </div>
                    <button onClick={() => tog(selP, setSelP, p.id)} className={"mt-2 rounded-2xl px-4 py-2 text-sm font-semibold " + (on ? "bg-emerald-50 text-emerald-700" : "bg-gradient-to-r from-blue-600 to-teal-500 text-white")}>
                      {on ? "Selected" : "Select package"}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        <section>
          <h2 className="mb-2 font-bold text-slate-900">Tests</h2>
          <div className="mb-2 flex items-center gap-2 rounded-2xl bg-white px-3 py-2 ring-1 ring-slate-100">
            <Search size={16} className="text-slate-400" />
            <input className="w-full bg-transparent text-sm outline-none" placeholder="Test khujun..." value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <div className="divide-y divide-slate-100 overflow-hidden rounded-3xl bg-white ring-1 ring-slate-100">
            {shown.map((t) => {
              const on = selT.includes(t.id);
              const inPkg = covered.has(t.id);
              return (
                <button key={t.id} onClick={() => tog(selT, setSelT, t.id)} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left">
                  <div className="min-w-0">
                    <div className="text-sm font-medium">{t.name}</div>
                    <div className="text-[11px] text-slate-400">
                      {t.sampleType || ""}{t.fastingRequired ? " · Fasting lagbe" : ""}{t.reportingHours ? " · Report " + t.reportingHours + "h" : ""}{inPkg ? " · Package-e ache" : ""}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-sm font-bold text-blue-700">{money(Number(t.price))}</span>
                    <span className={"flex h-6 w-6 items-center justify-center rounded-full " + (on ? "bg-emerald-500 text-white" : "bg-slate-100 text-slate-500")}>{on ? <Check size={14} /> : <Plus size={14} />}</span>
                  </div>
                </button>
              );
            })}
            {shown.length === 0 && <div className="p-4 text-sm text-slate-500">Kono test paowa jayni</div>}
          </div>
        </section>

        <section className="space-y-3 rounded-3xl bg-white p-4 ring-1 ring-slate-100">
          <h2 className="font-bold text-slate-900">Booking</h2>
          {lines.length > 0 ? (
            <div className="rounded-2xl bg-slate-50 p-3 text-sm">
              {lines.map((l) => <div key={l.key} className="flex justify-between"><span>{l.name}</span><span>{money(l.price)}</span></div>)}
              <div className="mt-1 flex justify-between border-t border-slate-200 pt-1 font-bold"><span>Total</span><span className="text-blue-700">{money(total)}</span></div>
            </div>
          ) : <div className="text-sm text-slate-500">Upor theke test ba package select korun</div>}

          <input className={FIELD} placeholder="Rogir nam *" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          <input className={FIELD} inputMode="tel" placeholder="Mobile number * (01XXXXXXXXX)" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
          <div className="grid grid-cols-2 gap-2">
            <input className={FIELD} type="number" min="0" max="130" placeholder="Boyosh" value={f.age} onChange={(e) => setF({ ...f, age: e.target.value })} />
            <select className={FIELD} value={f.gender} onChange={(e) => setF({ ...f, gender: e.target.value })}>
              <option value="">Gender</option><option value="MALE">Male</option><option value="FEMALE">Female</option><option value="OTHER">Other</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input className={FIELD} type="date" min={dhakaToday()} max={dhakaToday(30)} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} />
            <select className={FIELD} value={f.slot} onChange={(e) => setF({ ...f, slot: e.target.value })}>
              <option value="">Shomoy (jekono)</option><option value="MORNING">Shokal</option><option value="NOON">Dupur</option><option value="EVENING">Bikel</option>
            </select>
          </div>
          {c.branches?.length > 1 && (
            <select className={FIELD} value={f.branchId} onChange={(e) => setF({ ...f, branchId: e.target.value })}>
              <option value="">Branch (jekono)</option>
              {c.branches.map((b: any) => <option key={b.id} value={b.id}>{b.name}{b.city ? " - " + b.city : ""}</option>)}
            </select>
          )}
          {c.homeCollection && (
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.home} onChange={(e) => setF({ ...f, home: e.target.checked })} /> Home collection chai</label>
          )}
          {f.home && <textarea className={FIELD} rows={2} placeholder="Puro thikana *" value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} />}
          <textarea className={FIELD} rows={2} placeholder="Note (optional)" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} />
          {msg && <div className="text-sm text-rose-600">{msg}</div>}
          <button disabled={busy} onClick={submit} className="w-full rounded-2xl bg-gradient-to-r from-blue-600 to-teal-500 py-3 text-sm font-bold text-white disabled:opacity-60">
            {busy ? "Pathano hocche..." : "Booking request pathan"}
          </button>
          <p className="text-center text-[11px] text-slate-400">Payment center-e giye hobe. Center apnake call kore confirm korbe.</p>
        </section>
      </div>
    </div>
  );
}
