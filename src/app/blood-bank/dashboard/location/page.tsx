"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, MapPin } from "lucide-react";

export default function BankLocationPage() {
  const [saved, setSaved] = useState<{ lat: number; lng: number } | null>(null);
  const [pos, setPos] = useState<{ lat: number; lng: number } | null>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/blood-bank/location", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => { if (j.lat != null && j.lng != null) setSaved({ lat: j.lat, lng: j.lng }); else if (j.error) setMsg(j.error); })
      .catch(() => {});
  }, []);

  function locate() {
    setMsg("");
    if (!navigator.geolocation) { setMsg("Your browser cannot share location."); return; }
    navigator.geolocation.getCurrentPosition(
      (p) => setPos({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => setMsg("Could not get your location. Please allow location access and try again."),
      { enableHighAccuracy: true, timeout: 15000 }
    );
  }

  async function save(body: any) {
    setBusy(true); setMsg("");
    try {
      const r = await fetch("/api/blood-bank/location", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) setMsg(j.error || "Failed");
      else { setSaved(j.lat != null ? { lat: j.lat, lng: j.lng } : null); setPos(null); setMsg(j.lat != null ? "Location saved." : "Location removed."); }
    } finally { setBusy(false); }
  }

  return (
    <main className="max-w-md mx-auto px-4 py-6 space-y-4">
      <Link href="/blood-bank/dashboard" className="inline-flex items-center gap-1.5 text-sm font-semibold text-red-600">
        <ArrowLeft className="w-4 h-4" /> Dashboard
      </Link>
      <h1 className="text-2xl font-extrabold">Bank location</h1>
      <p className="text-sm text-gray-500">Stand inside your blood bank and tap the button. Donors and patients will see how far you are from them.</p>
      {msg && <div className="rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm px-3 py-2">{msg}</div>}
      <div className="rounded-2xl border border-gray-200 bg-white p-4 space-y-3">
        <p className="text-sm">
          Saved location:{" "}
          <b>{saved ? `${saved.lat.toFixed(5)}, ${saved.lng.toFixed(5)}` : "not set"}</b>
        </p>
        <button onClick={locate} className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 text-red-600 py-2.5 text-sm font-bold">
          <MapPin className="w-4 h-4" /> Use my current location
        </button>
        {pos && (
          <div className="space-y-2">
            <p className="text-xs text-gray-600">Found: {pos.lat.toFixed(5)}, {pos.lng.toFixed(5)}</p>
            <a href={`https://www.google.com/maps?q=${pos.lat},${pos.lng}`} target="_blank" rel="noopener noreferrer" className="text-xs font-bold text-red-600">Check on map →</a>
            <button disabled={busy} onClick={() => save(pos)} className="w-full rounded-xl bg-red-600 text-white py-2.5 text-sm font-bold disabled:opacity-50">Save this location</button>
          </div>
        )}
        {saved && <button disabled={busy} onClick={() => save({ clear: true })} className="text-xs font-bold text-gray-500 underline">Remove saved location</button>}
      </div>
    </main>
  );
}
