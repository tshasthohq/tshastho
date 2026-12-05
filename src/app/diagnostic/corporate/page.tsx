"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRequireAuth } from "@/hooks/useRequireAuth";

const taka = (n: any) => `৳${Math.round(Number(n)).toLocaleString("en-US")}`;
const inp = "w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500";
const dhaka = () => new Date(Date.now() + 6 * 3600 * 1000).toISOString().slice(0, 10);
const blank = () => ({ id: "", name: "", kind: "CORPORATE", contactName: "", phone: "", email: "", address: "", binNo: "", discountPercent: "0", creditLimit: "", termDays: "30" });
const ST: Record<string, string> = { OPEN: "bg-blue-50 text-blue-700", PARTIAL: "bg-amber-50 text-amber-700", PAID: "bg-emerald-50 text-emerald-700", VOID: "bg-slate-100 text-slate-500" };

export default function CorporatePage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER"]);
  const [rows, setRows] = useState<any[]>([]);
  const [invs, setInvs] = useState<any[]>([]);
  const [f, setF] = useState<any>(null);
  const [inv, setInv] = useState<any>(null);
  const [msg, setMsg] = useState("");

  async function load() {
    const [a, b] = await Promise.all([
      fetch("/api/diagnostic/corporate?all=1", { credentials: "include" }).then((r) => r.json()).catch(() => ({})),
      fetch("/api/diagnostic/corporate/invoices", { credentials: "include" }).then((r) => r.json()).catch(() => ({})),
    ]);
    setRows(a.rows || []); setInvs(b.rows || []);
  }
  useEffect(() => { if (user) load(); }, [user]);

  async function save() {
    setMsg("");
    const body: any = { ...f, discountPercent: Number(f.discountPercent || 0), termDays: Number(f.termDays || 0), creditLimit: f.creditLimit === "" ? null : Number(f.creditLimit) };
    delete body.id;
    const r = await fetch("/api/diagnostic/corporate" + (f.id ? `?id=${f.id}` : ""), { method: f.id ? "PATCH" : "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return setMsg("❌ " + (j.message || "Error"));
    setF(null); setMsg("✅ Save hoyeche"); load();
  }
  async function toggle(x: any) {
    await fetch(`/api/diagnostic/corporate?id=${x.id}`, { method: "PATCH", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ isActive: !x.isActive }) });
    load();
  }
  async function createInv() {
    setMsg("");
    const r = await fetch("/api/diagnostic/corporate/invoices", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ corporateId: inv.corporateId, from: inv.from, to: inv.to, vatPercent: Number(inv.vatPercent || 0), sellerBin: inv.sellerBin || undefined, note: inv.note || undefined }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return setMsg("❌ " + (j.message || "Error"));
    window.location.href = `/diagnostic/corporate/invoices/${j.id}`;
  }

  if (loading || !user) return <p className="p-6 text-slate-500">Loading...</p>;
  const set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value });
  return (
    <div className="mx-auto max-w-4xl space-y-4 p-4">
      <div className="rounded-3xl bg-gradient-to-r from-blue-600 to-teal-500 p-5 text-white shadow">
        <h1 className="text-xl font-bold">Corporate / Insurance Billing</h1>
        <p className="text-sm opacity-90">Reception-e "Bill to" select kore order, tarpor ekhan theke Tax Invoice banao.</p>
      </div>
      {msg && <div className="text-sm">{msg}</div>}

      {!f && <button onClick={() => setF(blank())} className="w-full rounded-2xl bg-gradient-to-r from-blue-600 to-teal-500 py-2.5 font-semibold text-white">+ Notun Corporate / Insurance</button>}
      {f && (
        <div className="grid gap-2 rounded-2xl bg-white p-4 shadow sm:grid-cols-2">
          <input className={inp} placeholder="Naam" value={f.name} onChange={set("name")} />
          <select className={inp} value={f.kind} onChange={set("kind")}><option value="CORPORATE">Corporate</option><option value="INSURANCE">Insurance</option></select>
          <input className={inp} placeholder="Contact person" value={f.contactName} onChange={set("contactName")} />
          <input className={inp} placeholder="Phone" value={f.phone} onChange={set("phone")} />
          <input className={inp} placeholder="Email" value={f.email} onChange={set("email")} />
          <input className={inp} placeholder="BIN" value={f.binNo} onChange={set("binNo")} />
          <input className={inp + " sm:col-span-2"} placeholder="Address" value={f.address} onChange={set("address")} />
          <input className={inp} inputMode="decimal" placeholder="Discount %" value={f.discountPercent} onChange={set("discountPercent")} />
          <input className={inp} inputMode="decimal" placeholder="Credit limit (khali = unlimited)" value={f.creditLimit} onChange={set("creditLimit")} />
          <input className={inp} inputMode="numeric" placeholder="Payment term (din)" value={f.termDays} onChange={set("termDays")} />
          <div className="flex gap-2 sm:col-span-2">
            <button onClick={save} className="flex-1 rounded-2xl bg-gradient-to-r from-blue-600 to-teal-500 py-2.5 font-semibold text-white">Save</button>
            <button onClick={() => { setF(null); setMsg(""); }} className="rounded-2xl border px-4">Cancel</button>
          </div>
        </div>
      )}

      {inv && (
        <div className="grid gap-2 rounded-2xl border-2 border-teal-400 bg-white p-4 shadow sm:grid-cols-2">
          <div className="font-bold sm:col-span-2">Invoice: {inv.name}</div>
          <label className="text-xs">From<input type="date" className={inp} value={inv.from} onChange={(e) => setInv({ ...inv, from: e.target.value })} /></label>
          <label className="text-xs">To<input type="date" className={inp} value={inv.to} onChange={(e) => setInv({ ...inv, to: e.target.value })} /></label>
          <input className={inp} inputMode="decimal" placeholder="VAT % (0 = VAT nai)" value={inv.vatPercent} onChange={(e) => setInv({ ...inv, vatPercent: e.target.value })} />
          <input className={inp} placeholder="Amader BIN (optional)" value={inv.sellerBin} onChange={(e) => setInv({ ...inv, sellerBin: e.target.value })} />
          <input className={inp + " sm:col-span-2"} placeholder="Note (optional)" value={inv.note} onChange={(e) => setInv({ ...inv, note: e.target.value })} />
          <div className="flex gap-2 sm:col-span-2">
            <button onClick={createInv} className="flex-1 rounded-2xl bg-gradient-to-r from-blue-600 to-teal-500 py-2.5 font-semibold text-white">Invoice toiri koro</button>
            <button onClick={() => setInv(null)} className="rounded-2xl border px-4">Cancel</button>
          </div>
        </div>
      )}

      {rows.map((x) => (
        <div key={x.id} className={"space-y-1 rounded-2xl bg-white p-3 shadow " + (x.isActive ? "" : "opacity-60")}>
          <div className="flex items-center justify-between gap-2">
            <div><b>{x.name}</b> <span className="rounded bg-teal-50 px-1.5 py-0.5 text-[10px] font-bold text-teal-700">{x.kind}</span>
              <div className="text-xs text-slate-500">{x.phone || ""} · Disc {x.discountPercent}% · {x.termDays} din term{x.creditLimit != null ? ` · Limit ${taka(x.creditLimit)}` : ""}</div></div>
            <div className="text-right text-xs"><div>Invoice hoyni: <b className="text-rose-600">{taka(x.unbilled)}</b></div><div>Invoice-e baki: <b className="text-amber-600">{taka(x.invoiced)}</b></div></div>
          </div>
          <div className="flex gap-3 pt-1 text-xs">
            <button className="font-semibold text-teal-700" onClick={() => setInv({ corporateId: x.id, name: x.name, from: dhaka().slice(0, 8) + "01", to: dhaka(), vatPercent: "0", sellerBin: "", note: "" })}>+ Invoice banao</button>
            <button className="text-blue-600" onClick={() => setF({ id: x.id, name: x.name, kind: x.kind, contactName: x.contactName || "", phone: x.phone || "", email: x.email || "", address: x.address || "", binNo: x.binNo || "", discountPercent: String(x.discountPercent), creditLimit: x.creditLimit == null ? "" : String(x.creditLimit), termDays: String(x.termDays) })}>Edit</button>
            <button className={x.isActive ? "text-rose-600" : "text-emerald-600"} onClick={() => toggle(x)}>{x.isActive ? "Off" : "On"}</button>
          </div>
        </div>
      ))}

      <div className="space-y-1 rounded-2xl bg-white p-3 shadow">
        <div className="text-sm font-bold text-slate-700">Invoices</div>
        {invs.length === 0 && <div className="text-xs text-slate-400">Ekhono invoice nai</div>}
        {invs.map((i) => (
          <Link key={i.id} href={`/diagnostic/corporate/invoices/${i.id}`} className="flex items-center justify-between gap-2 rounded-xl border p-2 text-sm">
            <span><b>{i.invoiceNo}</b> <span className="text-xs text-slate-500">· {i.corporate}</span></span>
            <span className="flex items-center gap-2"><span>{taka(i.total)}</span><span className={"rounded-full px-2 py-0.5 text-[10px] font-semibold " + ST[i.status]}>{i.status}</span></span>
          </Link>
        ))}
      </div>
    </div>
  );
}
