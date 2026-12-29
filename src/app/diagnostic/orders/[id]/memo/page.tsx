"use client";
/* eslint-disable @next/next/no-html-link-for-pages, @next/next/no-img-element */
/*
 * Premium memo (v5 design) — same options as before, nothing removed:
 * 58mm / 80mm thermal / A5 / A4, 1-2 copies, Print (fit-to-one-page),
 * Room no, Logo on/off, Hologram on/off, New Order / Orders.
 * New: Letterhead on/off (off = blank top gap for pre-printed letterhead
 * paper, slim memo-no strip stays) + top-gap mm control.
 * Design: deep-teal/gold header, patient strip, referred-by gold strip,
 * test table with room chips, report-status tracker, amount in words
 * (English + Bangla), payment method, received-by, PAID/DUE seal,
 * collect banner, barcode + 1 Memo Verify QR + 2 Report & Payment QR
 * (same QR values as before), verification code, terms (all lines),
 * help strip, Powered by Tshastho footer.
 */
import { doctorLabel } from "@/lib/diagnostic/doctor-label";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useParams } from "next/navigation";
import Barcode from "react-barcode";
import { QRCodeSVG } from "qrcode.react";
import { useRequireAuth } from "@/hooks/useRequireAuth";

type Fmt = "t58" | "t80" | "a5" | "a4";
const FMTS: { key: Fmt; label: string; page: string; margin: string; width: string; fs: number }[] = [
  { key: "t58", label: "58mm", page: "58mm auto", margin: "2mm", width: "58mm", fs: 10 },
  { key: "t80", label: "80mm Thermal", page: "80mm auto", margin: "2mm", width: "80mm", fs: 11 },
  { key: "a5", label: "A5", page: "A5 portrait", margin: "4mm", width: "148mm", fs: 12.5 },
  { key: "a4", label: "A4", page: "A4 portrait", margin: "8mm", width: "210mm", fs: 14 },
];
// printable area (mm) of paper formats: memo is scaled to fit ONE page
const FIT: Partial<Record<Fmt, { cw: number; ch: number }>> = { a5: { cw: 140, ch: 200 }, a4: { cw: 194, ch: 279 } };
const PCA: any = { WebkitPrintColorAdjust: "exact", printColorAdjust: "exact" };
const TEAL_D = "#074f4a";
const TEAL = "#0b7a6e";
const GOLD = "#c9a24b";
const GOLD_BG = "#fdf6e3";
const MINT_BG = "#eef7f4";
const SHEEN = "linear-gradient(120deg,rgba(11,122,110,.05),rgba(201,162,75,.06) 45%,rgba(11,122,110,.05))";

const DEFAULT_POLICY = [
  "রিপোর্টের হার্ড কপি ৭ দিনের মধ্যে সংগ্রহ করতে হবে।",
  "দুর্ঘটনা, বিদ্যুৎ বিভ্রাট বা অনিবার্য কারণে রিপোর্ট দিতে দেরি হলে কর্তৃপক্ষ দায়ী থাকবে না।",
  "রিপোর্ট নেওয়ার সময় এই মেমো সঙ্গে আনুন।",
];

const money = (n: any) => Number(n || 0).toLocaleString("en-US", { maximumFractionDigits: 2 });

// ---- amount in words (English + Bangla), lakh/crore aware ----
const EN1 = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const EN10 = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
function enWords(n: number): string {
  if (n === 0) return "zero";
  const two = (x: number) => (x < 20 ? EN1[x] : EN10[Math.floor(x / 10)] + (x % 10 ? "-" + EN1[x % 10] : ""));
  const three = (x: number) => (x >= 100 ? EN1[Math.floor(x / 100)] + " hundred" + (x % 100 ? " " + two(x % 100) : "") : two(x));
  const parts: string[] = [];
  const scales: [number, string][] = [[10000000, "crore"], [100000, "lakh"], [1000, "thousand"]];
  let rest = n;
  for (const [v, label] of scales) {
    if (rest >= v) { parts.push(two(Math.floor(rest / v)) + " " + label); rest %= v; }
  }
  if (rest) parts.push(three(rest));
  return parts.join(" ");
}
const BN = ["শূন্য", "এক", "দুই", "তিন", "চার", "পাঁচ", "ছয়", "সাত", "আট", "নয়", "দশ", "এগারো", "বারো", "তেরো", "চৌদ্দ", "পনেরো", "ষোলো", "সতেরো", "আঠারো", "উনিশ", "বিশ", "একুশ", "বাইশ", "তেইশ", "চব্বিশ", "পঁচিশ", "ছাব্বিশ", "সাতাশ", "আঠাশ", "ঊনত্রিশ", "ত্রিশ", "একত্রিশ", "বত্রিশ", "তেত্রিশ", "চৌত্রিশ", "পঁয়ত্রিশ", "ছত্রিশ", "সাঁইত্রিশ", "আটত্রিশ", "ঊনচল্লিশ", "চল্লিশ", "একচল্লিশ", "বিয়াল্লিশ", "তেতাল্লিশ", "চুয়াল্লিশ", "পঁয়তাল্লিশ", "ছেচল্লিশ", "সাতচল্লিশ", "আটচল্লিশ", "ঊনপঞ্চাশ", "পঞ্চাশ", "একান্ন", "বাহান্ন", "তিপ্পান্ন", "চুয়ান্ন", "পঞ্চান্ন", "ছাপ্পান্ন", "সাতান্ন", "আটান্ন", "ঊনষাট", "ষাট", "একষট্টি", "বাষট্টি", "তেষট্টি", "চৌষট্টি", "পঁয়ষট্টি", "ছেষট্টি", "সাতষট্টি", "আটষট্টি", "ঊনসত্তর", "সত্তর", "একাত্তর", "বাহাত্তর", "তিয়াত্তর", "চুয়াত্তর", "পঁচাত্তর", "ছিয়াত্তর", "সাতাত্তর", "আটাত্তর", "ঊনআশি", "আশি", "একাশি", "বিরাশি", "তিরাশি", "চুরাশি", "পঁচাশি", "ছিয়াশি", "সাতাশি", "আটাশি", "ঊননব্বই", "নব্বই", "একানব্বই", "বিরানব্বই", "তিরানব্বই", "চুরানব্বই", "পঁচানব্বই", "ছিয়ানব্বই", "সাতানব্বই", "আটানব্বই", "নিরানব্বই"];
function bnWords(n: number): string {
  if (n === 0) return BN[0];
  const parts: string[] = [];
  const scales: [number, string][] = [[10000000, "কোটি"], [100000, "লাখ"], [1000, "হাজার"]];
  let rest = n;
  for (const [v, label] of scales) {
    if (rest >= v) { parts.push(BN[Math.floor(rest / v)] + " " + label); rest %= v; }
  }
  if (rest >= 100) { parts.push(BN[Math.floor(rest / 100)] + " শত"); rest %= 100; }
  if (rest) parts.push(BN[rest]);
  return parts.join(" ");
}
function amountWords(amount: number) {
  const taka = Math.floor(Math.abs(amount));
  const paisa = Math.round((Math.abs(amount) - taka) * 100);
  const en = enWords(taka) + " taka" + (paisa ? " and " + enWords(paisa) + " paisa" : "") + " only.";
  const bn = bnWords(taka) + " টাকা" + (paisa ? " " + bnWords(paisa) + " পয়সা" : "") + " মাত্র।";
  return { en: en.charAt(0).toUpperCase() + en.slice(1), bn };
}

