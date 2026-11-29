"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

type BankCamp = {
  id: string; title: string; venue: string; district: string; startsAt: string; endsAt: string;
  capacity: number; status: string; booked: number; attended: number;
};
type Signup = { id: string; status: string; name: string; bloodGroup: string | null };

const fmt = (d: string) =>
  new Date(d).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka" });
const input = "w-full rounded-xl border border-gray-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-2.5 text-sm";

export default function BankCampsPage() {
  const [camps, setCamps] = useState<BankCamp[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ title: "", venue: "", upazila: "", startsAt: "", endsAt: "", capacity: "50", note: "" });
  const [openId, setOpenId] = useState<string | null>(null);
  const [signups, setSignups] = useState<Signup[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch("/api/blood-bank/camps", { cache: "no-store" });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { setErr(j.error || "Could not load camps"); setCamps([]); }
      else { setErr(""); setCamps(j.camps || []); }
    } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true); setNote("");
    try {
      const body = {
        ...form,
        capacity: Number(form.capacity),
        startsAt: form.startsAt ? new Date(form.startsAt).toISOString() : "",
        endsAt: form.endsAt ? new Date(form.endsAt).toISOString() : "",
      };
      const r = await fetch("/api/blood-bank/camps", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) setNote(j.error || "Could not create camp");
      else { setNote("Camp created and now visible to donors."); setForm({ title: "", venue: "", upazila: "", startsAt: "", endsAt: "", capacity: "50", note: "" }); await load(); }
    } finally { setSaving(false); }
  }

  async function patch(id: string, action: "CANCEL" | "DONE") {
    if (action === "CANCEL" && !confirm("Cancel this camp? Booked donors will be notified.")) return;
    const r = await fetch(`/api/blood-bank/camps/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action }) });
    const j = await r.json().catch(() => ({}));
    setNote(r.ok ? (action === "CANCEL" ? `Camp cancelled. ${j.notified ?? 0} donor(s) notified.` : "Camp marked done.") : j.error || "Failed");
    await load();
  }

  async function toggle(id: string) {
    if (openId === id) { setOpenId(null); return; }
    setOpenId(id); setSignups([]);
    const r = await fetch(`/api/blood-bank/camps/${id}/signups`, { cache: "no-store" });
    const j = await r.json().catch(() => ({}));
    setSignups(j.signups || []);
  }

  async function mark(campId: string, signupId: string) {
    const r = await fetch(`/api/blood-bank/camps/${campId}/attend`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ signupId }) });
    const j = await r.json().catch(() => ({}));
    setNote(r.ok ? (j.donorNote || "Attendance saved and donor record updated.") : j.error || "Failed");
    await toggle(campId); await toggle(campId); await load();
  }

  const set = (k: string) => (e: any) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <main className="max-w-3xl mx-auto px-4 py-6 space-y-5">
      <Link href="/blood-bank/dashboard" className="inline-flex items-center gap-1.5 text-sm font-semibold text-red-600">
        <ArrowLeft className="w-4 h-4" /> Dashboard
      </Link>
      <h1 className="text-2xl font-extrabold">Donation Camps</h1>
      {err && <div className="rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2">{err}</div>}
      {note && <div className="rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm px-3 py-2">{note}</div>}

      <form onSubmit={create} className="rounded-2xl border border-gray-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 space-y-3">
        <h2 className="font-bold">Create a camp</h2>
        <input className={input} placeholder="Title" value={form.title} onChange={set("title")} required />
        <input className={input} placeholder="Venue / address" value={form.venue} onChange={set("venue")} required />
        <input className={input} placeholder="Upazila (optional)" value={form.upazila} onChange={set("upazila")} />
        <div className="grid grid-cols-2 gap-2">
          <label className="text-xs text-gray-500">Starts<input type="datetime-local" className={input} value={form.startsAt} onChange={set("startsAt")} required /></label>
          <label className="text-xs text-gray-500">Ends<input type="datetime-local" className={input} value={form.endsAt} onChange={set("endsAt")} required /></label>
        </div>
        <label className="text-xs text-gray-500 block">Capacity (donors)<input type="number" min={1} max={1000} className={input} value={form.capacity} onChange={set("capacity")} /></label>
        <textarea className={input} rows={2} placeholder="Note for donors (optional)" value={form.note} onChange={set("note")} />
        <button disabled={saving} className="w-full rounded-xl bg-red-600 text-white py-2.5 text-sm font-bold disabled:opacity-50">{saving ? "Saving…" : "Publish camp"}</button>
        <p className="text-xs text-gray-500">The camp is listed in your bank&apos;s district. Max 10 upcoming camps, up to 12 hours each.</p>
      </form>

      {loading ? <p className="text-sm text-gray-500">Loading…</p> : camps.length === 0 ? (
        <p className="text-sm text-gray-500">No camps yet.</p>
      ) : (
        <div className="space-y-3">
          {camps.map((c) => {
            const started = new Date(c.startsAt) <= new Date();
            return (
              <div key={c.id} className="rounded-2xl border border-gray-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-bold">{c.title}</p>
                    <p className="text-xs text-gray-500">{fmt(c.startsAt)} · {c.venue}</p>
                  </div>
                  <span className="text-xs font-bold px-2 py-1 rounded-full bg-gray-100 text-gray-700">{c.status}</span>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-300">Booked {c.booked} · Attended {c.attended} · Capacity {c.capacity}</p>
                <div className="flex flex-wrap gap-2">
                  <button onClick={() => toggle(c.id)} className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-bold">{openId === c.id ? "Hide donors" : "Donors / attendance"}</button>
                  {c.status === "OPEN" && started && <button onClick={() => patch(c.id, "DONE")} className="rounded-lg bg-green-600 text-white px-3 py-1.5 text-xs font-bold">Mark done</button>}
                  {c.status === "OPEN" && <button onClick={() => patch(c.id, "CANCEL")} className="rounded-lg border border-red-200 text-red-600 px-3 py-1.5 text-xs font-bold">Cancel camp</button>}
                </div>
                {openId === c.id && (
                  <div className="border-t border-gray-100 dark:border-neutral-800 pt-2 space-y-1.5">
                    {signups.length === 0 && <p className="text-xs text-gray-500">No donors booked yet.</p>}
                    {signups.map((s) => (
                      <div key={s.id} className="flex items-center justify-between text-sm">
                        <span>{s.name} <span className="text-xs text-gray-500">{s.bloodGroup ?? ""}</span></span>
                        {s.status === "ATTENDED" ? <span className="text-xs font-bold text-green-700">✓ Attended</span>
                          : started && c.status !== "CANCELLED" ? <button onClick={() => mark(c.id, s.id)} className="rounded-lg bg-red-600 text-white px-2.5 py-1 text-xs font-bold">Mark attended</button>
                          : <span className="text-xs text-gray-400">Booked</span>}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}
