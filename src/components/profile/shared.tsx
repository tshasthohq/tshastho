"use client";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { BadgeCheck, Heart, Activity } from "lucide-react";
import { Art } from "@/components/doctors/art";

export const HERO = "linear-gradient(115deg,#1e3a8a 0%,#1d4ed8 34%,#0d9488 78%,#10b981 100%)";
export const CARD = "rounded-[22px] bg-white/95 border border-white shadow-[0_8px_28px_rgba(30,64,175,0.10)]";
export const BLOOD = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
export const money = (n: number) => "৳" + Math.round(n).toLocaleString("en-US");
export const patientId = (id?: string) => "TSH-" + (id?.slice(0, 6).toUpperCase() || "");

export type Summary = {
  wallet: number; walletLocked?: number; unlockLabel?: string; due: number; prescriptions: number; activePrescriptions: number; orders: number;
  nextAppointment: { date: string; time: string } | null; labBookings: number; unread: number;
  donor: { registered: boolean; available?: boolean; verified?: boolean; suspended?: boolean }; referrals: number;
};

/** The five things that make a profile complete. */
export function calcCompletion(v: { name?: string | null; phone?: string | null; avatarUrl?: string | null; bloodGroup?: string | null; address?: string | null }) {
  const checks: [string, boolean][] = [["name", !!v.name?.trim()], ["phone", !!v.phone?.trim()], ["photo", !!v.avatarUrl], ["blood", !!v.bloodGroup], ["address", !!v.address?.trim()]];
  const done = checks.filter(([, ok]) => ok).length;
  return { pct: Math.round((done / checks.length) * 100), missing: checks.filter(([, ok]) => !ok).map(([k]) => k) };
}

export function useProfileData(enabled: boolean) {
  const [profile, setProfile] = useState<any>(null);
  const [sum, setSum] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const load = useCallback(async () => {
    try {
      const [a, b] = await Promise.all([
        fetch("/api/user/profile", { credentials: "include", cache: "no-store" }).then((r) => r.json()).catch(() => null),
        fetch("/api/user/profile-summary", { credentials: "include", cache: "no-store" }).then((r) => r.json()).catch(() => null),
      ]);
      if (a?.user) { setProfile(a.user); setFailed(false); } else setFailed(true);
      if (b?.summary) setSum(b.summary);
    } finally { setLoading(false); }
  }, []);
  useEffect(() => { if (enabled) load(); }, [enabled, load]);
  return { profile, sum, loading, failed, reload: load, setProfile };
}

/** Circular progress. */
export function Ring({ pct, size = 78, stroke = 8, track = "#dbeafe", color = "url(#pg)", children }: { pct: number; size?: number; stroke?: number; track?: string; color?: string; children?: ReactNode }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  return (
    <span className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }} role="img" aria-label={`${pct}%`}>
      <svg width={size} height={size} className="-rotate-90"><defs><linearGradient id="pg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#2563eb" /><stop offset="1" stopColor="#10b981" /></linearGradient></defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(100, Math.max(0, pct)) / 100)} /></svg>
      <span className="absolute inset-0 flex items-center justify-center">{children}</span>
    </span>
  );
}

export function Avatar({ src, name, size, className = "" }: { src?: string | null; name?: string | null; size: number; className?: string }) {
  return (
    <span className={`block rounded-full overflow-hidden bg-gradient-to-b from-sky-100 to-blue-200 text-blue-700 font-black flex items-center justify-center ${className}`} style={{ width: size, height: size, fontSize: size * 0.4 }}>
      {src ? <img src={src} alt={name || ""} className="h-full w-full object-cover" /> : (name || "U").trim().charAt(0).toUpperCase()}
    </span>
  );
}

export const Tick = ({ size = 22 }: { size?: number }) => <BadgeCheck size={size} className="text-sky-300 fill-white/20" />;

/** Soft glass heart + ECG that sits behind the hero. Uses the picture when it is installed, otherwise draws one. */
export function HeartArt({ className = "" }: { className?: string }) {
  return (
    <span className={`pointer-events-none ${className}`} aria-hidden>
      <Art src="/images/profile/heart.webp" className="h-full w-full object-contain" fallback={
        <svg viewBox="0 0 200 180" className="h-full w-full opacity-90">
          <defs><linearGradient id="hg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffffff" stopOpacity=".55" /><stop offset="1" stopColor="#ffffff" stopOpacity=".12" /></linearGradient></defs>
          <path d="M100 168C38 120 12 86 12 52 12 28 30 12 54 12c18 0 36 10 46 28C110 22 128 12 146 12c24 0 42 16 42 40 0 34-26 68-88 116z" fill="url(#hg)" stroke="#ffffff" strokeOpacity=".7" strokeWidth="3" />
          <path d="M22 96h46l12-30 18 62 16-44 10 12h54" fill="none" stroke="#a7f3d0" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>} />
    </span>
  );
}

export const Tagline = ({ text, compact = false }: { text: string; compact?: boolean }) => <span className="flex items-center gap-1.5 text-[12.5px] font-semibold text-white/95">{!compact && <Activity size={15} className="shrink-0" />}<span className="truncate">{text}</span><Heart size={14} className="shrink-0" /></span>;

/** Gradient header + body used by the small sub-pages (referrals, security, settings). */
export function SubPage({ title, subtitle, back = "/dashboard/profile", children }: { title: string; subtitle?: string; back?: string; children: ReactNode }) {
  return (
    <div className="-mx-4 -mt-4 sm:mx-auto sm:mt-0 max-w-[520px] pb-3">
      <section className="relative overflow-hidden text-white rounded-b-[30px] sm:rounded-[30px] pb-5 shadow-[0_14px_36px_rgba(30,64,175,0.25)]" style={{ background: HERO }}>
        <span aria-hidden className="absolute -top-14 start-0 h-48 w-80 rounded-full bg-white/10 blur-2xl" />
        <div className="relative flex items-center gap-2 px-3 pt-3">
          <a href={back} aria-label="Back" className="h-11 w-11 shrink-0 rounded-full bg-white/90 text-blue-700 flex items-center justify-center shadow active:scale-95"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="rtl:rotate-180"><path d="m15 18-6-6 6-6" /></svg></a>
          <div className="min-w-0 flex-1 text-center leading-tight"><h1 className="text-[20px] font-black">{title}</h1>{subtitle && <p className="text-[12px] text-blue-50 truncate">{subtitle}</p>}</div>
          <span className="w-11 shrink-0" />
        </div>
      </section>
      <div className="px-3 mt-3 space-y-3">{children}</div>
    </div>
  );
}