export default function Memo() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER", "DIAGNOSTIC_STAFF", "SUPER_ADMIN"]);
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<any>(null);
  const [err, setErr] = useState("");
  const [fmt, setFmt] = useState<Fmt>("t80");
  const [copies, setCopies] = useState<1 | 2>(1);
  const [room, setRoomState] = useState("");
  const [mpo, setMpo] = useState<any>(null);
  const [letterhead, setLetterhead] = useState<boolean | null>(null); // null = follow saved pref
  const [lhGap, setLhGap] = useState(28);
  const [printedBefore, setPrintedBefore] = useState(false);

  useEffect(() => {
    try {
      const s = localStorage.getItem("diag_memo_fmt") as Fmt | null;
      if (s && FMTS.some((f) => f.key === s)) setFmt(s);
      if (localStorage.getItem("diag_memo_copies") === "2") setCopies(2);
      const lh = localStorage.getItem("diag_memo_letterhead");
      if (lh === "0") setLetterhead(false);
      if (lh === "1") setLetterhead(true);
      const g = Number(localStorage.getItem("diag_memo_lh_gap"));
      if (g >= 0 && g <= 80) setLhGap(g);
    } catch {}
  }, []);
  useEffect(() => {
    try {
      setRoomState(localStorage.getItem("diag_memo_room_" + id) || "");
      setPrintedBefore(localStorage.getItem("diag_memo_printed_" + id) === "1");
    } catch {}
  }, [id]);

  const pick = (k: Fmt) => {
    setFmt(k);
    try { localStorage.setItem("diag_memo_fmt", k); } catch {}
  };
  const pickCopies = (n: 1 | 2) => {
    setCopies(n);
    try { localStorage.setItem("diag_memo_copies", String(n)); } catch {}
  };
  const setRoom = (v: string) => {
    setRoomState(v);
    try { localStorage.setItem("diag_memo_room_" + id, v); } catch {}
  };
  const chgMp = (patch: any, api: any) => {
    setMpo((p: any) => ({ ...(p || {}), ...patch }));
    fetch("/api/diagnostic/branding", { method: "PATCH", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(api) }).catch(() => {});
  };
  const chgLetterhead = (on: boolean) => {
    setLetterhead(on);
    try { localStorage.setItem("diag_memo_letterhead", on ? "1" : "0"); } catch {}
    chgMp({ letterhead: on }, { memoLetterhead: on });
  };
  const chgGap = (n: number) => {
    const v = Math.max(0, Math.min(80, n || 0));
    setLhGap(v);
    try { localStorage.setItem("diag_memo_lh_gap", String(v)); } catch {}
  };
  const doPrint = () => {
    try { localStorage.setItem("diag_memo_printed_" + id, "1"); } catch {}
    window.print();
    setPrintedBefore(true);
  };

  useEffect(() => {
    if (!user) return;
    fetch(`/api/diagnostic/orders/${id}?memo=1`, { credentials: "include" }).then((r) => r.json())
      .then((d) => (d.success ? setData(d) : setErr(d.message || "Failed")))
      .catch(() => setErr("Failed to load"));
  }, [user, id]);

  const printRef = useRef<HTMLDivElement | null>(null);
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  useLayoutEffect(() => {
    const run = () => {
      const root = printRef.current;
      if (!root) return;
      const pg = FIT[fmt];
      root.querySelectorAll<HTMLElement>(".memo-zoom").forEach((w) => {
        const sh = w.querySelector<HTMLElement>(".memo-sheet");
        if (!sh) return;
        sh.style.transform = "none";
        w.style.height = "auto";
        if (!pg) return;
        const hPx = sh.offsetHeight;
        const mm = (hPx * 25.4) / 96;
        const scale = mm > pg.ch ? Math.max(0.45, pg.ch / mm) : 1;
        if (scale < 1) {
          sh.style.transform = `scale(${scale})`;
          sh.style.transformOrigin = "top center";
          w.style.height = `${Math.ceil(hPx * scale)}px`;
          w.style.overflow = "hidden";
        }
      });
    };
    run();
    window.addEventListener("beforeprint", run);
    const t = setTimeout(run, 400);
    try { (document as any).fonts?.ready.then(run); } catch {}
    return () => { window.removeEventListener("beforeprint", run); clearTimeout(t); };
  }, [data, fmt, copies, room, mpo, mounted, letterhead, lhGap, printedBefore]);

  if (loading || !user) return <p className="p-6 text-slate-500">Loading...</p>;
  if (err) return <p className="p-6 text-red-600">{err}</p>;
  if (!data) return <p className="p-6 text-slate-500">Loading...</p>;

  const { order: o, center } = data;
  const f = FMTS.find((x) => x.key === fmt)!;
  const small = fmt === "t58" || fmt === "t80";
  const mp: any = { ...(center.memoPrefs || {}), ...(mpo || {}) };
  const showLogo = mp.logo !== false && !!center.logo;
  const showLetterhead = letterhead !== null ? letterhead : mp.letterhead !== false;
  const dense = !small && o.items.length > 10;
  const pad = small ? 8 : dense ? 10 : fmt === "a5" ? 14 : 18;
  const fs = dense ? f.fs - 1.5 : f.fs;
  const sec = dense ? "mt-2" : "mt-2.5";
  const fmtDate = (s: any) => new Date(s).toLocaleDateString("en-GB", { timeZone: "Asia/Dhaka", day: "2-digit", month: "short", year: "numeric" });
  const fmtTime = (s: any) => new Date(s).toLocaleTimeString("en-US", { timeZone: "Asia/Dhaka", hour: "numeric", minute: "2-digit", hour12: true });
  const fmtDateTime = (s: any) => fmtDate(s) + " • " + fmtTime(s);
  const delivery = o.items.reduce((m: any, i: any) => (i.promisedAt && (!m || new Date(i.promisedAt) > m) ? new Date(i.promisedAt) : m), null) || o.createdAt;
  const policy: string[] = center.memoPolicy
    ? String(center.memoPolicy).split("\n").map((s: string) => s.trim()).filter(Boolean)
    : DEFAULT_POLICY;
  const portalId = center.id || o.diagnosticId;
  const portalUrl = portalId ? `${typeof window !== "undefined" ? window.location.origin : ""}/diagnostics/${portalId}/portal` : "";
  const refName = o.referrer ? doctorLabel(o.referrer, { degree: false }) : "Self";
  const refDegree = o.referrer?.degree || "";
  const ageUnit = ({ Y: "Years", M: "Months", D: "Days" } as any)[o.patient.ageUnit] || o.patient.ageUnit || "";
  const ageSex = (o.patient.age ? `${o.patient.age} ${ageUnit}` : "-") + (o.patient.gender ? " / " + String(o.patient.gender).charAt(0).toUpperCase() + String(o.patient.gender).slice(1).toLowerCase() : "");
  const isDue = Number(o.due) > 0;
  const subtotal = Number(o.subtotal || 0), discount = Number(o.discount || 0), total = Number(o.total || 0), paid = Number(o.paid || 0), due = Number(o.due || 0);
  const discPct = subtotal > 0 && discount > 0 ? Math.round((discount / subtotal) * 100) : 0;
  const words = amountWords(total);
  const methods = Array.from(new Set((o.payments || []).map((p: any) => String(p.method || "").toUpperCase()).filter(Boolean)));
  const payMethod = methods.length ? methods.join(" + ") : paid > 0 ? "PAID" : "UNPAID";
  const initials = String(center.name || "DG").split(/\s+/).filter(Boolean).slice(0, 3).map((w: string) => w.charAt(0).toUpperCase()).join("") || "DG";
  const verifyCode = initials + "-" + o.orderNo;
  const branchLine = [center.address, center.city, center.branchName || center.branch].filter(Boolean).join(", ");
  const tagline = center.tagline || "Accurate Diagnosis • Trusted Care";
  const rm = (code: string) => {
    const v = mp.rooms?.[code];
    return v ? String(v).replace(/^(room|rm)\.?\s*/i, "") : "";
  };
  // report status tracker from item statuses
  const statuses = o.items.map((i: any) => String(i.status || "PENDING").toUpperCase());
  const allReady = statuses.length > 0 && statuses.every((s: string) => s === "VERIFIED" || s === "APPROVED" || s === "READY" || s === "DELIVERED");
  const anyCollected = statuses.some((s: string) => s !== "PENDING");
  const anyInLab = statuses.some((s: string) => /LAB|PROCESS|ENTER|RESULT|VERIFIED|APPROVED/.test(s));
  const stepDone = [true, anyCollected || allReady, anyInLab || allReady, allReady];
  const steps = ["Order Confirmed", "Sample Collected", "In Lab / Processing", "Report Ready"];
  const btn = (on: boolean) => `rounded-full px-4 py-1.5 text-sm font-semibold ${on ? "bg-gradient-to-r from-[#0d3fa8] to-[#1383c9] text-white shadow" : "bg-white border border-slate-300 text-slate-700"}`;
  const labels = copies === 2 ? ["PATIENT COPY", "OFFICE COPY"] : ["PATIENT COPY"];
  const copyPill = (label: string) => printedBefore ? "DUPLICATE" : label === "OFFICE COPY" ? "OFFICE COPY" : "ORIGINAL";

  const seal = (
    <span className="inline-flex shrink-0 flex-col items-center justify-center rounded-full text-center font-black uppercase"
      style={{ width: small ? 62 : dense ? 64 : 84, height: small ? 62 : dense ? 64 : 84, border: `3px double ${isDue ? "#b91c1c" : "#0b7a6e"}`, color: isDue ? "#b91c1c" : "#0b7a6e", transform: "rotate(-8deg)", opacity: 0.92, lineHeight: 1.1, ...PCA }}>
      <span style={{ fontSize: small ? 13 : 18, letterSpacing: 1 }}>{isDue ? "DUE" : "PAID"}</span>
      <span style={{ fontSize: small ? 7 : 8.5, letterSpacing: 1.5 }}>{isDue ? "Tk. " + money(due) : "RECEIVED"}</span>
    </span>
  );

  const qrCard = (title: React.ReactNode, node: React.ReactNode, foot: string) => (
    <div className="flex min-w-0 flex-col items-center overflow-hidden rounded-2xl border border-slate-200 bg-white px-2 py-2.5 text-center" style={PCA}>
      <div className="font-black uppercase leading-tight" style={{ fontSize: fs - 2.5, color: TEAL_D }}>{title}</div>
      <div className="my-1.5 flex w-full min-w-0 items-center justify-center overflow-hidden [&>svg]:h-auto [&>svg]:max-w-full">{node}</div>
      <div className="leading-tight text-slate-500" style={{ fontSize: fs - 3 }}>{foot}</div>
    </div>
  );

  const pgFit = FIT[fmt];
  const sheet = (label: string, idx: number, pr = false) => (
    <div key={(pr ? "p" : "s") + idx} className="memo-page">
      <div className={pr ? "memo-zoom" : ""} style={pr ? { width: pgFit ? "100%" : f.width, margin: "0 auto" } : undefined}>
      <div className={`memo-sheet relative mx-auto overflow-hidden bg-white text-slate-900 ${pr ? "" : "shadow-md"}`}
        style={{ width: pr ? "100%" : f.width, maxWidth: "100%", fontSize: fs, lineHeight: 1.35, padding: pad, border: small ? "none" : `1px solid #e3d3a3`, borderRadius: small ? 0 : 18, ...(mp.holo ? { backgroundImage: SHEEN, ...PCA } : {}) }}>
        {mp.holo && (center.logo
          ? <div aria-hidden className="pointer-events-none absolute inset-0" style={{ backgroundImage: `url(${center.logo})`, backgroundRepeat: "no-repeat", backgroundPosition: "center", backgroundSize: "44%", opacity: 0.06, filter: "grayscale(1)", WebkitMaskImage: "radial-gradient(circle at center,#000 22%,transparent 66%)", maskImage: "radial-gradient(circle at center,#000 22%,transparent 66%)", ...PCA }} />
          : <div aria-hidden className="pointer-events-none absolute inset-0 flex items-center justify-center font-black" style={{ fontSize: small ? 180 : 320, color: TEAL, opacity: 0.05, ...PCA }}>✚</div>)}

        <div className="relative">
        {/* ---------- Letterhead header (off = blank gap for printed paper) ---------- */}
        {showLetterhead ? (
          <div className="overflow-hidden" style={{ borderRadius: small ? 12 : 16, background: `linear-gradient(120deg, ${TEAL_D}, ${TEAL})`, borderBottom: `3px solid ${GOLD}`, color: "#fff", ...PCA }}>
            <div className={small ? "px-3 py-2.5 text-center" : "flex items-center gap-3 px-4 py-3.5"}>
              <div className={small ? "flex flex-col items-center" : "flex min-w-0 flex-1 items-center gap-3"}>
                {mp.logo !== false && (
                  <span className="flex shrink-0 items-center justify-center overflow-hidden bg-white" style={{ width: small ? 40 : 56, height: small ? 40 : 56, borderRadius: 14, ...PCA }}>
                    {showLogo ? <img src={center.logo} alt="" className="h-full w-full object-contain object-center p-1" /> : <span className="font-black" style={{ fontSize: small ? 24 : 34, color: TEAL }}>✚</span>}
                  </span>
                )}
                <div className={small ? "mt-1" : "min-w-0"}>
                  <p className="font-black leading-tight" style={{ fontSize: small ? fs + 5 : fs + 11 }}>{center.name}</p>
                  {branchLine && <p className="uppercase tracking-wide opacity-90" style={{ fontSize: fs - 2.5 }}>{branchLine}</p>}
                  <p className="opacity-90" style={{ fontSize: fs - 2, color: "#f3e2ae" }}>{tagline}</p>
                  <div className={`mt-1.5 flex flex-wrap gap-1.5 ${small ? "justify-center" : ""}`}>
                    <span className="rounded-full border border-white/50 px-2.5 py-0.5 font-bold uppercase" style={{ fontSize: fs - 3 }}>{label}</span>
                    <span className="rounded-full px-2.5 py-0.5 font-black uppercase text-white" style={{ fontSize: fs - 3, background: printedBefore ? "#b91c1c" : GOLD, ...PCA }}>{copyPill(label)}</span>
                    {center.phone && <span className="rounded-full border border-white/50 px-2.5 py-0.5 font-semibold" style={{ fontSize: fs - 3 }}>Phone: {center.phone}</span>}
                  </div>
                </div>
              </div>
              <div className={small ? "mt-2" : "shrink-0 text-right"}>
                <span className="inline-block rounded-full bg-white px-3.5 py-1 font-black uppercase tracking-widest" style={{ fontSize: fs - 1, color: TEAL_D, ...PCA }}>Money Receipt</span>
                <p className="mt-1.5" style={{ fontSize: fs - 1 }}>Memo No&nbsp; <b>{o.orderNo}</b></p>
                <p className="opacity-90" style={{ fontSize: fs - 2 }}>{fmtDateTime(o.createdAt)}</p>
                {mp.holo && <span className="mt-1 inline-block rounded-full border px-2.5 py-0.5 font-bold uppercase" style={{ fontSize: fs - 3.5, borderColor: GOLD, color: "#f3e2ae" }}>✓ Authentic Memo</span>}
              </div>
            </div>
          </div>
        ) : (
          <>
            <div aria-hidden style={{ height: lhGap + "mm" }} />
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-1.5" style={{ borderColor: "#e3d3a3", background: GOLD_BG, ...PCA }}>
              <span className="font-black uppercase tracking-widest" style={{ fontSize: fs - 1, color: TEAL_D }}>Money Receipt</span>
              <span style={{ fontSize: fs - 1.5 }}>Memo No <b>{o.orderNo}</b> • {fmtDateTime(o.createdAt)}</span>
              <span className="rounded-full px-2.5 py-0.5 font-black uppercase text-white" style={{ fontSize: fs - 3, background: printedBefore ? "#b91c1c" : GOLD, ...PCA }}>{label} • {copyPill(label)}</span>
              {mp.holo && <span className="font-bold uppercase" style={{ fontSize: fs - 3, color: TEAL }}>✓ Authentic Memo</span>}
            </div>
          </>
        )}

        {/* ---------- Patient strip ---------- */}
        <div className={`${sec} grid ${small ? "grid-cols-2" : "grid-cols-4"} gap-x-3 gap-y-1.5 rounded-2xl px-3.5 py-2.5`} style={{ background: MINT_BG, ...PCA }}>
          <div className="min-w-0">
            <p className="font-black uppercase tracking-widest" style={{ fontSize: fs - 3.5, color: TEAL }}>Patient</p>
            <p className="truncate font-black" style={{ fontSize: fs + 2.5 }}>{o.patient.name}</p>
            <p className="text-slate-500" style={{ fontSize: fs - 2 }}>{o.patient.patientNo}{room ? <> • Room: <b className="text-slate-800">{room}</b></> : null}</p>
          </div>
          <div>
            <p className="font-black uppercase tracking-widest" style={{ fontSize: fs - 3.5, color: TEAL }}>Age / Sex</p>
            <p className="font-black" style={{ fontSize: fs + 2.5 }}>{ageSex}</p>
          </div>
          <div>
            <p className="font-black uppercase tracking-widest" style={{ fontSize: fs - 3.5, color: TEAL }}>Phone</p>
            <p className="font-black" style={{ fontSize: fs + 2.5 }}>{o.patient.phone || "-"}</p>
          </div>
          <div>
            <p className="font-black uppercase tracking-widest" style={{ fontSize: fs - 3.5, color: TEAL }}>Report Date</p>
            <p className="font-black" style={{ fontSize: fs + 2.5 }}>{fmtDate(delivery)}</p>
            <p className="text-slate-500" style={{ fontSize: fs - 2 }}>{fmtTime(delivery)}</p>
          </div>
        </div>

        {/* ---------- Referred by ---------- */}
        <div className="mt-2 flex flex-wrap items-end justify-between gap-x-3 rounded-r-2xl px-3.5 py-2" style={{ background: GOLD_BG, borderLeft: `5px solid ${GOLD}`, ...PCA }}>
          <div className="min-w-0">
            <p className="font-black uppercase tracking-widest" style={{ fontSize: fs - 3.5, color: "#9a7b2d" }}>Referred By</p>
            <p className="font-black leading-tight" style={{ fontSize: small ? fs + 2 : fs + 4.5 }}>{refName}</p>
          </div>
          {refDegree && <p className="text-right text-slate-500" style={{ fontSize: fs - 2, maxWidth: small ? "100%" : "45%" }}>{refDegree}</p>}
        </div>

        {/* ---------- Tests (dense: 2 column, 18 test-eo 1 page) ---------- */}
        <div className={dense ? "mt-2 grid grid-cols-2 gap-2" : "mt-2.5"}>
        {(dense ? [o.items.slice(0, Math.ceil(o.items.length / 2)), o.items.slice(Math.ceil(o.items.length / 2))] : [o.items]).map((colItems: any[], col: number) => (
        <table key={col} className="w-full border-collapse">
          <thead>
            <tr style={{ background: TEAL_D, color: "#fff", ...PCA }}>
              {!small && <th className="py-1.5 pl-3 text-left font-black uppercase" style={{ fontSize: fs - 2, borderRadius: "10px 0 0 0" }}>SL</th>}
              <th className="py-1.5 pl-2 text-left font-black uppercase" style={{ fontSize: fs - 2, borderRadius: small ? "10px 0 0 0" : undefined }}>
                Test Name{" "}
                <span className="ml-1 inline-block rounded-full px-2 py-px align-middle font-black text-white" style={{ fontSize: fs - 3.5, background: GOLD, ...PCA }}>{o.items.length} TESTS</span>
              </th>
              {!small && <th className="py-1.5 text-center font-black uppercase" style={{ fontSize: fs - 2 }}>Room</th>}
              <th className="py-1.5 pr-3 text-right font-black uppercase" style={{ fontSize: fs - 2, borderRadius: "0 10px 0 0" }}>Price (Tk.)</th>
            </tr>
          </thead>
          <tbody>
            {colItems.map((i: any, ci: number) => { const n = dense ? col * Math.ceil(o.items.length / 2) + ci : ci; return (
              <tr key={i.id} style={{ background: n % 2 ? "#f4faf8" : "#fff", borderBottom: "1px solid #e7efec", ...PCA }}>
                {!small && (
                  <td className="py-1 pl-3 align-middle">
                    <span className="inline-flex items-center justify-center rounded-full font-bold" style={{ width: 20, height: 20, fontSize: fs - 3.5, background: "#dff2ec", color: TEAL_D, ...PCA }}>{n + 1}</span>
                  </td>
                )}
                <td className="py-1 pl-2 align-middle">
                  <span className="font-semibold">{i.testName}</span>
                  {small && rm(i.testCode) && <span className="ml-1 rounded-full px-1.5 py-px font-bold text-white" style={{ fontSize: fs - 3.5, background: TEAL, ...PCA }}>Room {rm(i.testCode)}</span>}
                  {!small && <span className="text-slate-400" style={{ fontSize: fs - 2.5 }}> ({i.testCode})</span>}
                </td>
                {!small && (
                  <td className="py-1 text-center align-middle">
                    {rm(i.testCode)
                      ? <span className="rounded-full px-2 py-px font-bold text-white" style={{ fontSize: fs - 3, background: TEAL, ...PCA }}>Room {rm(i.testCode)}</span>
                      : <span className="text-slate-300">-</span>}
                  </td>
                )}
                <td className="py-1 pr-3 text-right align-middle font-bold">{money(i.price)}</td>
              </tr>
            ); })}
          </tbody>
        </table>
        ))}
        </div>

        {/* ---------- Report status ---------- */}
        <div className={`${sec} rounded-2xl border border-slate-200 bg-white px-3.5 py-2`} style={PCA}>
          <div className="flex items-center justify-between">
            <p className="font-black uppercase tracking-widest" style={{ fontSize: fs - 3.5, color: TEAL }}>Report Status</p>
            <p className="font-bold" style={{ fontSize: fs - 2.5, color: TEAL }}>রিপোর্টের অবস্থা</p>
          </div>
          <div className="relative mt-1.5 flex justify-between">
            <div aria-hidden className="absolute left-[12%] right-[12%] top-[11px] h-[3px] rounded bg-slate-200" style={PCA} />
            <div aria-hidden className="absolute left-[12%] top-[11px] h-[3px] rounded" style={{ width: `${(stepDone.filter(Boolean).length - 1) * 25.3}%`, background: TEAL, ...PCA }} />
            {steps.map((s, n) => (
              <div key={s} className="relative flex w-1/4 flex-col items-center text-center">
                <span className="flex items-center justify-center rounded-full font-black text-white" style={{ width: 24, height: 24, fontSize: 13, background: stepDone[n] ? TEAL : "#fff", border: `2px solid ${stepDone[n] ? TEAL : "#cbd5e1"}`, color: stepDone[n] ? "#fff" : "#cbd5e1", ...PCA }}>{stepDone[n] ? "✓" : ""}</span>
                <span className={stepDone[n] ? "font-bold text-slate-800" : "text-slate-400"} style={{ fontSize: small ? fs - 4 : fs - 3, lineHeight: 1.2 }}>{s}</span>
              </div>
            ))}
          </div>
        </div>

        {/* ---------- Amount words + totals ---------- */}
        <div className={`${sec} grid ${small ? "grid-cols-1" : "grid-cols-2"} gap-3`}>
          <div className="relative">
            <p className="font-black uppercase tracking-widest" style={{ fontSize: fs - 3.5, color: TEAL }}>Amount in Words</p>
            <p className="font-bold leading-snug" style={{ fontSize: fs + 0.5 }}>{words.en}</p>
            <p className="font-bold leading-snug" style={{ fontSize: fs + 0.5, color: TEAL_D }}>{words.bn}</p>
            <p className="mt-2 font-black uppercase tracking-widest" style={{ fontSize: fs - 3.5, color: TEAL }}>Payment Method</p>
            <div className="mt-1 flex flex-wrap items-center gap-2.5">
              <span className="rounded-full px-3 py-1 font-black uppercase" style={{ fontSize: fs - 1.5, background: "#dff2ec", color: TEAL_D, ...PCA }}>{payMethod}</span>
              <span style={{ fontSize: fs - 1.5 }}>
                Received by: <span className="inline-block min-w-[110px] border-b border-slate-400 px-1 font-semibold">{user?.name || ""}</span>
                <span className="block text-slate-400" style={{ fontSize: fs - 3.5 }}>Authorised signature</span>
              </span>
              {seal}
            </div>
            {discount > 0 && (
              <span className="mt-2 inline-block rounded-full border px-2.5 py-0.5 font-bold" style={{ fontSize: fs - 3, borderColor: GOLD, background: GOLD_BG, color: "#9a7b2d", ...PCA }}>
                You saved Tk. {money(discount)} on this memo
              </span>
            )}
          </div>
          <div className="rounded-2xl px-4 py-3 text-white" style={{ background: `linear-gradient(140deg, ${TEAL_D}, #0a3f3a)`, borderTop: `3px solid ${GOLD}`, ...PCA }}>
            <p className="flex justify-between" style={{ fontSize: fs - 0.5 }}><span className="opacity-85">Subtotal</span><span className="font-bold">{money(subtotal)}</span></p>
            <p className="mt-0.5 flex justify-between" style={{ fontSize: fs - 0.5 }}>
              <span className="opacity-85">Discount{discPct ? ` (${discPct}%)` : ""}</span>
              <span className="font-bold">{discount > 0 ? "- " + money(discount) : money(0)}</span>
            </p>
            <p className="mt-1.5 flex items-baseline justify-between border-t border-white/25 pt-1.5">
              <span className="font-black uppercase tracking-wider" style={{ fontSize: fs - 1, color: "#f3e2ae" }}>Net Payable</span>
              <span className="font-black" style={{ fontSize: small ? fs + 7 : fs + 10 }}>Tk. {money(total)}</span>
            </p>
            <p className="mt-0.5 flex justify-between" style={{ fontSize: fs - 0.5 }}>
              <span className="opacity-85">Paid <b className="text-white">{money(paid)}</b></span>
              <span className="font-black" style={{ color: isDue ? "#fca5a5" : "#6ee7b7" }}>Due&nbsp; Tk. {money(due)}</span>
            </p>
          </div>
        </div>

        {/* ---------- Collect banner ---------- */}
        <div className={`${sec} flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-2.5 text-white`} style={{ background: `linear-gradient(120deg, ${TEAL}, ${TEAL_D})`, borderBottom: `3px solid ${GOLD}`, ...PCA }}>
          <span className="flex items-center gap-2 font-bold" style={{ fontSize: fs + 1 }}>
            <span className="flex items-center justify-center rounded-lg border-2 border-white/70" style={{ width: 28, height: 28, fontSize: 15 }}>▦</span>
            Collect report on:
          </span>
          <span className="font-black" style={{ fontSize: small ? fs + 3 : fs + 5 }}>{fmtDate(delivery)} • {fmtTime(delivery)}</span>
        </div>

        {/* ---------- Barcode + 2 QR ---------- */}
        <div className={`${sec} grid ${small ? "grid-cols-1" : portalUrl ? "grid-cols-3" : "grid-cols-2"} gap-2.5`}>
          {qrCard(
            <>Lab / Counter Scan<br /><span className="font-bold normal-case tracking-normal" style={{ color: TEAL }}>ল্যাব ও কাউন্টারে দ্রুত খুঁজতে</span></>,
            <Barcode value={o.orderNo} height={small ? 40 : dense ? 36 : 48} width={small ? 1.0 : dense ? 1.05 : 1.25} fontSize={11} margin={0} />,
            "Memo Barcode"
          )}
          {qrCard(
            <><span className="mr-1 inline-flex items-center justify-center rounded-full align-middle font-black text-white" style={{ width: 18, height: 18, fontSize: 11, background: GOLD, ...PCA }}>1</span>Memo Verify QR<br /><span className="font-bold normal-case tracking-normal" style={{ color: TEAL }}>আসল মেমো যাচাই করুন</span></>,
            <QRCodeSVG value={o.orderNo} size={small ? 72 : dense ? 58 : 84} />,
            "Scan kore memo, patient, paid / due authentic kina dekhun"
          )}
          {portalUrl && qrCard(
            <><span className="mr-1 inline-flex items-center justify-center rounded-full align-middle font-black text-white" style={{ width: 18, height: 18, fontSize: 11, background: TEAL, ...PCA }}>2</span>Report &amp; Payment QR<br /><span className="font-bold normal-case tracking-normal" style={{ color: TEAL }}>অনলাইন রিপোর্ট ও পেমেন্ট</span></>,
            <QRCodeSVG value={portalUrl} size={small ? 72 : dense ? 58 : 84} />,
            `Patient portal: report download + due payment • Phone + Memo No ${o.orderNo}`
          )}
        </div>

        {/* ---------- Verification strip ---------- */}
        <div className={`${sec} flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-1.5`} style={{ borderColor: "#e3d3a3", background: GOLD_BG, ...PCA }}>
          <span style={{ fontSize: fs - 1.5 }}>Verification Code: <b>{verifyCode}</b></span>
          <span className="flex items-center gap-2 font-bold" style={{ fontSize: fs - 2, color: printedBefore ? "#b91c1c" : "#9a7b2d" }}>
            {printedBefore ? "DUPLICATE COPY" : "Reprint hole DUPLICATE lekha uthbe"}
            {mp.holo && <span className="inline-flex items-center justify-center rounded-full font-black text-white" style={{ width: 22, height: 22, fontSize: 11, background: "conic-gradient(#ff6b6b,#ffd93d,#6bcb77,#4d96ff,#c77dff,#ff6b6b)", ...PCA }}><span className="inline-flex items-center justify-center rounded-full bg-white text-black" style={{ width: 14, height: 14, fontSize: 9 }}>✓</span></span>}
          </span>
        </div>

        {/* ---------- Terms ---------- */}
        <div className={`${sec} rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5`} style={{ borderTop: `3px solid ${GOLD}`, ...PCA }}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-black" style={{ fontSize: fs + 0.5 }}>Terms &amp; Conditions / শর্তাবলি</p>
            <span className="rounded-full px-2.5 py-0.5 font-semibold" style={{ fontSize: fs - 3.5, background: "#dff2ec", color: TEAL_D, ...PCA }}>Report ready hole SMS / WhatsApp-e janano hobe</span>
          </div>
          <div className="mt-1.5 space-y-1">
            {policy.map((t, n) => (
              <p key={n} className="flex items-start gap-2" style={{ fontSize: fs - 1 }}>
                <span className="mt-px inline-flex shrink-0 items-center justify-center rounded-full font-black text-white" style={{ width: 19, height: 19, fontSize: fs - 3, background: TEAL, ...PCA }}>{["১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"][n] || n + 1}</span>
                <span>{t}</span>
              </p>
            ))}
          </div>
        </div>

        {/* ---------- Help + footer ---------- */}
        <div className={`${sec} flex flex-wrap items-center justify-between gap-2 rounded-2xl px-3.5 py-2`} style={{ background: MINT_BG, ...PCA }}>
          <span>
            <span className="block font-black uppercase tracking-widest" style={{ fontSize: fs - 3.5, color: TEAL }}>Need help with your report?</span>
            {center.phone && <span className="font-bold" style={{ fontSize: fs - 0.5 }}>Call: {center.phone}</span>}
          </span>
          <span className="font-black" style={{ fontSize: fs + 1.5, color: TEAL_D }}>tshastho.com</span>
        </div>
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-slate-300 pt-2" style={{ fontSize: fs - 2 }}>
          <span className="font-bold" style={{ color: TEAL_D }}>ধন্যবাদ • Thank you for choosing us</span>
          <span className="flex items-center gap-1.5">
            <span>Powered by</span>
            <img src="/logo.png" alt="Tshastho" className="object-contain" style={{ height: small ? 12 : 16 }} />
            <span>• tshastho.com</span>
          </span>
        </div>
        </div>
      </div>
      </div>
    </div>
  );

  return (
    <div>

      <div className="mb-4 flex flex-wrap items-center gap-2 rounded-3xl border border-slate-100 bg-white p-3 shadow-[0_10px_40px_-12px_rgba(15,23,42,.10)] print:hidden">
        {FMTS.map((x) => (
          <button key={x.key} onClick={() => pick(x.key)} className={btn(fmt === x.key)}>{x.label}</button>
        ))}
        <button onClick={() => pickCopies(1)} className={btn(copies === 1)}>1 Copy</button>
        <button onClick={() => pickCopies(2)} className={btn(copies === 2)}>2 Copies</button>
        <button onClick={doPrint} className="rounded-full bg-gradient-to-r from-[#0d3fa8] to-[#1383c9] px-5 py-1.5 text-sm font-bold text-white shadow">Print</button>
        <input value={room} onChange={(e) => setRoom(e.target.value)} placeholder="Room no" className="w-24 rounded-full border border-slate-300 px-3 py-1.5 text-sm" />
        <label className="flex items-center gap-1 text-sm font-semibold text-slate-700"><input type="checkbox" checked={mp.logo !== false} onChange={(e) => chgMp({ logo: e.target.checked }, { memoLogo: e.target.checked })} />Logo</label>
        <label className="flex items-center gap-1 text-sm font-semibold text-slate-700"><input type="checkbox" checked={!!mp.holo} onChange={(e) => chgMp({ holo: e.target.checked }, { memoHolo: e.target.checked })} />Hologram</label>
        <label className="flex items-center gap-1 text-sm font-semibold text-slate-700"><input type="checkbox" checked={showLetterhead} onChange={(e) => chgLetterhead(e.target.checked)} />Letterhead</label>
        {!showLetterhead && (
          <label className="flex items-center gap-1 text-sm font-semibold text-slate-700">Top gap
            <input type="number" min={0} max={80} value={lhGap} onChange={(e) => chgGap(Number(e.target.value))} className="w-16 rounded-full border border-slate-300 px-2 py-1 text-sm" /> mm
          </label>
        )}
        <a href="/diagnostic/reception" className="rounded-full border border-slate-300 bg-white px-4 py-1.5 text-sm font-semibold text-slate-700">New Order</a>
        <a href="/diagnostic/orders" className="rounded-full border border-slate-300 bg-white px-4 py-1.5 text-sm font-semibold text-slate-700">Orders</a>
      </div>

      <div className="memo-screen space-y-4">{labels.map((l, i) => sheet(l, i))}</div>
      {mounted && createPortal(
        <div className="memo-print-root" ref={printRef}>
          <style>{`
            .memo-print-root { position: absolute; left: -99999px; top: 0; visibility: hidden; width: ${pgFit ? pgFit.cw + "mm" : f.width}; }
            @media print {
              @page { size: ${f.page}; margin: ${f.margin}; }
              html, body { background: #fff !important; height: auto !important; margin: 0 !important; padding: 0 !important; }
              body > *:not(.memo-print-root) { display: none !important; }
              .memo-print-root { position: static !important; left: auto !important; visibility: visible !important; width: auto !important; }
              .memo-sheet { box-shadow: none !important; margin: 0 auto !important; }
              .memo-page { break-inside: avoid; page-break-inside: avoid; margin: 0 !important; padding: 0 !important; }
              .memo-zoom { overflow: hidden; }
              .memo-page + .memo-page { break-before: page; page-break-before: always; }
              * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            }
          `}</style>
          {labels.map((l, i) => sheet(l, i, true))}
        </div>,
        document.body
      )}
    </div>
  );
}
