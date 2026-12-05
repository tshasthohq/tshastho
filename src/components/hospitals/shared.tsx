"use client";
import { useCallback, useEffect, useId, useState, type ReactNode } from "react";
import Link from "next/link";
import { Home, Stethoscope, Building2, Pill, Droplet, TestTube, Bell, Search, ChevronDown, Star, Crown, Globe, ShieldCheck, Headset, Flame, HeartPulse, Brain, Bone, Baby, Eye, Ear, Siren, FlaskConical, Scissors, Droplets, Activity, BedDouble, Ambulance, ScanLine, Syringe, Smile, Heart, Ribbon, type LucideIcon } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useNotifications } from "@/hooks/useNotifications";
import { useLanguage } from "@/i18n/LanguageProvider";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { Art } from "@/components/doctors/art";
import { HOSPITAL_TYPE_LABELS } from "@/lib/hospital-constants";

export const typeLabel = (t: string) => HOSPITAL_TYPE_LABELS[t] || t;

/* ---------- icons by name ---------- */
const DEPT: [RegExp, LucideIcon][] = [
  [/cardi|heart/i, HeartPulse], [/neuro|brain|psych/i, Brain], [/ortho|bone|joint|spine/i, Bone], [/pediatr|child|neonat|baby/i, Baby],
  [/gyn|obst|matern|women/i, Heart], [/onco|cancer/i, Ribbon], [/eye|ophthal/i, Eye], [/\bent\b|ear|nose|throat/i, Ear],
  [/dent/i, Smile], [/kidney|nephro|urolog|dialys/i, Droplets], [/emerg|trauma|casualty/i, Siren], [/radiol|imaging|x-?ray|mri|\bct\b/i, ScanLine],
  [/lab|patholog|microbio/i, FlaskConical], [/surg/i, Scissors], [/gastro|liver|hepat|medicine/i, Activity],
];
export const deptIcon = (name: string): LucideIcon => DEPT.find(([r]) => r.test(name))?.[1] || Stethoscope;

const SVC: [RegExp, LucideIcon][] = [
  [/icu|ccu|hdu|critical/i, BedDouble], [/operation|theat|surgery/i, Scissors], [/emerg|trauma/i, Siren], [/pharm/i, Pill],
  [/lab/i, FlaskConical], [/x-?ray|mri|ct |scan|radiol|ultrasound|echo|ecg|endosc/i, ScanLine], [/ambulance/i, Ambulance],
  [/blood|dialys/i, Droplets], [/vaccin|chemo/i, Syringe], [/cabin|ward|room/i, BedDouble], [/matern|deliver|antenatal/i, Baby],
];
export const svcIcon = (name: string): LucideIcon => SVC.find(([r]) => r.test(name))?.[1] || Activity;

/* ---------- saved hospitals (this device only) ---------- */
const KEY = "tsh_saved_hospitals";
const read = (): string[] => { try { const v = JSON.parse(localStorage.getItem(KEY) || "[]"); return Array.isArray(v) ? v.filter((x) => typeof x === "string") : []; } catch { return []; } };
export function useSavedHospitals() {
  const [ids, setIds] = useState<string[]>([]);
  useEffect(() => {
    setIds(read());
    const on = () => setIds(read());
    window.addEventListener("storage", on); window.addEventListener("tsh-saved-h", on);
    return () => { window.removeEventListener("storage", on); window.removeEventListener("tsh-saved-h", on); };
  }, []);
  const toggle = useCallback((id: string) => {
    const cur = read(); const next = cur.includes(id) ? cur.filter((x) => x !== id) : [id, ...cur].slice(0, 200);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
    setIds(next); try { window.dispatchEvent(new Event("tsh-saved-h")); } catch {}
  }, []);
  return { ids, has: (id: string) => ids.includes(id), toggle };
}

