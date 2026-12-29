"use client";

import { doctorLabel } from "@/lib/diagnostic/doctor-label";
import { useEffect, useRef, useState } from "react";
import { Search, X, Stethoscope, Plus } from "lucide-react";

type Ref = { id: string; name: string; type?: string; phone?: string | null; degree?: string | null; specialty?: string | null; designation?: string | null };
type Cand = { id: string; name: string; degree: string; specialty: string; license: string; designation?: string | null; district?: string | null; chamber?: string | null };

export default function ReferrerPicker({
  value, onChange, type = "DOCTOR", placeholder = "Search doctor by name...",
}: {
  value: string;
  onChange: (id: string, r: Ref | null) => void;
  type?: string;
  placeholder?: string;
}) {
  const [sel, setSel] = useState<Ref | null>(null);
  const [q, setQ] = useState("");
  const [list, setList] = useState<Ref[]>([]);
  const [cands, setCands] = useState<Cand[]>([]);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [hi, setHi] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const seq = useRef(0);

  useEffect(() => {
    if (!value) { setSel(null); return; }
    if (sel && sel.id === value) return;
    fetch(`/api/diagnostic/referrers?id=${encodeURIComponent(value)}`, { credentials: "include" })
      .then((r) => r.json()).then((d) => { if (d.success && d.referrers?.[0]) setSel(d.referrers[0]); });
  }, [value]);

  useEffect(() => {
    if (!open) return;
    const my = ++seq.current;
    setBusy(true);
    const t = setTimeout(() => {
      const term = q.trim();
      const u = `/api/diagnostic/referrers?type=${type}&limit=15&q=${encodeURIComponent(term)}${type === "DOCTOR" && term.length >= 2 ? "&platform=1" : ""}`;
      fetch(u, { credentials: "include" }).then((r) => r.json()).then((d) => {
        if (my !== seq.current) return;
        let rows: Ref[] = d.success ? d.referrers : [];
        const ql = term.toLowerCase();
        if (ql) rows = [...rows].sort((a, b) => Number(b.name.toLowerCase().startsWith(ql)) - Number(a.name.toLowerCase().startsWith(ql)));
        const have = new Set(rows.map((r) => r.name.trim().toLowerCase()));
        setList(rows);
        setCands((d.candidates || []).filter((c: Cand) => !have.has(c.name.trim().toLowerCase())));
        setHi(0); setBusy(false);
      }).catch(() => setBusy(false));
    }, q ? 120 : 0);
    return () => clearTimeout(t);
  }, [q, open, type]);

  useEffect(() => {
    const h = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const pick = (r: Ref) => { setSel(r); onChange(r.id, r); setOpen(false); setQ(""); setErr(""); };
  const clear = () => { setSel(null); onChange("", null); setQ(""); };

  const pickCand = async (c: Cand) => {
    setBusy(true); setErr("");
    try {
      const r = await fetch("/api/diagnostic/referrers", {
        method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include",
        body: JSON.stringify({ name: c.name, type, degree: c.degree || undefined, specialty: c.specialty || undefined, designation: c.designation || undefined, platformDoctorId: c.id, licenseNumber: c.license || undefined, district: c.district || undefined, chamber: c.chamber || undefined }),
      });
      const d = await r.json();
      if (r.ok && d.referrer) pick(d.referrer); else setErr(d.message || "Could not add this doctor");
    } catch { setErr("Could not add this doctor"); }
    setBusy(false);
  };

  const label = (r: { name: string; degree?: string | null; designation?: string | null; type?: string | null }) => doctorLabel({ ...r, type: r.type || type });

  if (sel && value) {
    return (
      <div className="flex items-center justify-between gap-2 rounded-xl border border-teal-200 bg-teal-50 px-3 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <Stethoscope size={16} className="shrink-0 text-teal-600" />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-800">{label(sel)}</p>
            <p className="truncate text-xs text-slate-500">{[sel.specialty, sel.phone].filter(Boolean).join(" · ")}</p>
          </div>
        </div>
        <button type="button" onClick={clear} className="rounded-lg p-1 text-slate-500 hover:bg-white" aria-label="Clear"><X size={16} /></button>
      </div>
    );
  }

  const total = list.length + cands.length;
  return (
    <div ref={box} className="relative">
      <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 focus-within:border-teal-500">
        <Search size={16} className="text-slate-400" />
        <input
          value={q}
          onChange={(e) => { setQ(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") { e.preventDefault(); setHi((h) => Math.min(h + 1, total - 1)); }
            else if (e.key === "ArrowUp") { e.preventDefault(); setHi((h) => Math.max(h - 1, 0)); }
            else if (e.key === "Enter" && open && total) {
              e.preventDefault();
              if (hi < list.length) pick(list[hi]); else pickCand(cands[hi - list.length]);
            }
            else if (e.key === "Escape") setOpen(false);
          }}
          placeholder={placeholder}
          className="w-full bg-transparent text-sm font-medium text-slate-900 outline-none placeholder:text-slate-500"
        />
        {busy && <span className="text-xs text-slate-400">...</span>}
      </div>
      {err && <p className="mt-1 text-xs text-red-600">{err}</p>}
      {open && (
        <div className="absolute z-30 mt-1 max-h-80 w-full overflow-auto rounded-xl border border-slate-200 bg-white shadow-lg">
          {total === 0 && !busy && <p className="p-3 text-sm text-slate-500">{q.trim() ? (type === "DOCTOR" ? "No doctor found. You can add a new one below." : "No agent found. You can add a new one below.") : (type === "DOCTOR" ? "Type a doctor's name" : "Type an agent's name")}</p>}
          {list.length > 0 && <p className="px-3 pt-2 text-[10px] font-bold uppercase tracking-wide text-slate-400">{type === "DOCTOR" ? "Your referrers" : "Your agents"}</p>}
          {list.map((r, i) => (
            <button type="button" key={r.id} onMouseEnter={() => setHi(i)} onClick={() => pick(r)}
              className={`block w-full px-3 py-2 text-left ${i === hi ? "bg-teal-50" : ""}`}>
              <p className="text-sm font-semibold text-slate-800">{label(r)}</p>
              <p className="text-xs text-slate-500">{[r.specialty, r.phone].filter(Boolean).join(" · ")}</p>
            </button>
          ))}
          {cands.length > 0 && <p className="px-3 pt-2 text-[10px] font-bold uppercase tracking-wide text-slate-400">Tshastho doctor directory</p>}
          {cands.map((c, j) => {
            const i = list.length + j;
            return (
              <button type="button" key={c.id} onMouseEnter={() => setHi(i)} onClick={() => pickCand(c)}
                className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left ${i === hi ? "bg-teal-50" : ""}`}>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-slate-800">{label(c)}</span>
                  <span className="block truncate text-xs text-slate-500">{[c.specialty, c.license].filter(Boolean).join(" · ")}</span>
                </span>
                <Plus size={14} className="shrink-0 text-teal-600" />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
