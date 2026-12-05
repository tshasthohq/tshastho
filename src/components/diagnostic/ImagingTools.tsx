"use client";
import { useMemo, useState } from "react";

const num = (s: string) => { const x = parseFloat(s); return Number.isFinite(x) ? x : NaN; };
const ok = (x: number) => Number.isFinite(x);
const r1 = (x: number) => Math.round(x * 10) / 10;
const ga = (days: number) => `${Math.floor(days / 7)} weeks ${Math.round(days % 7)} days`;
const dmy = (d: Date) => d.toLocaleDateString("en-GB");
const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 86400000);
const inp = "w-full rounded-lg border border-slate-200 px-2 py-1 text-xs";

// Hadlock single-parameter GA (weeks), measurement in cm
const gaBPD = (c: number) => 9.54 + 1.482 * c + 0.1676 * c * c;
const gaHC = (c: number) => 8.96 + 0.54 * c + 0.0003 * Math.pow(c, 3);
const gaAC = (c: number) => 8.14 + 0.753 * c + 0.0036 * c * c;
const gaFL = (c: number) => 10.35 + 2.46 * c + 0.17 * c * c;

function Ob({ onInsert }: { onInsert: (t: string) => void }) {
  const today = new Date().toISOString().slice(0, 10);
  const [f, setF] = useState<Record<string, string>>({ scan: today });
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
  const out = useMemo(() => {
    const scan = new Date(f.scan || today);
    const L: string[] = [];
    let comp: number | null = null;
    if (f.lmp) {
      const lmp = new Date(f.lmp);
      const d = Math.round((+scan - +lmp) / 86400000);
      if (d > 0 && d < 330) L.push(`LMP ${dmy(lmp)}: gestational age ${ga(d)}; EDD by LMP ${dmy(addDays(lmp, 280))}.`);
    }
    const crl = num(f.crl);
    if (ok(crl)) { const d = 8.052 * Math.sqrt(crl) + 23.73; L.push(`CRL ${crl} mm: gestational age ${ga(d)}.`); comp = d; }
    const parts: string[] = [];
    const ws: number[] = [];
    const defs: [string, string, (c: number) => number][] = [["bpd", "BPD", gaBPD], ["hc", "HC", gaHC], ["ac", "AC", gaAC], ["fl", "FL", gaFL]];
    for (const [k, lab, fn] of defs) {
      const v = num(f[k]);
      if (ok(v)) { const w = fn(v / 10); ws.push(w); parts.push(`${lab} ${v} mm (${ga(w * 7)})`); }
    }
    if (parts.length) L.push("Fetal biometry: " + parts.join(", ") + ".");
    if (ws.length) comp = (ws.reduce((a, b) => a + b, 0) / ws.length) * 7;
    if (comp != null) L.push(`Composite gestational age by USG: ${ga(comp)}. EDD by USG: ${dmy(addDays(scan, Math.round(280 - comp)))}.`);
    const bpd = num(f.bpd) / 10, hc = num(f.hc) / 10, ac = num(f.ac) / 10, fl = num(f.fl) / 10;
    if ([bpd, hc, ac, fl].every(ok)) {
      const lg = 1.3596 - 0.00386 * ac * fl + 0.0064 * hc + 0.00061 * bpd * ac + 0.0424 * ac + 0.174 * fl;
      L.push(`Estimated fetal weight (Hadlock): ${Math.round(Math.pow(10, lg))} g.`);
    }
    const q = ["q1", "q2", "q3", "q4"].map((k) => num(f[k]));
    if (q.every(ok)) L.push(`AFI: ${r1(q.reduce((a, b) => a + b, 0))} cm.`);
    return L;
  }, [f]); // eslint-disable-line
  const F = (k: string, label: string, type = "number") => (
    <label className="text-[10px] text-slate-500">{label}<input type={type} inputMode={type === "number" ? "decimal" : undefined} className={inp} value={f[k] || ""} onChange={set(k)} /></label>
  );
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-2">{F("lmp", "LMP", "date")}{F("scan", "Scan date", "date")}</div>
      <div className="grid grid-cols-3 gap-2">{F("crl", "CRL mm")}{F("bpd", "BPD mm")}{F("hc", "HC mm")}{F("ac", "AC mm")}{F("fl", "FL mm")}</div>
      <div className="grid grid-cols-4 gap-2">{F("q1", "AFI Q1 cm")}{F("q2", "Q2")}{F("q3", "Q3")}{F("q4", "Q4")}</div>
      <div className="rounded-xl bg-slate-50 p-2 text-xs text-slate-700">{out.length ? out.map((l, i) => <div key={i}>{l}</div>) : "Value dile hishab ashbe"}</div>
      <button type="button" disabled={!out.length} onClick={() => onInsert(out.join("\n"))} className="rounded-full bg-gradient-to-r from-blue-600 to-teal-500 px-4 py-1 text-xs text-white disabled:opacity-40">Report-e insert</button>
    </div>
  );
}

