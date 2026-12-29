"use client";
import { useState } from "react";

export const BLUE = "#2563eb", TEAL = "#0d9488", AMBER = "#f59e0b", EXP = "#10b981";
export const PALETTE = ["#2563eb", "#0d9488", "#f59e0b", "#8b5cf6", "#ec4899", "#94a3b8"];

export const money = (v: number) => `৳${Math.round(v).toLocaleString("en-IN")}`;
export const compact = (v: number) => {
  const a = Math.abs(v), s = v < 0 ? "-" : "";
  if (a >= 10000000) return `${s}${+(a / 10000000).toFixed(1)}Cr`;
  if (a >= 100000) return `${s}${+(a / 100000).toFixed(1)}L`;
  if (a >= 1000) return `${s}${+(a / 1000).toFixed(1)}K`;
  return `${s}${Math.round(a)}`;
};

export function Spark({ data, color, id }: { data: number[]; color: string; id: string }) {
  const W = 120, H = 36, P = 3;
  if (!data || data.length < 2 || data.every((x) => x === 0)) {
    return <svg viewBox={`0 0 ${W} ${H}`} className="h-9 w-full" preserveAspectRatio="none"><line x1="0" y1={H - 4} x2={W} y2={H - 4} stroke={color} strokeOpacity=".25" strokeWidth="1.5" strokeDasharray="3 4" /></svg>;
  }
  const mn = Math.min(...data), mx = Math.max(...data), rg = mx - mn || 1;
  const pts = data.map((v, i) => [P + (i * (W - 2 * P)) / (data.length - 1), H - P - ((v - mn) / rg) * (H - 2 * P)]);
  const line = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ");
  const area = `${line} L${pts[pts.length - 1][0]} ${H} L${pts[0][0]} ${H} Z`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-9 w-full" preserveAspectRatio="none">
      <defs><linearGradient id={`sg-${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={color} stopOpacity=".28" /><stop offset="1" stopColor={color} stopOpacity="0" /></linearGradient></defs>
      <path d={area} fill={`url(#sg-${id})`} />
      <path d={line} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export type Mode = "bar" | "line" | "area";

export function MainChart({ labels, a, b, mode }: { labels: string[]; a: number[]; b: number[]; mode: Mode }) {
  const [hov, setHov] = useState<number | null>(null);
  const W = 560, H = 330, L = 64, R = 12, T = 14, B = 34;
  const iw = W - L - R, ih = H - T - B, n = labels.length;
  const rawMax = Math.max(1, ...a, ...b);
  const mag = Math.pow(10, Math.floor(Math.log10(rawMax)));
  const step = [1, 2, 5, 10].map((m) => m * mag / 4).find((s) => s * 4 >= rawMax) ?? rawMax / 4; // 2.5K jeno 25K na pore
  const max = step * 4;
  const y = (v: number) => T + ih - (Math.max(0, v) / max) * ih;
  const x = (i: number) => L + (n === 1 ? iw / 2 : (i * iw) / (n - 1));
  const slot = iw / n;
  const bx = (i: number) => L + slot * i + slot / 2;
  const path = (arr: number[]) => arr.map((v, i) => `${i ? "L" : "M"}${(mode === "bar" ? bx(i) : x(i)).toFixed(1)} ${y(v).toFixed(1)}`).join(" ");
  const every = Math.ceil(n / 10);
  const bw = Math.max(3, Math.min(18, slot / 3.2));
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" onMouseLeave={() => setHov(null)}>
        <defs>
          <linearGradient id="ga" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={BLUE} stopOpacity=".28" /><stop offset="1" stopColor={BLUE} stopOpacity="0" /></linearGradient>
          <linearGradient id="gb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={EXP} stopOpacity=".28" /><stop offset="1" stopColor={EXP} stopOpacity="0" /></linearGradient>
        </defs>
        {[0, 1, 2, 3, 4].map((k) => (
          <g key={k}>
            <line x1={L} x2={W - R} y1={y(step * k)} y2={y(step * k)} stroke="#e2e8f0" strokeDasharray={k ? "4 4" : undefined} />
            <text x={L - 8} y={y(step * k) + 4} textAnchor="end" fontSize="12" fontWeight="700" fill="#475569">{compact(step * k)}</text>
          </g>
        ))}
        {labels.map((l, i) => (i % every === 0 ? <text key={i} x={mode === "bar" ? bx(i) : x(i)} y={H - 10} textAnchor="middle" fontSize="11" fill="#94a3b8">{l}</text> : null))}
        {mode === "bar" && labels.map((_, i) => (
          <g key={i}>
            <rect x={bx(i) - bw - 1} y={y(a[i])} width={bw} height={Math.max(0, T + ih - y(a[i]))} rx="3" fill={BLUE} opacity={hov === null || hov === i ? 1 : 0.45} />
            <rect x={bx(i) + 1} y={y(b[i])} width={bw} height={Math.max(0, T + ih - y(b[i]))} rx="3" fill={EXP} opacity={hov === null || hov === i ? 1 : 0.45} />
          </g>
        ))}
        {mode === "area" && n > 1 && (
          <>
            <path d={`${path(b)} L${x(n - 1)} ${T + ih} L${x(0)} ${T + ih} Z`} fill="url(#gb)" />
            <path d={`${path(a)} L${x(n - 1)} ${T + ih} L${x(0)} ${T + ih} Z`} fill="url(#ga)" />
          </>
        )}
        {mode !== "bar" && n > 1 && (
          <>
            <path d={path(b)} fill="none" stroke={EXP} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
            <path d={path(a)} fill="none" stroke={BLUE} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
          </>
        )}
        {mode !== "bar" && (n <= 31 || hov !== null) && labels.map((_, i) => (n <= 31 || hov === i) && (
          <g key={i}><circle cx={x(i)} cy={y(b[i])} r="3" fill="#fff" stroke={EXP} strokeWidth="2" /><circle cx={x(i)} cy={y(a[i])} r="3" fill="#fff" stroke={BLUE} strokeWidth="2" /></g>
        ))}
        {hov !== null && <line x1={mode === "bar" ? bx(hov) : x(hov)} x2={mode === "bar" ? bx(hov) : x(hov)} y1={T} y2={T + ih} stroke="#cbd5e1" strokeDasharray="3 3" />}
        {labels.map((_, i) => (
          <rect key={i} x={mode === "bar" ? L + slot * i : x(i) - iw / Math.max(1, n - 1) / 2} y={T} width={mode === "bar" ? slot : iw / Math.max(1, n - 1)} height={ih} fill="transparent" onMouseEnter={() => setHov(i)} onTouchStart={() => setHov(i)} />
        ))}
      </svg>
      {hov !== null && (
        <div className="pointer-events-none absolute top-2 z-10 min-w-[140px] rounded-xl border border-slate-100 bg-white px-3 py-2 text-xs shadow-xl"
          style={{ left: `${Math.min(78, Math.max(2, (((mode === "bar" ? bx(hov) : x(hov)) / W) * 100) - 8))}%` }}>
          <p className="mb-1 font-bold text-slate-800">{labels[hov]}</p>
          <p className="flex items-center justify-between gap-4 text-slate-600"><span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full" style={{ background: BLUE }} />Revenue</span><b>{money(a[hov])}</b></p>
          <p className="flex items-center justify-between gap-4 text-slate-600"><span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full" style={{ background: EXP }} />Expenses</span><b>{money(b[hov])}</b></p>
        </div>
      )}
    </div>
  );
}

export function Donut({ data, total }: { data: { name: string; value: number }[]; total: number }) {
  const R = 62, C = 2 * Math.PI * R;
  let off = 0;
  return (
    <svg viewBox="0 0 160 160" className="h-[140px] w-[140px] shrink-0 -rotate-90">
      <circle cx="80" cy="80" r={R} fill="none" stroke="#f1f5f9" strokeWidth="20" />
      {total > 0 && data.map((d, i) => {
        const len = (d.value / total) * C;
        const el = <circle key={d.name} cx="80" cy="80" r={R} fill="none" stroke={PALETTE[i % PALETTE.length]} strokeWidth="20" strokeDasharray={`${Math.max(0, len - 2)} ${C}`} strokeDashoffset={-off} />;
        off += len; return el;
      })}
    </svg>
  );
}
