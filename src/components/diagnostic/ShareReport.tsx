"use client";

import { useCallback, useEffect, useState } from "react";
import { Share2, X, MessageCircle, MessageSquare, Link2, Lock, Printer } from "lucide-react";
import { ui } from "@/lib/diagnostic/ui";

type H = { id: string; channel: string; sentTo: string | null; overrideDue: boolean; overrideReason: string | null; createdAt: string };
type Info = { orderNo: string; patientName: string; phone: string; ready: number; due: number; locked: boolean; link: string; canOverride: boolean; history: H[] };

const wa = (p: string) => {
  let x = p.replace(/\D/g, "");
  if (x.startsWith("0")) x = "88" + x;
  return x;
};
const when = (s: string) => new Date(s).toLocaleString("en-GB", { timeZone: "Asia/Dhaka", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });

export default function ShareReport({ orderId }: { orderId: string }) {
  const [open, setOpen] = useState(false);
  const [d, setD] = useState<Info | null>(null);
  const [phone, setPhone] = useState("");
  const [reason, setReason] = useState("");
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    const r = await fetch(`/api/diagnostic/orders/${orderId}/deliver`, { credentials: "include" });
    const j = await r.json();
    if (j.success) { setD(j); setPhone((p) => p || j.phone || ""); }
  }, [orderId]);
  useEffect(() => { if (open) load(); }, [open, load]);

  const override = !!d?.locked && !!d.canOverride && reason.trim().length >= 3;
  const canSend = !!d && d.ready > 0 && (!d.locked || override);
  const text = d ? `আসসালামু আলাইকুম ${d.patientName}, আপনার ডায়াগনস্টিক রিপোর্ট (অর্ডার ${d.orderNo}) প্রস্তুত। রিপোর্ট দেখতে ও ডাউনলোড করতে: ${d.link}` : "";

  async function log(channel: string) {
    const r = await fetch(`/api/diagnostic/orders/${orderId}/deliver`, {
      method: "POST", credentials: "include", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ channel, sentTo: phone, overrideDue: override, overrideReason: override ? reason : undefined }),
    });
    const j = await r.json();
    if (!r.ok) { setMsg(j.message || "Hoyni"); return false; }
    setMsg("Log saved ✓");
    load();
    return true;
  }

  async function send(channel: string) {
    if (!d || !canSend) return;
    if ((channel === "WHATSAPP" || channel === "SMS") && phone.replace(/\D/g, "").length < 10) return setMsg("Enter a phone number");
    if (channel === "WHATSAPP") window.open(`https://wa.me/${wa(phone)}?text=${encodeURIComponent(text)}`, "_blank");
    else if (channel === "SMS") {
      const rs: any = await fetch("/api/diagnostic/sms", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ to: phone, text }) }).then((x) => x.json()).catch(() => ({ mode: "error" }));
      if (rs.mode === "disabled") window.location.href = `sms:${phone}?body=${encodeURIComponent(text)}`;
      else if (!rs.success) return setMsg(rs.message || "Could not send the SMS");
    }
    else if (channel === "COPY") navigator.clipboard?.writeText(d.link).catch(() => {});
    log(channel);
  }

  return (
    <>
      <button onClick={() => setOpen(true)} className={ui.btnGhost}><Share2 size={14} className="mr-1 inline" />Share</button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-3 sm:items-center" onClick={() => setOpen(false)}>
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <div className="text-lg font-bold text-slate-800">Send report to patient</div>
              <button onClick={() => setOpen(false)}><X size={18} /></button>
            </div>
            {!d && <div className="text-sm text-slate-500">Loading…</div>}
            {d && (
              <div className="space-y-3">
                <div className="text-sm text-slate-600">{d.patientName} · {d.orderNo}</div>
                {d.ready === 0 && <div className="rounded-xl bg-amber-50 p-3 text-sm text-amber-700">No verified report yet. Verify it in the Lab first.</div>}
                {d.locked && (
                  <div className="space-y-2 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
                    <div className="flex items-center gap-1 font-semibold"><Lock size={14} /> ৳{d.due.toLocaleString("en-US")} baki, report lock</div>
                    {d.canOverride ? (
                      <>
                        <div className="text-xs">Owner override: enter a reason (kept in the audit log):</div>
                        <input className={ui.field} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. will pay later / hospital referral" />
                      </>
                    ) : <div className="text-xs">Can be sent once the due is paid, or with an owner override.</div>}
                  </div>
                )}
                <div>
                  <label className={ui.label}>Patient phone</label>
                  <input className={ui.field} inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button disabled={!canSend} onClick={() => send("WHATSAPP")} className={ui.btn + " disabled:opacity-40"}><MessageCircle size={14} className="mr-1 inline" />WhatsApp</button>
                  <button disabled={!canSend} onClick={() => send("SMS")} className={ui.btn + " disabled:opacity-40"}><MessageSquare size={14} className="mr-1 inline" />SMS</button>
                  <button disabled={!canSend} onClick={() => send("COPY")} className={ui.btnGhost + " disabled:opacity-40"}><Link2 size={14} className="mr-1 inline" />Copy link</button>
                  <button disabled={!canSend} onClick={() => log("HAND")} className={ui.btnGhost + " disabled:opacity-40"}><Printer size={14} className="mr-1 inline" />Hate dilam</button>
                </div>
                {msg && <div className="text-xs text-slate-600">{msg}</div>}
                <div className="border-t border-slate-100 pt-2">
                  <div className="mb-1 text-xs font-semibold text-slate-500">Delivery history</div>
                  {d.history.length === 0 && <div className="text-xs text-slate-400">Ekhono pathano hoyni</div>}
                  {d.history.map((h) => (
                    <div key={h.id} className="flex justify-between py-0.5 text-xs text-slate-600">
                      <span>{h.channel}{h.sentTo ? ` · ${h.sentTo}` : ""}{h.overrideDue ? " · DUE OVERRIDE" : ""}</span><span>{when(h.createdAt)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