const TI: [string, [string, number][]][] = [
  ["Composition", [["Cystic/almost entirely cystic", 0], ["Spongiform", 0], ["Mixed cystic and solid", 1], ["Solid/almost entirely solid", 2]]],
  ["Echogenicity", [["Anechoic", 0], ["Hyper/isoechoic", 1], ["Hypoechoic", 2], ["Very hypoechoic", 3]]],
  ["Shape", [["Wider-than-tall", 0], ["Taller-than-wide", 3]]],
  ["Margin", [["Smooth", 0], ["Ill-defined", 0], ["Lobulated/irregular", 2], ["Extra-thyroidal extension", 3]]],
  ["Echogenic foci", [["None/large comet-tail", 0], ["Macrocalcifications", 1], ["Peripheral (rim) calcifications", 2], ["Punctate echogenic foci", 3]]],
];
const TH: Record<number, [number, number]> = { 3: [2.5, 1.5], 4: [1.5, 1.0], 5: [1.0, 0.5] };

function Ti({ onInsert }: { onInsert: (t: string) => void }) {
  const [sel, setSel] = useState<Record<number, number>>({});
  const [size, setSize] = useState("");
  const chosen = Object.keys(sel).map(Number);
  const pts = chosen.reduce((s, i) => s + TI[i][1][sel[i]][1], 0);
  const lvl = pts >= 7 ? 5 : pts >= 4 ? 4 : pts === 3 ? 3 : pts >= 1 ? 2 : 1;
  const mm = num(size);
  let rec = "No FNA required.";
  if (lvl >= 3) {
    const [fna, fu] = TH[lvl];
    if (!ok(mm)) rec = `FNA if ≥ ${fna} cm; follow-up if ≥ ${fu} cm.`;
    else if (mm / 10 >= fna) rec = "FNA is recommended.";
    else if (mm / 10 >= fu) rec = "Follow-up ultrasound is recommended.";
    else rec = "No FNA or follow-up required at this size.";
  }
  const feats = chosen.map((i) => TI[i][1][sel[i]][0].toLowerCase());
  const text = `Thyroid nodule${ok(mm) ? ` (${mm} mm)` : ""}: ${feats.join(", ")}. ACR TI-RADS: TR${lvl} (${pts} points). ${rec}`;
  return (
    <div className="space-y-2">
      {TI.map(([name, opts], i) => (
        <div key={name}>
          <div className="mb-0.5 text-[10px] font-semibold text-slate-500">{name}</div>
          <div className="flex flex-wrap gap-1">
            {opts.map(([lab, p], j) => (
              <button type="button" key={lab} onClick={() => setSel({ ...sel, [i]: j })} className={"rounded-full px-2 py-0.5 text-[11px] " + (sel[i] === j ? "bg-teal-600 text-white" : "bg-slate-100")}>{lab} ({p})</button>
            ))}
          </div>
        </div>
      ))}
      <input className={inp} placeholder="Nodule size (mm)" inputMode="decimal" value={size} onChange={(e) => setSize(e.target.value)} />
      <div className="rounded-xl bg-slate-50 p-2 text-xs">{chosen.length ? `TR${lvl} · ${pts} points · ${rec}` : "Feature select koro"}</div>
      <button type="button" disabled={!chosen.length} onClick={() => onInsert(text)} className="rounded-full bg-gradient-to-r from-blue-600 to-teal-500 px-4 py-1 text-xs text-white disabled:opacity-40">Report-e insert</button>
    </div>
  );
}

