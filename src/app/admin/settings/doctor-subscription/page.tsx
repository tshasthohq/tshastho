"use client";
import { useEffect, useState } from "react";
import { useRequireAuth } from "@/hooks/useRequireAuth";

export default function DoctorSubscriptionSwitchPage() {
  const { user, loading } = useRequireAuth(["SUPER_ADMIN"]);
  const [on, setOn] = useState<boolean | null>(null);
  const [msg, setMsg] = useState("");
  useEffect(() => {
    if (!user) return;
    fetch("/api/admin/settings/doctor-subscription").then((r) => r.json()).then((j) => j.success && setOn(j.enforced)).catch(() => {});
  }, [user]);
  if (loading || !user) return null;
  const toggle = async () => {
    const next = !on;
    if (next && !confirm("ON korle subscription na thaka doctor-ra prescription likhte parbe na. Nishchit?")) return;
    const r = await fetch("/api/admin/settings/doctor-subscription", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ enforced: next }) });
    if (r.ok) { setOn(next); setMsg(next ? "Subscription ON" : "Subscription OFF (sobai free)"); } else setMsg("Save hoyni");
  };
  return (
    <div className="mx-auto max-w-xl space-y-4 p-4">
      <div className="rounded-2xl bg-gradient-to-r from-blue-600 to-teal-500 p-5 text-white shadow">
        <h1 className="text-xl font-bold">Doctor Subscription</h1>
        <p className="text-sm opacity-90">OFF = sob doctor free · ON = subscription lagbe</p>
      </div>
      <div className="flex items-center justify-between rounded-2xl border bg-white p-5">
        <div>
          <div className="font-semibold">Subscription enforce</div>
          <div className="text-sm text-slate-500">{on === null ? "Loading..." : on ? "ON: prescription subscription-er moddhe" : "OFF: sobai free"}</div>
        </div>
        <button onClick={toggle} disabled={on === null} className={`h-8 w-14 rounded-full p-1 transition ${on ? "bg-teal-500" : "bg-slate-300"}`}>
          <span className={`block h-6 w-6 rounded-full bg-white transition ${on ? "translate-x-6" : ""}`} />
        </button>
      </div>
      {msg && <div className="rounded-xl bg-teal-50 p-3 text-sm text-teal-800">{msg}</div>}
    </div>
  );
}
