"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CalendarDays, MapPin, Phone, Users } from "lucide-react";

type Camp = {
  id: string; title: string; venue: string; district: string; upazila: string | null;
  startsAt: string; endsAt: string; note: string | null; capacity: number; spotsLeft: number;
  bank: { name: string; phone: string | null } | null; mine: string | null;
};

const fmt = (d: string) =>
  new Date(d).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka" });

export default function BloodCampsPage() {
  const [camps, setCamps] = useState<Camp[]>([]);
  const [loading, setLoading] = useState(true);
  const [district, setDistrict] = useState("");
  const [msg, setMsg] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [needLogin, setNeedLogin] = useState(false);

  const load = useCallback(async (d: string) => {
    setLoading(true);
    try {
      const r = await fetch(`/api/blood/camps${d.trim() ? `?district=${encodeURIComponent(d.trim())}` : ""}`, { cache: "no-store" });
      const j = await r.json();
      setCamps(j.camps || []);
    } catch {
      setCamps([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(""); }, [load]);

  async function act(id: string, join: boolean) {
    setBusy(id);
    setMsg((m) => ({ ...m, [id]: "" }));
    try {
      const r = await fetch(`/api/blood/camps/${id}/signup`, { method: join ? "POST" : "DELETE" });
      const j = await r.json().catch(() => ({}));
      if (r.status === 401) { setNeedLogin(true); setMsg((m) => ({ ...m, [id]: "Please log in to join a camp." })); }
      else if (!r.ok) setMsg((m) => ({ ...m, [id]: j.error || "Something went wrong" }));
      else { setMsg((m) => ({ ...m, [id]: join ? "You are booked. See you there!" : "Booking cancelled." })); await load(district); }
    } finally {
      setBusy(null);
    }
  }

  return (
    <main className="max-w-3xl mx-auto px-4 py-6 space-y-5">
      <Link href="/blood-bank" className="inline-flex items-center gap-1.5 text-sm font-semibold text-red-600">
        <ArrowLeft className="w-4 h-4" /> Blood Bank
      </Link>
      <div>
        <h1 className="text-2xl font-extrabold">Blood Donation Camps</h1>
        <p className="text-sm text-gray-500 mt-1">Book a spot at an upcoming camp near you. Only eligible donors can join.</p>
      </div>

      <form
        onSubmit={(e) => { e.preventDefault(); load(district); }}
        className="flex gap-2"
      >
        <input
          value={district}
          onChange={(e) => setDistrict(e.target.value)}
          placeholder="Filter by district (e.g. Dhaka)"
          className="flex-1 rounded-xl border border-gray-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-2.5 text-sm"
        />
        <button type="submit" className="rounded-xl bg-red-600 text-white px-4 text-sm font-bold">Search</button>
      </form>

      {needLogin && (
        <div className="rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm px-3 py-2">
          You need to <Link href="/login" className="font-bold underline">log in</Link> as a registered donor to join.
        </div>
      )}

      {loading ? (
        <p className="text-sm text-gray-500">Loading camps…</p>
      ) : camps.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 dark:border-neutral-700 p-8 text-center text-sm text-gray-500">
          No upcoming camps right now. Please check back soon.
        </div>
      ) : (
        <div className="space-y-3">
          {camps.map((c) => {
            const booked = c.mine === "BOOKED" || c.mine === "ATTENDED";
            return (
              <div key={c.id} className="rounded-2xl border border-gray-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="font-bold text-base leading-snug">{c.title}</h2>
                  <span className={`shrink-0 text-xs font-bold px-2 py-1 rounded-full ${c.spotsLeft > 0 ? "bg-green-100 text-green-700" : "bg-gray-200 text-gray-600"}`}>
                    {c.spotsLeft > 0 ? `${c.spotsLeft} spots left` : "Full"}
                  </span>
                </div>
                <div className="text-sm text-gray-600 dark:text-gray-300 space-y-1">
                  <p className="flex items-center gap-2"><CalendarDays className="w-4 h-4 text-red-500" /> {fmt(c.startsAt)} – {new Date(c.endsAt).toLocaleTimeString("en-GB", { timeStyle: "short", timeZone: "Asia/Dhaka" })}</p>
                  <p className="flex items-center gap-2"><MapPin className="w-4 h-4 text-red-500" /> {c.venue}, {c.upazila ? `${c.upazila}, ` : ""}{c.district}</p>
                  {c.bank && (
                    <p className="flex items-center gap-2"><Users className="w-4 h-4 text-red-500" /> {c.bank.name}
                      {c.bank.phone && <a href={`tel:${c.bank.phone}`} className="inline-flex items-center gap-1 text-red-600 font-semibold ml-1"><Phone className="w-3.5 h-3.5" />{c.bank.phone}</a>}
                    </p>
                  )}
                </div>
                {c.note && <p className="text-sm text-gray-500">{c.note}</p>}
                <div className="flex items-center gap-3 pt-1">
                  {c.mine === "ATTENDED" ? (
                    <span className="text-sm font-bold text-green-700">✓ You attended</span>
                  ) : booked ? (
                    <button disabled={busy === c.id} onClick={() => act(c.id, false)} className="rounded-xl border border-red-200 text-red-600 px-4 py-2 text-sm font-bold disabled:opacity-50">
                      Cancel my booking
                    </button>
                  ) : (
                    <button disabled={busy === c.id || c.spotsLeft === 0} onClick={() => act(c.id, true)} className="rounded-xl bg-red-600 text-white px-4 py-2 text-sm font-bold disabled:opacity-50">
                      {busy === c.id ? "Please wait…" : "Join this camp"}
                    </button>
                  )}
                  {msg[c.id] && <span className="text-xs text-gray-600 dark:text-gray-300">{msg[c.id]}</span>}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}