const SCALES: Record<string, [string, string, string][]> = {
  "BI-RADS": [
    ["0", "Incomplete - additional imaging evaluation needed", "Recall for additional imaging and/or comparison with prior studies."],
    ["1", "Negative", "Routine screening."],
    ["2", "Benign", "Routine screening."],
    ["3", "Probably benign (<2% malignancy)", "Short-interval (6-month) follow-up."],
    ["4A", "Suspicious - low suspicion (2-10%)", "Tissue diagnosis (biopsy) should be considered."],
    ["4B", "Suspicious - moderate suspicion (10-50%)", "Tissue diagnosis (biopsy) is recommended."],
    ["4C", "Suspicious - high suspicion (50-95%)", "Tissue diagnosis (biopsy) is recommended."],
    ["5", "Highly suggestive of malignancy (>=95%)", "Appropriate action (biopsy and surgical consultation) should be taken."],
    ["6", "Known biopsy-proven malignancy", "Appropriate clinical management."],
  ],
  "LI-RADS": [
    ["LR-NC", "Not categorizable", "Repeat or alternative imaging."],
    ["LR-1", "Definitely benign", "Return to routine surveillance."],
    ["LR-2", "Probably benign", "Return to routine surveillance."],
    ["LR-3", "Intermediate probability of malignancy", "Repeat or alternative imaging in 3-6 months."],
    ["LR-4", "Probably HCC", "Multidisciplinary discussion; consider biopsy or treatment."],
    ["LR-5", "Definitely HCC", "Multidisciplinary discussion."],
    ["LR-M", "Probably or definitely malignant, not HCC-specific", "Multidisciplinary discussion; consider biopsy."],
    ["LR-TIV", "Tumour in vein", "Multidisciplinary discussion."],
  ],
  "PI-RADS": [
    ["1", "Very low - clinically significant cancer highly unlikely", ""],
    ["2", "Low - clinically significant cancer unlikely", ""],
    ["3", "Intermediate - presence of clinically significant cancer is equivocal", ""],
    ["4", "High - clinically significant cancer is likely", "Biopsy should be considered."],
    ["5", "Very high - clinically significant cancer is highly likely", "Biopsy is recommended."],
  ],
  "Lung-RADS": [
    ["0", "Incomplete", "Additional lung cancer screening CT images and/or comparison to prior chest CT."],
    ["1", "Negative", "Continue annual screening with LDCT in 12 months."],
    ["2", "Benign appearance or behavior", "Continue annual screening with LDCT in 12 months."],
    ["3", "Probably benign", "Short-term follow-up LDCT in 6 months."],
    ["4A", "Suspicious", "LDCT in 3 months; PET/CT may be considered if solid nodule >=8 mm."],
    ["4B", "Very suspicious", "Chest CT with or without contrast, PET/CT and/or tissue sampling."],
    ["4X", "Category 3 or 4 with additional suspicious features", "Further evaluation as per clinical suspicion."],
  ],
};

export default function ImagingTools({ onInsert }: { onInsert: (t: string) => void }) {
  const [tab, setTab] = useState("OB");
  const tabs = ["OB", "TI-RADS", ...Object.keys(SCALES)];
  return (
    <div className="mt-1 space-y-2 rounded-2xl border border-violet-200 bg-violet-50/50 p-2">
      <div className="flex flex-wrap gap-1">
        {tabs.map((t) => (
          <button type="button" key={t} onClick={() => setTab(t)} className={"rounded-full px-3 py-0.5 text-xs " + (tab === t ? "bg-violet-600 text-white" : "bg-white")}>{t}</button>
        ))}
      </div>
      {tab === "OB" && <Ob onInsert={onInsert} />}
      {tab === "TI-RADS" && <Ti onInsert={onInsert} />}
      {SCALES[tab] && (
        <div className="space-y-1">
          {SCALES[tab].map(([code, desc, rec]) => (
            <button type="button" key={code} onClick={() => onInsert(`${tab} ${code}: ${desc}.${rec ? " " + rec : ""}`)} className="flex w-full items-start gap-2 rounded-xl border border-slate-100 bg-white p-2 text-left text-xs hover:border-violet-400">
              <span className="rounded bg-violet-100 px-1.5 py-0.5 font-bold text-violet-700">{code}</span>
              <span className="min-w-0 flex-1">{desc}{rec ? <span className="text-slate-500"> - {rec}</span> : null}</span>
            </button>
          ))}
        </div>
      )}
      <div className="text-[10px] text-slate-400">Standard formula/reference onujayi. Final clinical judgment doctor-er, insert kora text edit kore nao.</div>
    </div>
  );
}
