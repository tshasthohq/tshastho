"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import HistoryPanel from "@/components/diagnostic/HistoryPanel";
import { Upload, Trash2, Building2, ScrollText } from "lucide-react";
import { CARD, PageHead } from "@/components/diagnostic/dashboard/PageKit";

export default function Branding() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER", "SUPER_ADMIN"]);
  const [c, setC] = useState<any>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [hk, setHk] = useState(0);
  const [pol, setPol] = useState("");
  const [cname, setCname] = useState("");
  const [ctag, setCtag] = useState("");
  useEffect(() => { if (c) { setCname(c.name || ""); setCtag(c.tagline || ""); } }, [c]);
  useEffect(() => { if (c) setPol(c.memoPolicy || ""); }, [c]);
  const [roomTxt, setRoomTxt] = useState("");
  useEffect(() => {
    if (c) setRoomTxt(Object.entries(c.memoPrefs?.rooms || {}).map(([k, v]) => k + "=" + v).join("\n"));
  }, [c]);

  const load = useCallback(async () => {
    const r = await fetch("/api/diagnostic/branding", { credentials: "include" });
    const d = await r.json();
    if (d.success) setC(d.center);
  }, []);
  useEffect(() => { if (user) load(); }, [user, load]);

  const saveLogo = async (logo: string | null) => {
    const r = await fetch("/api/diagnostic/branding", {
      method: "PATCH", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify({ logo }),
    });
    const d = await r.json();
    if (r.ok) { setMsg(logo ? "Logo saved" : "Logo removed"); load(); setHk((k) => k + 1); } else setMsg(d.message || "Failed");
  };

  const upload = async (file: File) => {
    setBusy(true); setMsg("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const r = await fetch("/api/upload", { method: "POST", body: fd });
      const d = await r.json();
      if (r.ok && d.url) await saveLogo(d.url); else setMsg(d.error || "Upload failed");
    } catch { setMsg("Upload failed"); }
    setBusy(false);
  };


  const saveName = async () => {
    if (cname.trim().length < 2) { setMsg("Centre naam likhun"); return; }
    setBusy(true);
    const r = await fetch("/api/diagnostic/branding", { method: "PATCH", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify({ centerName: cname.trim(), tagline: ctag.trim() }) });
    const d = await r.json().catch(() => ({}));
    setMsg(r.ok ? "Centre naam + tagline saved ✓ — memo/report/public page-e ekhon theke ei naam" : (d.message || "Failed"));
    if (r.ok) { load(); setHk((k) => k + 1); }
    setBusy(false);
  };
  const saveRooms = async () => {
    setBusy(true); setMsg("");
    try {
      const rooms: Record<string, string> = {};
      roomTxt.split("\n").forEach((l) => {
        const [k, ...v] = l.split("=");
        const key = k.trim(); const val = v.join("=").trim();
        if (key && val) rooms[key] = val;
      });
      const r = await fetch("/api/diagnostic/branding", { method: "PATCH", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify({ memoRooms: rooms }) });
      const d = await r.json();
      setMsg(r.ok ? "Room numbers saved" : (d.message || "Failed"));
      if (r.ok) { load(); }
    } catch { setMsg("Failed"); }
    setBusy(false);
  };

  const savePolicy = async (val: string) => {
    setBusy(true); setMsg("");
    try {
      const r = await fetch("/api/diagnostic/branding", {
        method: "PATCH", headers: { "Content-Type": "application/json" }, credentials: "include",
        body: JSON.stringify({ memoPolicy: val.trim() ? val : null }),
      });
      const d = await r.json();
      if (r.ok) { setMsg(val.trim() ? "Memo policy saved" : "Reverted to default policy"); load(); setHk((k) => k + 1); }
      else setMsg(d.message || "Failed");
    } catch { setMsg("Failed"); }
    setBusy(false);
  };

  if (loading || !user || !c) return <div className="flex items-center gap-2 p-6 font-bold text-slate-700" role="status"><span className="h-5 w-5 animate-spin rounded-full border-[3px] border-teal-600 border-t-transparent" />Load hocche — ektu opekkha korun…</div>;

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <PageHead title="Center" icon={Building2} sub="Your center logo is printed at the top of reports and letterheads." />

      {msg && <p className="rounded-2xl bg-slate-900 p-3 text-center text-xs font-bold text-white">{msg}</p>}

      <div className={CARD + " space-y-3"}>
        <h2 className="text-base font-black text-slate-800">Centre naam + tagline</h2>
        <p className="text-xs text-slate-500">Naam bodlale memo, report ar public page-e ek-i naam dekhabe. Banan thik kore likhun — jemon: Haij Diagnostic</p>
        <div><label className={ui.label}>Centre naam</label>
          <input className={ui.field} value={cname} maxLength={80} placeholder="Jemon: Haij Diagnostic" onChange={(e) => setCname(e.target.value)} /></div>
        <div><label className={ui.label}>Tagline</label>
          <input className={ui.field} value={ctag} maxLength={80} placeholder="Jemon: Accurate • Reliable • Timely" onChange={(e) => setCtag(e.target.value)} /></div>
        <button onClick={saveName} disabled={busy || cname.trim().length < 2} className={ui.btn}>{busy ? "Save hocche…" : "Centre naam Save korun"}</button>
      </div>

      <div className={CARD}>
        <p className="mb-3 text-[11px] font-black uppercase tracking-[.15em] text-slate-400">Letterhead preview</p>
        <div className="flex items-center justify-center gap-4 rounded-2xl border border-slate-100 bg-white p-5">
          {c.logo ? (
            <img src={c.logo} alt="logo" className="h-20 w-20 object-contain" />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-700 to-teal-500 text-2xl font-black text-white">
              {(c.name || "D").charAt(0).toUpperCase()}
            </div>
          )}
          <div className="min-w-0 text-center">
            <p className="text-xl font-black text-blue-900">{c.name}</p>
            <p className="text-xs text-slate-600">{[c.address, c.city].filter(Boolean).join(", ")}</p>
            {c.phone && <p className="text-xs text-slate-600">Phone: {c.phone}</p>}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <label className={ui.btn + " flex cursor-pointer items-center gap-1.5"}>
            <Upload size={15} /> {busy ? "Uploading..." : c.logo ? "Logo bodlan" : "Logo upload"}
            <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
          </label>
          {c.logo && (
            <button onClick={() => saveLogo(null)} className={ui.btnGhost + " flex items-center gap-1.5 !text-red-600"}><Trash2 size={15} /> Remove</button>
          )}
        </div>
        <p className="mt-2 text-[11px] text-slate-500">Square logo (512×512 px) PNG, shada ba transparent background. Poster/signboard-er lomba chhobi dile memo/report/public page-e choto o jhapsha dekhabe. Max 5MB.</p>
      </div>

      <div className={CARD + " space-y-2"}>
        <h2 className="text-base font-black text-slate-800">Cover chhobi (public page banner)</h2>
        <p className="text-xs text-slate-500">Cover upload-er jayga holo Diagnostic → Public Page. Okhane logo + cover upload kore Save chaplei public list + centre page-e dekhabe.</p>
        <Link href="/diagnostic/public-page" className={ui.btn + " inline-flex items-center gap-1.5"}>Public Page-e cover upload korun</Link>
      </div>

      <div className={CARD + " space-y-3"}>
        <h2 className="text-base font-black text-slate-800">Memo room numbers</h2>
        <p className="text-xs text-slate-500">Each line: TESTCODE=Room, e.g. CBC=201. Memo te test-er pashe [Rm 201] print hobe.</p>
        <textarea value={roomTxt} onChange={(e) => setRoomTxt(e.target.value)} rows={5} placeholder={"CBC=201\nUSG-WA=Room 3"} className="w-full rounded-xl border border-slate-200 p-3 font-mono text-sm" />
        <button onClick={saveRooms} disabled={busy} className={ui.btn}>Save room numbers</button>
      </div>

      <div className={CARD + " space-y-3"}>        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-500 text-white shadow-lg"><ScrollText size={18} /></span>
          <div>
            <h2 className="text-base font-black text-slate-800">Memo policy / terms</h2>
            <p className="text-xs text-slate-500">Each line is printed as one point in the memo&apos;s Terms box. Leave empty to use the default policy (hard copy within 7 days; no liability for delays due to accidents or power outages).</p>
          </div>
        </div>
        <textarea
          value={pol}
          onChange={(e) => setPol(e.target.value)}
          rows={6}
          maxLength={1200}
          placeholder={"Collect the hard copy of the report within 7 days.\nThe center is not liable for report delays caused by accidents or power outages."}
          className="w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-teal-500"
        />
        <div className="flex flex-wrap items-center gap-2">
          <button disabled={busy} onClick={() => savePolicy(pol)} className="rounded-full bg-gradient-to-r from-[#0d3fa8] to-[#1383c9] px-5 py-2 text-sm font-bold text-white shadow disabled:opacity-60">Save policy</button>
          <button disabled={busy} onClick={() => { setPol(""); savePolicy(""); }} className="rounded-full border border-slate-200 px-5 py-2 text-sm font-semibold text-slate-600 disabled:opacity-60">Reset to default</button>
          <span className="text-xs text-slate-400">{pol.length}/1200</span>
        </div>
      </div>

      <div className={CARD}>
        <p className="mb-4 text-[11px] font-black uppercase tracking-[.15em] text-slate-400">Change History</p>
        <HistoryPanel entity="CENTER" entityId={c.id} refreshKey={hk} />
      </div>
    </div>
  );
}
