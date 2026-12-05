"use client";
import { useEffect, useMemo, useState } from "react";

type Opt = { label: string; text: string };
type Sec = { key: string; title: string; normal: string; options: Opt[]; sex?: "M" | "F" };
type Tpl = { id: string; modality: string; name: string; testIds: string[]; sections: Sec[] };
let CACHE: Tpl[] | null = null;

export default function TemplatePanel({ testId, sex, onInsert }: { testId?: string | null; sex?: string | null; onInsert: (t: string) => void }) {
  const [tpls, setTpls] = useState<Tpl[]>(CACHE || []);
  const [id, setId] = useState("");
  const [pick, setPick] = useState<Record<string, string>>({});
  const [custom, setCustom] = useState<Record<string, string>>({});

  useEffect(() => {
    if (CACHE) return;
    fetch("/api/diagnostic/report-templates").then((r) => r.json()).then((j) => { CACHE = j.rows || []; setTpls(CACHE as Tpl[]); }).catch(() => {});
  }, []);
  const sorted = useMemo(
    () => [...tpls].sort((a, b) => Number(!!testId && b.testIds.includes(testId)) - Number(!!testId && a.testIds.includes(testId))),
    [tpls, testId],
  );
  useEffect(() => {
    if (!id && testId) { const m = sorted.find((t) => t.testIds.includes(testId)); if (m) setId(m.id); }
  }, [sorted, testId, id]);

  const t = sorted.find((x) => x.id === id) || null;
  const sx = String(sex || "").toUpperCase();
  const male = sx.startsWith("M"), female = sx.startsWith("F");
  const secs = (t?.sections || []).filter((s) => !(s.sex === "M" && female) && !(s.sex === "F" && male));
  const val = (s: Sec) => pick[s.key] ?? "n";
  const text = (s: Sec) => {
    const v = val(s);
    if (v === "s") return "";
    if (v === "n") return s.normal;
    if (v === "c") return custom[s.key] || "";
    return s.options[+v]?.text || "";
  };
  const chip = (on: boolean) => "rounded-full px-2.5 py-0.5 text-[11px] " + (on ? "bg-teal-600 text-white" : "bg-slate-100");

  return (
    <div className="mt-1 space-y-2 rounded-2xl border border-teal-200 bg-teal-50/40 p-2">
      <select value={id} onChange={(e) => { setId(e.target.value); setPick({}); setCustom({}); }} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm">
        <option value="">— Template bachai koro —</option>
        {sorted.map((x) => <option key={x.id} value={x.id}>{x.name} ({x.modality}){testId && x.testIds.includes(testId) ? " ★" : ""}</option>)}
      </select>
      {tpls.length === 0 && <div className="text-xs text-slate-500">Kono template nai. Owner: Report Templates page theke Starter load koro.</div>}
      {t && (
        <>
          <div className="max-h-72 space-y-2 overflow-auto">
            {secs.map((s) => (
              <div key={s.key} className="rounded-xl bg-white p-2">
                <div className="mb-1 text-xs font-semibold text-slate-700">{s.title}</div>
                <div className="flex flex-wrap gap-1">
                  <button type="button" className={chip(val(s) === "n")} onClick={() => setPick({ ...pick, [s.key]: "n" })}>✓ Normal</button>
                  {s.options.map((o, i) => <button type="button" key={i} className={chip(val(s) === String(i))} onClick={() => setPick({ ...pick, [s.key]: String(i) })}>{o.label}</button>)}
                  <button type="button" className={chip(val(s) === "c")} onClick={() => setPick({ ...pick, [s.key]: "c" })}>✎ Custom</button>
                  <button type="button" className={chip(val(s) === "s")} onClick={() => setPick({ ...pick, [s.key]: "s" })}>Skip</button>
                </div>
                {val(s) === "c" && <textarea rows={2} value={custom[s.key] || ""} onChange={(e) => setCustom({ ...custom, [s.key]: e.target.value })} className="mt-1 w-full rounded-lg border px-2 py-1 text-xs" />}
                {val(s) !== "s" && val(s) !== "c" && <div className="mt-1 text-[11px] text-slate-500">{text(s)}</div>}
              </div>
            ))}
          </div>
          <button type="button" onClick={() => onInsert(secs.map(text).filter((x) => x.trim()).join("\n"))} className="rounded-full bg-gradient-to-r from-blue-600 to-teal-500 px-4 py-1.5 text-xs font-semibold text-white">Apply to report</button>
        </>
      )}
    </div>
  );
}
