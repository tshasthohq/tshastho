"use client";
import { useEffect, useState } from "react";
import { Loader2, Phone, MapPin, Home, Clock, Lock, CheckCircle2, ShieldCheck } from "lucide-react";
import BackHeader from "@/components/BackHeader";
import { Field, fld, api } from "@/components/blood-bank/Sheet";

function Switch({ on, onChange, title, hint }: { on: boolean; onChange: (v: boolean) => void; title: string; hint: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className="w-full flex items-center justify-between gap-3 bg-slate-50 border border-slate-100 rounded-2xl px-4 py-3 text-left">
      <span className="min-w-0">
        <span className="block text-sm font-bold text-slate-900">{title}</span>
        <span className="block text-xs text-slate-500">{hint}</span>
      </span>
      <span className={`w-12 h-7 rounded-full p-0.5 shrink-0 transition ${on ? "bg-emerald-500" : "bg-slate-300"}`}>
        <span className={`block w-6 h-6 rounded-full bg-white shadow transition ${on ? "translate-x-5" : ""}`} />
      </span>
    </button>
  );
}

const toForm = (b: any) => ({
  phone: b.phone || "", area: b.area || "", address: b.address || "",
  is24h: !!b.is24h, openTime: b.openTime || "", closeTime: b.closeTime || "", isOpen: b.isOpen !== false,
});

export default function BankProfilePage() {
  const [bank, setBank] = useState<any>(null);
  const [f, setF] = useState<any>(toForm({}));
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [saved, setSaved] = useState(false);
  const set = (k: string, v: any) => { setSaved(false); setF((p: any) => ({ ...p, [k]: v })); };

  useEffect(() => {
    api("/api/blood-bank/profile", "GET")
      .then((d) => { setBank(d.bank); setF(toForm(d.bank)); })
      .catch((e) => setMsg(e.message))
      .finally(() => setLoading(false));
  }, []);

  async function save() {
    setBusy(true);
    setMsg("");
    setSaved(false);
    try {
      const d = await api("/api/blood-bank/profile", "PATCH", f);
      setBank(d.bank);
      setF(toForm(d.bank));
      setSaved(true);
    } catch (e: any) {
      setMsg(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-28" style={{ colorScheme: "light" }}>
      <BackHeader title="Blood bank profile" />
      <div className="max-w-md mx-auto p-4 space-y-4">
        {loading ? (
          <div className="flex justify-center py-12 text-slate-400"><Loader2 className="animate-spin" /></div>
        ) : !bank ? (
          <p className="text-sm text-red-600 bg-red-50 rounded-xl p-4">{msg || "Could not load the profile"}</p>
        ) : (
          <>
            <div className="bg-white rounded-3xl border border-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] p-5 space-y-3">
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5"><Lock size={12} />Verified details</p>
              <div className="rounded-xl bg-slate-50 border border-slate-100 px-4 py-3">
                <p className="text-[11px] font-bold text-slate-400 tracking-wider">BLOOD BANK</p>
                <p className="font-bold text-slate-900">{bank.name}</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-slate-50 border border-slate-100 px-4 py-3">
                  <p className="text-[11px] font-bold text-slate-400 tracking-wider">LICENSE</p>
                  <p className="font-bold text-slate-900 text-sm break-all">{bank.dghsLicense}</p>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-100 px-4 py-3">
                  <p className="text-[11px] font-bold text-slate-400 tracking-wider">DISTRICT</p>
                  <p className="font-bold text-slate-900 text-sm">{bank.district}</p>
                </div>
              </div>
              <p className="text-xs text-slate-400 flex items-start gap-1.5"><ShieldCheck size={14} className="shrink-0 mt-0.5 text-emerald-500" />Name, license and district were verified, so changing them needs Tshastho support.</p>
            </div>

            <div className="bg-white rounded-3xl border border-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] p-5 space-y-4">
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Contact and location</p>
              <Field label="Phone *" icon={Phone}>
                <input type="tel" inputMode="tel" className={fld} placeholder="01XXXXXXXXX" value={f.phone} onChange={(e) => set("phone", e.target.value)} />
              </Field>
              <Field label="Area or thana" icon={MapPin}>
                <input className={fld} placeholder="e.g. Boalia" value={f.area} onChange={(e) => set("area", e.target.value)} />
              </Field>
              <Field label="Full address *" icon={Home}>
                <input className={fld} placeholder="House, road, area" value={f.address} onChange={(e) => set("address", e.target.value)} />
              </Field>
            </div>

            <div className="bg-white rounded-3xl border border-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] p-5 space-y-4">
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Opening hours</p>
              <Switch on={f.isOpen} onChange={(v) => set("isOpen", v)} title="Open for patients now" hint="Turn this off to show Closed now in the public list." />
              <Switch on={f.is24h} onChange={(v) => set("is24h", v)} title="Open 24 hours" hint="Skips the opening and closing times." />
              {!f.is24h && (
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Opens at" icon={Clock}>
                    <input type="time" className={fld} value={f.openTime} onChange={(e) => set("openTime", e.target.value)} />
                  </Field>
                  <Field label="Closes at" icon={Clock}>
                    <input type="time" className={fld} value={f.closeTime} onChange={(e) => set("closeTime", e.target.value)} />
                  </Field>
                </div>
              )}
            </div>

            {msg && <p className="text-sm text-red-600 bg-red-50 rounded-xl p-3">{msg}</p>}
            {saved && (
              <p className="text-sm text-emerald-700 bg-emerald-50 rounded-xl p-3 flex items-center gap-2"><CheckCircle2 size={16} />Saved. The public list now shows your new details.</p>
            )}
            <button disabled={busy} onClick={save} className="w-full bg-red-600 disabled:opacity-60 text-white font-bold py-3.5 rounded-xl shadow-md shadow-red-200">
              {busy ? "Saving..." : "Save changes"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
