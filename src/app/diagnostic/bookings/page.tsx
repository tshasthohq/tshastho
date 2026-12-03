"use client";
import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import { Loader2, CalendarCheck, Phone, Home, MapPin } from "lucide-react";

const J = { credentials: "include" as const, headers: { "Content-Type": "application/json" } };
const TABS = ["PENDING", "CONFIRMED", "COMPLETED", "CANCELLED", "NO_SHOW", "ALL"];
const SLOT: Record<string, string> = { MORNING: "Shokal", NOON: "Dupur", EVENING: "Bikel" };
const STYLE: Record<string, string> = {
  PENDING: "bg-amber-50 text-amber-700",
  CONFIRMED: "bg-sky-50 text-sky-700",
  COMPLETED: "bg-emerald-50 text-emerald-700",
  CANCELLED: "bg-rose-50 text-rose-700",
  NO_SHOW: "bg-slate-100 text-slate-600",
};
const money = (n: number) => "৳" + Math.round(n).toLocaleString("en-US");

export default function BookingsPage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER", "DIAGNOSTIC_STAFF"]);
  const [tab, setTab] = useState("PENDING");
  const [date, setDate] = useState("");
  const [q, setQ] = useState("");
  const [list, setList] = useState<any[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const p = new URLSearchParams({ status: tab });
    if (date) p.set("date", date);
    if (q.trim()) p.set("q", q.trim());
    const r = await fetch("/api/diagnostic/bookings?" + p.toString(), { credentials: "include" });
    const d = await r.json().catch(() => ({}));
    if (r.ok) { setList(d.bookings); setCounts(d.counts || {}); }
    else setMsg(d.message || "Load hoyni");
  }, [tab, date, q]);
  useEffect(() => { if (user) load(); }, [user, load]);

  async function act(b: any, action: string, extra: any = {}) {
    setBusy(true); setMsg("");
    const r = await fetch("/api/diagnostic/bookings/" + b.id, { ...J, method: "PATCH", body: JSON.stringify({ action, ...extra }) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return setMsg(j.message || "Hoyni");
    load();
  }
  function cancel(b: any) {
    const reason = window.prompt("Cancel-er karon:");
    if (reason && reason.trim()) act(b, "CANCEL", { reason: reason.trim() });
  }
  function notifyText(b: any) {
    const slot = b.preferredSlot ? " (" + (SLOT[b.preferredSlot] || b.preferredSlot) + ")" : "";
    const when = b.preferredDate + slot;
    const hi = "Dear " + b.name + ", ";
    if (b.status === "CONFIRMED") return hi + "your booking " + b.bookingNo + " is confirmed for " + when + "." + (b.homeCollection ? " Our team will collect the sample at your address." : " Please visit us at the scheduled time.") + " Thank you.";
    if (b.status === "CANCELLED") return hi + "your booking " + b.bookingNo + " has been cancelled." + (b.cancelReason ? " Reason: " + b.cancelReason + "." : "") + " You can book again anytime.";
    if (b.status === "NO_SHOW") return hi + "we missed you for booking " + b.bookingNo + " (" + when + "). Please call us to reschedule.";
    if (b.status === "COMPLETED") return hi + "thank you for visiting us. Booking " + b.bookingNo + " is complete.";
    return hi + "we received your booking " + b.bookingNo + " for " + when + ". We will confirm shortly.";
  }
  function notify(b: any, ch: "WHATSAPP" | "SMS") {
    const text = notifyText(b);
    const d = String(b.phone || "").replace(/\D/g, "");
    const num = d.startsWith("880") ? d : d.startsWith("0") ? "88" + d : "880" + d;
    if (ch === "WHATSAPP") window.open("https://wa.me/" + num + "?text=" + encodeURIComponent(text), "_blank");
    else window.location.href = "sms:" + b.phone + "?body=" + encodeURIComponent(text);
  }
  function resched(b: any) {
    const d = window.prompt("Notun tarikh (YYYY-MM-DD):", b.preferredDate);
    if (d && /^\d{4}-\d{2}-\d{2}$/.test(d)) act(b, "EDIT", { preferredDate: d });
  }

  if (loading || !user) return <div className="p-10 flex justify-center"><Loader2 className="animate-spin" /></div>;

  return (
    <div className="max-w-3xl mx-auto p-4 space-y-4">
      <div className="rounded-3xl bg-gradient-to-r from-blue-600 to-teal-500 p-5 text-white">
        <div className="flex items-center gap-2 text-lg font-semibold"><CalendarCheck size={20} /> Patient Bookings</div>
        <div className="text-sm opacity-90">Online booking confirm, reschedule, cancel ar order toiri</div>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)} className={(tab === t ? ui.btn : ui.btnGhost) + " whitespace-nowrap"}>
            {t === "NO_SHOW" ? "No-show" : t[0] + t.slice(1).toLowerCase()}
            {t !== "ALL" && counts[t] ? " (" + counts[t] + ")" : ""}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <input className={ui.field} type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        <input className={ui.field} placeholder="Name / phone / BK no" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {msg && <div className={ui.card + " text-sm text-rose-600"}>{msg}</div>}

      <div className="space-y-3">
        {list.length === 0 && <div className={ui.card + " text-sm text-slate-500"}>Kono booking nai</div>}
        {list.map((b) => {
          const items: any[] = Array.isArray(b.items) ? b.items : [];
          const open = b.status === "PENDING" || b.status === "CONFIRMED";
          return (
            <div key={b.id} className={ui.card + " space-y-2"}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-semibold">{b.name} <span className="text-xs text-slate-400">{b.age ? b.age + "y" : ""} {b.gender ? "· " + b.gender : ""}</span></div>
                  <a href={"tel:" + b.phone} className="text-sm text-blue-700 inline-flex items-center gap-1"><Phone size={12} /> {b.phone}</a>
                </div>
                <div className="text-right shrink-0">
                  <span className={"text-[11px] px-2 py-0.5 rounded-full " + (STYLE[b.status] || "bg-slate-100")}>{b.status}</span>
                  <div className="text-[11px] text-slate-400 mt-1">{b.bookingNo}</div>
                </div>
              </div>
              <div className="text-sm text-slate-600">
                {b.preferredDate}{b.preferredSlot ? " · " + SLOT[b.preferredSlot] : ""}
                {b.homeCollection && <span className="ml-2 inline-flex items-center gap-1 text-teal-700"><Home size={12} /> Home collection</span>}
              </div>
              {b.homeCollection && b.address && <div className="text-xs text-slate-500 flex items-start gap-1"><MapPin size={12} className="mt-0.5" /> {b.address}</div>}
              <div className="text-xs text-slate-600">{items.map((i) => i.name).join(", ")}</div>
                <div className="flex gap-2 pt-1">
                  <button className="text-xs text-emerald-700 underline" onClick={() => notify(b, "WHATSAPP")}>WhatsApp patient-ke</button>
                  <button className="text-xs text-blue-700 underline" onClick={() => notify(b, "SMS")}>SMS</button>
                </div>
              <div className="flex items-center justify-between">
                <div className="font-bold text-blue-700">{money(Number(b.total))}</div>
                {b.note && <div className="text-xs text-slate-500 truncate max-w-[60%]">Note: {b.note}</div>}
              </div>
              {b.cancelReason && <div className="text-xs text-rose-600">Karon: {b.cancelReason}</div>}
              {b.orderId && <div className="text-xs text-emerald-700">Order toiri hoyeche</div>}
              {open && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {b.status === "PENDING" && <button disabled={busy} className={ui.btn} onClick={() => act(b, "CONFIRM")}>Confirm</button>}
                  <Link href={"/diagnostic/reception?booking=" + b.id} className={ui.btn}>Order toiri</Link>
                  <button disabled={busy} className={ui.btnGhost} onClick={() => resched(b)}>Reschedule</button>
                  <button disabled={busy} className={ui.btnGhost} onClick={() => act(b, "NO_SHOW")}>No-show</button>
                  <button disabled={busy} className={ui.btnGhost} onClick={() => cancel(b)}>Cancel</button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
