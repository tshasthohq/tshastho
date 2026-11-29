"use client";
import { useEffect, useState, useCallback } from "react";
import { Loader2, Droplet, MapPin, Phone, Building2, CheckCircle2, Activity, ClipboardList } from "lucide-react";
import BackHeader from "@/components/BackHeader";
import { Sheet, Field, fld, api } from "@/components/blood-bank/Sheet";
import { groupLabel } from "@/lib/bd-locations";
import { ago } from "@/lib/blood-bank-ui";

const URG: Record<string, { t: string; c: string }> = {
  CRITICAL: { t: "Critical", c: "bg-red-100 text-red-700" },
  TODAY: { t: "Today", c: "bg-amber-100 text-amber-700" },
  SCHEDULED: { t: "Scheduled", c: "bg-blue-100 text-blue-700" },
};
const hhmm = (d: string) => new Date(d).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

export default function RequestInboxPage() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [target, setTarget] = useState<any>(null);
  const [units, setUnits] = useState("1");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    try {
      const d = await api("/api/blood-bank/requests", "GET");
      setItems(d.requests || []);
      setErr("");
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  function openOffer(r: any) {
    setTarget(r);
    setUnits(String(Math.min(r.units, r.available)));
    setMessage("");
    setMsg("");
  }

  async function send() {
    setBusy(true);
    setMsg("");
    try {
      await api(`/api/blood-bank/requests/${target.id}/offer`, "POST", { units: Number(units) || 1, message });
      setTarget(null);
      await load();
    } catch (e: any) {
      setMsg(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function withdraw(id: string) {
    if (!confirm("Withdraw your offer for this request?")) return;
    try {
      await api(`/api/blood-bank/requests/${id}/offer`, "DELETE");
      await load();
    } catch (e: any) {
      setErr(e.message);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-24" style={{ colorScheme: "light" }}>
      <BackHeader title="Blood requests" />
      <div className="max-w-2xl mx-auto px-4 pt-4 space-y-4">
        <p className="text-xs text-slate-500">Open requests in your district. Send an offer only when you have tested bags. The patient sees your name and number, and the offer stays active for 6 hours.</p>
        {err && <p className="text-sm text-red-600 bg-red-50 rounded-xl p-3">{err}</p>}

        {loading ? (
          <div className="flex justify-center py-12 text-slate-400"><Loader2 className="animate-spin" /></div>
        ) : items.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-3xl border border-slate-100">
            <Droplet className="mx-auto text-slate-300 mb-2" size={36} />
            <p className="font-bold text-slate-700">No open requests in your district</p>
          </div>
        ) : (
          items.map((r) => (
            <div key={r.id} className="bg-white rounded-3xl border border-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] p-4">
              <div className="flex items-start gap-3">
                <div className="w-14 h-14 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center text-xl font-extrabold shrink-0">{groupLabel(r.bloodGroup)}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${URG[r.urgency]?.c}`}>{URG[r.urgency]?.t}</span>
                    <span className="text-xs text-slate-400">{ago(r.createdAt)}</span>
                  </div>
                  <p className="font-bold text-slate-900 mt-1 flex items-center gap-1 truncate"><Building2 size={14} className="text-slate-400 shrink-0" />{r.hospital}</p>
                  <p className="text-sm text-slate-500 flex items-center gap-1"><MapPin size={13} />{[r.upazila].filter(Boolean).join(", ") || "Same district"} · {r.units} bag{r.units > 1 ? "s" : ""} needed</p>
                  {r.note && <p className="text-sm text-slate-600 mt-1 line-clamp-2">{r.note}</p>}
                </div>
              </div>

              <div className={`mt-3 rounded-xl px-3 py-2 text-xs font-bold flex items-center justify-between ${r.available > 0 ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>
                <span>Your tested {groupLabel(r.bloodGroup)} bags</span>
                <span>{r.available}</span>
              </div>
              {r.otherOffers > 0 && <p className="text-[11px] text-slate-400 mt-1.5">{r.otherOffers} other blood bank{r.otherOffers > 1 ? "s have" : " has"} offered</p>}

              {r.myOffer ? (
                <div className="mt-3 space-y-2">
                  <div className="rounded-xl bg-emerald-50 border border-emerald-100 p-3 text-sm text-emerald-800 flex items-start gap-2">
                    <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
                    <span>Offer sent for {r.myOffer.units} bag{r.myOffer.units > 1 ? "s" : ""}. Active until {hhmm(r.myOffer.holdUntil)}.</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <a href={`tel:${r.contactPhone}`} className="flex items-center justify-center gap-1.5 bg-emerald-600 text-white font-bold py-3 rounded-xl text-sm"><Phone size={15} />Call{r.patientName ? ` ${r.patientName.split(" ")[0]}` : ""}</a>
                    <button onClick={() => withdraw(r.id)} className="bg-white border border-slate-200 text-slate-700 font-bold py-3 rounded-xl text-sm">Withdraw</button>
                  </div>
                </div>
              ) : r.available > 0 ? (
                <button onClick={() => openOffer(r)} className="mt-3 w-full bg-red-600 text-white font-bold py-3 rounded-xl shadow-md shadow-red-200 active:scale-95 transition">Offer {Math.min(r.units, r.available)} bag{Math.min(r.units, r.available) > 1 ? "s" : ""}</button>
              ) : (
                <button disabled className="mt-3 w-full bg-slate-100 text-slate-400 font-bold py-3 rounded-xl">No tested {groupLabel(r.bloodGroup)} bags</button>
              )}
            </div>
          ))
        )}
      </div>

      {target && (
        <Sheet
          title={`Offer ${groupLabel(target.bloodGroup)} blood`}
          onClose={() => setTarget(null)}
          footer={
            <>
              {msg && <p className="text-sm text-red-600 bg-red-50 rounded-xl p-3 mb-3">{msg}</p>}
              <button disabled={busy} onClick={send} className="w-full bg-red-600 disabled:opacity-60 text-white font-bold py-3.5 rounded-xl shadow-md shadow-red-200">{busy ? "Sending..." : "Send offer"}</button>
            </>
          }
        >
          <p className="text-sm text-slate-600">{target.hospital}. {target.units} bag{target.units > 1 ? "s" : ""} needed. You have {target.available} tested.</p>
          <Field label="Bags you can provide" icon={Activity}>
            <input type="number" min={1} max={Math.min(target.units, target.available)} className={fld} value={units} onChange={(e) => setUnits(e.target.value)} />
          </Field>
          <Field label="Message (optional)" icon={ClipboardList}>
            <input className={fld} placeholder="e.g. Please bring the requisition form" value={message} onChange={(e) => setMessage(e.target.value)} />
          </Field>
          <p className="text-xs text-slate-400">Your offer does not lock the bags. Screening results and crossmatch are still required before issue.</p>
        </Sheet>
      )}
    </div>
  );
}
