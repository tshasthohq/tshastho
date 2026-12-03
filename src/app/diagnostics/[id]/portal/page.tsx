"use client";
import { useState } from "react";
import { useParams } from "next/navigation";
import { Loader2, FileText, Wallet } from "lucide-react";
import { ui } from "@/lib/diagnostic/ui";

const money = (n: number) => "৳" + Math.round(n).toLocaleString("en-US");
const J = { headers: { "Content-Type": "application/json" } };

export default function PatientPortal() {
  const { id } = useParams<{ id: string }>();
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [data, setData] = useState<any>(null);
  const [err, setErr] = useState("");
  const [ok, setOk] = useState("");
  const [busy, setBusy] = useState(false);
  const [payFor, setPayFor] = useState<any>(null);
  const [pf, setPf] = useState<any>({ provider: "BKASH", amount: "", trxId: "", senderNo: "" });

  async function login(silent = false) {
    setBusy(true);
    if (!silent) setErr("");
    const r = await fetch(`/api/diagnostics/${id}/portal`, { ...J, method: "POST", body: JSON.stringify({ phone, code }) });
    const d = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) { setData(null); return setErr(d.message || "Login hoyni"); }
    setData(d);
  }
  async function submitPay() {
    setBusy(true); setErr("");
    const r = await fetch(`/api/diagnostics/${id}/portal/pay`, {
      ...J, method: "POST",
      body: JSON.stringify({ phone, code, orderId: payFor.id, provider: pf.provider, amount: Number(pf.amount), trxId: pf.trxId, senderNo: pf.senderNo || undefined }),
    });
    const d = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return setErr(d.message || "Submit hoyni");
    setPayFor(null); setOk("Payment submit hoyeche. Reception verify korle due kome jabe.");
    login(true);
  }
  function openPay(o: any, pay: any) {
    const avail = o.due - o.pendingOnline;
    setPf({ provider: pay?.bkashNo ? "BKASH" : "NAGAD", amount: String(Math.max(0, avail || o.due)), trxId: "", senderNo: "" });
    setErr(""); setOk(""); setPayFor(o);
  }

  const pay = data?.pay;
  const provs: string[] = [];
  if (pay?.bkashNo) provs.push("BKASH");
  if (pay?.nagadNo) provs.push("NAGAD");
  const num = pf.provider === "BKASH" ? pay?.bkashNo : pay?.nagadNo;
  const typ = pf.provider === "BKASH" ? pay?.bkashType : pay?.nagadType;

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="bg-gradient-to-r from-blue-600 to-teal-500 px-4 pb-10 pt-8 text-white">
        <div className="mx-auto max-w-xl">
          <div className="text-xl font-black">Patient Portal</div>
          <div className="text-sm opacity-90">Report, due ar payment ek jaygay</div>
        </div>
      </div>
      <div className="mx-auto -mt-6 max-w-xl space-y-4 px-4 pb-10">
        {err && !payFor && <div className="rounded-2xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{err}</div>}
        {ok && <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">{ok}</div>}

        {!data && (
          <div className={ui.card + " space-y-3"}>
            <div><label className={ui.label}>Phone number</label><input className={ui.field} inputMode="tel" placeholder="01XXXXXXXXX" value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
            <div><label className={ui.label}>Memo / Order number</label><input className={ui.field} placeholder="Memo-te lekha number" value={code} onChange={(e) => setCode(e.target.value)} /></div>
            <button className={ui.btn + " w-full"} disabled={busy || phone.replace(/\D/g, "").length < 10 || !code.trim()} onClick={() => login()}>
              {busy ? <Loader2 className="mx-auto animate-spin" size={16} /> : "Dekhun"}
            </button>
            <div className="text-xs text-slate-400">Apnar phone number ar memo-te lekha number diye dekhte parben.</div>
          </div>
        )}

        {data && (
          <>
            <div className="flex items-center justify-between">
              <div className="text-sm text-slate-600">Hello, <b>{data.name}</b></div>
              <button className="text-xs text-slate-500 underline" onClick={() => { setData(null); setOk(""); setErr(""); }}>Logout</button>
            </div>
            {data.orders.map((o: any) => (
              <div key={o.id} className={ui.card + " space-y-2"}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-semibold text-sm">Memo {o.orderNo}</div>
                    <div className="text-xs text-slate-400">{new Date(o.createdAt).toLocaleDateString("en-GB")}</div>
                  </div>
                  <span className={"rounded-full px-2 py-0.5 text-[11px] font-semibold " + (o.due > 0 ? "bg-amber-50 text-amber-700" : "bg-emerald-50 text-emerald-700")}>{o.due > 0 ? "Due " + money(o.due) : "Paid"}</span>
                </div>
                <div className="text-xs text-slate-500">{o.tests.join(", ")}</div>
                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="rounded-xl bg-slate-50 p-2"><div className="text-slate-400">Total</div><b>{money(o.total)}</b></div>
                  <div className="rounded-xl bg-slate-50 p-2"><div className="text-slate-400">Paid</div><b>{money(o.paid)}</b></div>
                  <div className="rounded-xl bg-slate-50 p-2"><div className="text-slate-400">Due</div><b>{money(o.due)}</b></div>
                </div>
                {o.pendingOnline > 0 && <div className="text-xs text-amber-700">Online payment {money(o.pendingOnline)} verify-er opekkhay ache</div>}
                {o.rejected && o.due > 0 && <div className="rounded-xl bg-rose-50 p-2 text-xs text-rose-700">TrxID {o.rejected.trxId} reject hoyeche{o.rejected.reason ? ": " + o.rejected.reason : ""}. Thik TrxID diye abar submit korun.</div>}
                <div className="flex gap-2">
                  {o.reportLink ? (
                    <a href={o.reportLink} target="_blank" rel="noreferrer" className={ui.btn + " inline-flex items-center gap-1"}><FileText size={14} /> Report</a>
                  ) : (
                    <span className="text-xs text-slate-400">Report ekhono ready noy</span>
                  )}
                  {pay && provs.length > 0 && o.due - o.pendingOnline > 0 && (
                    <button className={ui.btnGhost + " inline-flex items-center gap-1"} onClick={() => openPay(o, pay)}><Wallet size={14} /> Pay due</button>
                  )}
                </div>
              </div>
            ))}
            {data.bookings && data.bookings.length > 0 && (
              <div className={ui.card + " space-y-2"}>
                <div className="text-sm font-semibold">Booking history</div>
                {data.bookings.map((b: any) => (
                  <div key={b.bookingNo} className="rounded-xl bg-slate-50 p-3 text-xs">
                    <div className="flex items-center justify-between"><b>{b.bookingNo}</b><span className="font-semibold">{b.status}</span></div>
                    <div className="text-slate-500">{b.preferredDate} · {b.preferredSlot}{b.homeCollection ? " · Home collection" : ""}</div>
                    {b.items.length > 0 && <div className="text-slate-500">{b.items.join(", ")}</div>}
                    <div className="text-slate-500">Total {money(b.total)}</div>
                    {b.cancelReason && <div className="text-rose-600">{b.cancelReason}</div>}
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {payFor && (
        <div className="fixed inset-0 z-50 flex items-end bg-black/40" onClick={() => setPayFor(null)}>
          <div className="max-h-[92vh] w-full space-y-3 overflow-y-auto rounded-t-3xl bg-white p-5" onClick={(e) => e.stopPropagation()}>
            <div className="text-lg font-black">Online payment</div>
            <div className="text-xs text-slate-500">Memo {payFor.orderNo} · Due {money(payFor.due)}</div>
            <div className="flex gap-2">
              {provs.map((p) => <button key={p} className={pf.provider === p ? ui.btn : ui.btnGhost} onClick={() => setPf({ ...pf, provider: p })}>{p === "BKASH" ? "bKash" : "Nagad"}</button>)}
            </div>
            <div className="rounded-2xl bg-teal-50 p-3 text-sm">
              <div>Ei number-e taka pathan: <b className="text-lg">{num}</b></div>
              <div className="text-xs text-slate-500">{typ === "MERCHANT" ? "Payment option use korun" : "Send Money option use korun"}</div>
              {pay?.instructions && <div className="mt-1 text-xs text-slate-600">{pay.instructions}</div>}
            </div>
            <div className="text-xs text-slate-500">Taka pathano-r por TrxID ar apnar number likhe submit korun.</div>
            <div className="grid grid-cols-2 gap-2">
              <div><label className={ui.label}>Amount</label><input className={ui.field} type="number" value={pf.amount} onChange={(e) => setPf({ ...pf, amount: e.target.value })} /></div>
              <div><label className={ui.label}>Apnar number</label><input className={ui.field} inputMode="tel" value={pf.senderNo} onChange={(e) => setPf({ ...pf, senderNo: e.target.value })} /></div>
            </div>
            <div><label className={ui.label}>TrxID</label><input className={ui.field} placeholder="Jemon 9A1B2C3D4E" value={pf.trxId} onChange={(e) => setPf({ ...pf, trxId: e.target.value })} /></div>
            {err && <div className="rounded-xl bg-rose-50 p-2 text-xs text-rose-700">{err}</div>}
            <div className="flex gap-2">
              <button className={ui.btn} disabled={busy || !Number(pf.amount) || pf.trxId.trim().length < 6} onClick={submitPay}>{busy ? "..." : "Submit"}</button>
              <button className={ui.btnGhost} onClick={() => setPayFor(null)}>Bondho</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