/* ---------- picture with a drawn fallback ---------- */
export function BuildingArt({ className = "", wide = false }: { className?: string; wide?: boolean }) {
  const rows = [0, 1, 2, 3, 4];
  const u = "ba" + useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <svg viewBox="0 0 400 220" preserveAspectRatio={wide ? "xMaxYMax meet" : "xMidYMax slice"} className={className} aria-hidden>
      <defs>
        <linearGradient id={`${u}-sky`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#bfe0ff" /><stop offset="1" stopColor="#eaf4ff" /></linearGradient>
        <linearGradient id={`${u}-wall`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#f8fbff" /><stop offset="1" stopColor="#dbeafe" /></linearGradient>
        <linearGradient id={`${u}-glass`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3b82f6" /><stop offset="1" stopColor="#1d4ed8" /></linearGradient>
      </defs>
      <rect width="400" height="220" fill={`url(#${u}-sky)`} />
      <ellipse cx="80" cy="50" rx="46" ry="12" fill="#fff" opacity=".7" /><ellipse cx="320" cy="34" rx="52" ry="12" fill="#fff" opacity=".6" />
      <rect x="60" y="92" width="86" height="128" rx="4" fill={`url(#${u}-wall)`} /><rect x="254" y="100" width="86" height="120" rx="4" fill={`url(#${u}-wall)`} />
      <rect x="130" y="40" width="140" height="180" rx="5" fill={`url(#${u}-wall)`} />
      {rows.map((r) => [0, 1, 2, 3].map((c) => <rect key={`${r}${c}`} x={142 + c * 33} y={58 + r * 30} width="22" height="18" rx="2" fill={`url(#${u}-glass)`} opacity=".9" />))}
      {rows.slice(0, 4).map((r) => [0, 1].map((c) => <g key={`s${r}${c}`}><rect x={70 + c * 38} y={106 + r * 26} width="26" height="14" rx="2" fill={`url(#${u}-glass)`} opacity=".8" /><rect x={264 + c * 38} y={112 + r * 26} width="26" height="14" rx="2" fill={`url(#${u}-glass)`} opacity=".8" /></g>))}
      <rect x="182" y="176" width="36" height="44" rx="3" fill="#1e3a8a" />
      <circle cx="200" cy="26" r="15" fill="#ef4444" /><path d="M200 18v16M192 26h16" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" />
      <rect x="0" y="212" width="400" height="8" fill="#16a34a" opacity=".55" />
    </svg>
  );
}

/** Hospital photo: its own cover, else the shared placeholder picture, else a drawn building. */
export function Cover({ src, fallbackSrc = "/images/hosp/card.webp", className = "", wide = false, children }: { src?: string | null; fallbackSrc?: string; className?: string; wide?: boolean; children?: ReactNode }) {
  return (
    <div className={`${/\babsolute\b/.test(className) ? "" : "relative"} overflow-hidden bg-gradient-to-b from-sky-200 to-sky-50 ${className}`}>
      {src ? <img src={src} alt="" className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
        : <Art src={fallbackSrc} className="absolute inset-0 h-full w-full object-cover" fallback={<BuildingArt wide={wide} className="absolute inset-0 h-full w-full" />} />}
      {children}
    </div>
  );
}

/* ---------- badges on hospital cards ---------- */
export const BADGE_STYLE: Record<string, { cls: string; Icon: LucideIcon }> = {
  "Top Rated": { cls: "bg-emerald-600", Icon: Star },
  "Best Choice": { cls: "bg-emerald-600", Icon: Crown },
  International: { cls: "bg-blue-600", Icon: Globe },
  "24/7 Emergency": { cls: "bg-red-600", Icon: Siren },
  Popular: { cls: "bg-blue-600", Icon: Flame },
  Trusted: { cls: "bg-emerald-600", Icon: ShieldCheck },
};

export function Stars({ value, size = 15 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${value} / 5`}>
      {[1, 2, 3, 4, 5].map((n) => <Star key={n} size={size} className={n <= Math.round(value) ? "text-amber-400 fill-amber-400" : "text-slate-300 fill-slate-100"} />)}
    </span>
  );
}

/* ---------- bottom trust strip (list + details) ---------- */
function Flag() {
  return <svg viewBox="0 0 60 36" className="h-9 w-[58px] rounded-full object-cover" aria-hidden><rect width="60" height="36" fill="#006a4e" /><circle cx="27" cy="18" r="11" fill="#f42a41" /></svg>;
}
export function TrustStrip({ hotline = "" }: { hotline?: string }) {
  const { t } = useLanguage();
  // Edit these four lines to change the strip.
  const items: { icon: ReactNode; a: string; b: string }[] = [
    { icon: <ShieldCheck size={34} className="text-emerald-600" />, a: t("ts.1a", "100% Secure & Trusted"), b: t("ts.1b", "Your data is always safe with us") },
    { icon: <Headset size={34} className="text-blue-600" />, a: t("ts.2a", "24/7 Support"), b: hotline ? `${t("ts.2c", "Call")} ${hotline}` : t("ts.2b", "We are here to help you anytime") },
    { icon: <Flag />, a: t("ts.3a", "Proudly Bangladeshi"), b: t("ts.3b", "Committed to a healthier Bangladesh") },
    { icon: <Building2 size={34} className="text-amber-500" />, a: t("ts.4a", "Verified Hospitals"), b: t("ts.4b", "Only approved hospitals are listed") },
  ];
  return (
    <section className="rounded-[24px] bg-white/85 border border-white shadow-sm px-4 py-4 grid grid-cols-2 gap-y-4 min-[960px]:grid-cols-4 min-[960px]:divide-x divide-slate-200 rtl:divide-x-reverse">
      {items.map((x) => (
        <div key={x.a} className="flex items-center justify-center gap-3 px-3 min-w-0">{x.icon}<span className="leading-tight min-w-0"><b className="block text-slate-900 text-[14.5px]">{x.a}</b><span className="text-[12.5px] text-slate-600">{x.b}</span></span></div>
      ))}
    </section>
  );
}

/* ---------- desktop top bar ---------- */
function Bell2() {
  const { unread } = useNotifications({ sound: false });
  return (
    <Link href="/dashboard/notifications" aria-label="Notifications" className="relative h-11 w-11 rounded-full bg-white shadow-sm border border-slate-100 flex items-center justify-center text-blue-700 hover:bg-blue-50">
      <Bell size={21} />
      {unread > 0 && <span className="absolute -top-1 -end-1 min-w-[19px] h-[19px] px-1 rounded-full bg-red-500 text-white text-[11px] font-bold flex items-center justify-center ring-2 ring-white">{unread > 99 ? "99+" : unread}</span>}
    </Link>
  );
}

export function HospitalNav({ active = "hospitals", onSearch }: { active?: "hospitals" | "none"; onSearch?: () => void }) {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [more, setMore] = useState(false);
  const link = "h-11 px-4 rounded-full flex items-center gap-2 text-[14.5px] font-semibold text-slate-700 hover:bg-white/70 whitespace-nowrap";
  const moreItems: [string, string][] = [["/blood-bank", t("w.Blood Bank", "Blood Bank")], ["/ambulance", t("nav.ambulance", "Ambulance")], ["/home-care", t("nav.homeCare", "Home Care")], ["/vaccination", t("nav.vaccination", "Vaccination")], ["/insurance", t("nav.insurance", "Insurance")], ["/faq", t("nav.faq", "FAQ")]];
  return (
    <header className="sticky top-0 z-50 bg-white/85 backdrop-blur-md border-b border-slate-200/60">
      <div className="max-w-[1680px] mx-auto px-6 xl:px-8 h-[76px] flex items-center gap-4">
        <Link href="/" className="shrink-0"><img src="/logo.png" alt="Tshastho" className="h-11 w-auto object-contain" /></Link>
        <nav className="flex-1 flex items-center justify-center gap-1">
          <Link href="/" className={link}><Home size={18} className="text-blue-600" />{t("nav.home", "Home")}</Link>
          <Link href="/doctors" className={link}><Stethoscope size={18} className="text-blue-600" />{t("w.Doctors", "Doctors")}</Link>
          <Link href="/hospitals" aria-current={active === "hospitals" ? "page" : undefined} className={active === "hospitals" ? "h-11 px-5 rounded-full flex items-center gap-2 text-[14.5px] font-bold text-white bg-gradient-to-r from-blue-700 to-blue-500 shadow-md shadow-blue-600/30" : link}><Building2 size={18} className={active === "hospitals" ? "" : "text-blue-600"} />{t("w.Hospitals", "Hospitals")}</Link>
          <Link href="/diagnostics" className={link}><TestTube size={18} className="text-blue-600" />{t("w.Diagnostics", "Diagnostics")}</Link>
          <Link href="/medicines" className={link}><Pill size={18} className="text-blue-600" />{t("w.Pharmacy", "Pharmacy")}</Link>
          <div className="relative" onMouseLeave={() => setMore(false)}>
            <button type="button" onClick={() => setMore((v) => !v)} aria-expanded={more} aria-haspopup="menu" className={link}>{t("nav.more", "More")}<ChevronDown size={16} className={`text-slate-500 transition ${more ? "rotate-180" : ""}`} /></button>
            {more && (
              <div role="menu" className="absolute start-0 top-full pt-2 z-50"><div className="w-48 rounded-2xl bg-white border border-slate-100 shadow-xl p-1.5">
                {moreItems.map(([h, l]) => <Link key={h} href={h} role="menuitem" onClick={() => setMore(false)} className="block px-3.5 py-2.5 rounded-xl text-[14px] font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-700">{l}</Link>)}
              </div></div>
            )}
          </div>
        </nav>
        <div className="shrink-0 flex items-center gap-2.5">
          <LanguageSwitcher />
          {onSearch && <button type="button" onClick={onSearch} aria-label={t("hp.searchShort", "Search")} className="h-11 w-11 rounded-full bg-white shadow-sm border border-slate-100 flex items-center justify-center text-blue-700 hover:bg-blue-50"><Search size={21} /></button>}
          {user ? (<>
            <Bell2 />
            <Link href="/dashboard" className="h-11 pe-3 ps-1.5 rounded-full bg-white border border-slate-100 shadow-sm flex items-center gap-2 text-sm font-bold text-slate-800">
              <span className="h-8 w-8 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center overflow-hidden">{user.avatarUrl ? <img src={user.avatarUrl} alt="" className="h-full w-full object-cover" /> : (user.name || "U").charAt(0).toUpperCase()}</span>
              <ChevronDown size={16} className="text-slate-500" />
            </Link>
          </>) : (<>
            <Link href="/login" className="h-11 px-4 rounded-full flex items-center text-sm font-bold text-slate-700 hover:bg-white/70">{t("nav.login", "Login")}</Link>
            <Link href="/register" className="h-11 px-6 rounded-full flex items-center text-sm font-bold text-white bg-blue-600 shadow-md shadow-blue-600/25 hover:bg-blue-700">{t("nav.signup", "Sign up")}</Link>
          </>)}
        </div>
      </div>
    </header>
  );
}
