"use client";
import { useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, MapPin, ChevronDown, ChevronLeft, ChevronRight, ShieldCheck, BadgeCheck, Star, Clock, Phone, ArrowRight, FlaskConical, Filter, Home, Siren, LayoutGrid, Trophy, Flame, Headset, Zap, FileText, CalendarCheck, Building2, Check, X, Users, Map as MapIcon, LocateFixed, Globe, Loader2, Award, HeartPulse } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";
import { Art } from "@/components/doctors/art";
import type { DiagCard } from "@/lib/diagnostic-view";
import DiagNav from "./DiagNav";
import DesktopScale from "./DesktopScale";
import MobileList from "./DiagnosticsMobile";
import { LabArt, CenterArt } from "./art";

export type DiagListProps = {
  items: DiagCard[]; total: number; page: number; pages: number;
  q: string; city: string; cats: string[]; minRating: number; maxPrice: number; minPrice: number; home: boolean; open: boolean; flag: string; sort: string;
  opts: { cities: string[]; cats: string[]; priceMax: number; centers: number; tests: number; homeCenters: number };
  hotline: string; near: string;
};

const money = (n: number) => "৳" + Math.round(n).toLocaleString("en-US");
const panel = "rounded-[22px] bg-white border border-slate-100 shadow-[0_8px_30px_rgba(30,64,175,0.08)]";
const BADGE: Record<string, string> = { "Top Rated": "bg-emerald-100 text-emerald-700", Trusted: "bg-emerald-100 text-emerald-700", Popular: "bg-blue-100 text-blue-700" };
const to12 = (s: string | null) => { const m = /^(\d{1,2}):(\d{2})/.exec(s || ""); if (!m || /am|pm/i.test(s || "")) return s || ""; const h = +m[1]; return `${h % 12 || 12}:${m[2]} ${h >= 12 ? "PM" : "AM"}`; };
export const hours = (c: { open24: boolean; openTime: string | null; closeTime: string | null }) => (c.open24 ? "24 hours" : c.openTime && c.closeTime ? `${to12(c.openTime)} – ${to12(c.closeTime)}` : "");
export const mapsUrl = (q: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;

export default function DiagnosticsList(p: DiagListProps) {
  return (
    <>
      <div className="hidden min-[900px]:block"><DesktopList {...p} /></div>
      <div className="min-[900px]:hidden"><MobileList {...p} /></div>
    </>
  );
}

function DesktopList(p: DiagListProps) {
  const { t } = useLanguage();
  const form = useRef<HTMLFormElement | null>(null);
  const router = useRouter();
  const [locating, setLocating] = useState(false);
  const [locErr, setLocErr] = useState("");
  const [price, setPrice] = useState(p.maxPrice || p.opts.priceMax);
  const [lo, setLo] = useState(p.minPrice || 0);
  const ceil = p.opts.priceMax;

  const href = (page: number, over: Record<string, string | null> = {}) => {
    const base: Record<string, string> = { q: p.q, city: p.city, rating: p.minRating ? String(p.minRating) : "", price: p.maxPrice ? String(p.maxPrice) : "", pmin: p.minPrice ? String(p.minPrice) : "", home: p.home ? "1" : "", open: p.open ? "1" : "", flag: p.flag, near: p.near, sort: p.sort === "popular" || (p.near && p.sort === "nearest") ? "" : p.sort };
    const u = new URLSearchParams();
    Object.entries({ ...base, ...over }).forEach(([k, v]) => { if (v) u.set(k, v); });
    p.cats.forEach((c) => u.append("cat", c));
    if (page > 1) u.set("page", String(page));
    const s = u.toString();
    return "/diagnostics" + (s ? "?" + s : "");
  };
  const nFilters = (p.city ? 1 : 0) + p.cats.length + (p.minRating ? 1 : 0) + (p.maxPrice ? 1 : 0) + (p.minPrice ? 1 : 0) + (p.home ? 1 : 0) + (p.open ? 1 : 0);
  const field = "w-full h-12 bg-transparent text-[14.5px] text-slate-800 placeholder:text-slate-500 focus:outline-none";
  const sortLabel: Record<string, string> = { popular: t("dg.sPop", "Most Popular"), rating: t("dg.sRate", "Top Rated"), tests: t("dg.sTests", "Most Tests"), price: t("dg.sPrice", "Lowest Price"), name: t("dg.sName", "Name (A–Z)"), ...(p.near ? { nearest: t("dg.sNear", "Nearest First") } : {}) };
  const findNear = () => {
    setLocErr("");
    if (!navigator.geolocation) return setLocErr(t("dg.noGeo", "This browser cannot share location"));
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => { const v = `${pos.coords.latitude.toFixed(4)},${pos.coords.longitude.toFixed(4)}`; router.push(href(1, { near: v, sort: null, flag: p.flag === "intl" ? "intl" : p.flag })); },
      () => { setLocating(false); setLocErr(t("dg.geoDenied", "Location permission is needed for Near Me")); },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 });
  };
  const chips: [string, string, boolean, ReactNode][] = [
    [`${t("dg.all", "All Centers")}${!p.flag && !p.near && nFilters === 0 && !p.q ? ` (${p.opts.centers})` : ""}`, href(1, { flag: null, near: null, sort: null }), !p.flag && !p.near, <LayoutGrid key="a" size={17} />],
    [t("dg.top", "Top Rated"), href(1, { flag: p.flag === "top" ? null : "top" }), p.flag === "top", <Star key="b" size={17} className="fill-current" />],
    [t("dg.near", "Near Me"), p.near ? href(1, { near: null, sort: null }) : "#near", !!p.near, locating ? <Loader2 key="f" size={17} className="animate-spin" /> : <LocateFixed key="f" size={17} />],
    [t("dg.h24", "24/7 Service"), href(1, { flag: p.flag === "24x7" ? null : "24x7" }), p.flag === "24x7", <Clock key="d" size={17} />],
    [t("dg.intl", "International"), href(1, { flag: p.flag === "intl" ? null : "intl" }), p.flag === "intl", <Globe key="g" size={17} />],
  ];

  return (
    <DesktopScale>
    <div className="min-h-screen" style={{ background: "linear-gradient(180deg,#dbeafe 0%,#eff6ff 30%,#f8fafc 100%)" }}>
      <DiagNav />
      <form ref={form} method="GET" action="/diagnostics">
        {/* ---------- hero ---------- */}
        <section className="relative overflow-hidden bg-gradient-to-r from-sky-50 via-blue-50 to-sky-100">
          <div className="absolute inset-y-0 end-0 w-[62%] hidden @min-[900px]:block" style={{ WebkitMaskImage: "linear-gradient(to right,transparent,#000 30%)", maskImage: "linear-gradient(to right,transparent,#000 30%)" }}>
            <Art src="/images/diag/hero.webp" className="h-full w-full object-cover object-center" fallback={<div className="h-full w-full flex items-center justify-center"><LabArt className="h-[88%] w-auto" /></div>} />
          </div>
          <div className="absolute end-6 top-9 hidden @min-[1380px]:block z-[5] text-end -rotate-6 pointer-events-none"><p className="font-serif italic text-[34px] leading-[1.05] text-blue-800 [text-shadow:0_0_14px_#fff,0_0_6px_#fff]">{t("dd.slogan1", "Your Health")}<br />{t("dd.slogan2", "Our Priority")}</p></div>
          <div className="relative z-10 max-w-[1680px] mx-auto px-6 @min-[1280px]:px-8 pt-9 pb-[84px]">
            <span className="inline-flex items-center h-8 px-4 rounded-full bg-emerald-500 text-white text-[13px] font-bold">{t("dg.badge", "Trusted Healthcare Network in Bangladesh")}</span>
            <h1 className="mt-3 text-[44px] @min-[1280px]:text-[52px] leading-[1.05] font-black text-slate-900">{t("dg.h1a", "Find the Best")}<br /><span className="text-emerald-500">{t("dg.h1b", "Diagnostic Centers")}</span></h1>
            <p className="mt-3 text-[18px] font-semibold text-slate-800">{t("dg.sub", "Book tests online. Get reports digitally.")}</p>
            <div className="mt-5 flex flex-wrap items-center gap-x-7 gap-y-3">
              {([[ShieldCheck, t("dg.t1a", "100% Verified"), t("dg.t1b", "Centers")], [CalendarCheck, t("dg.t2a", "Online Booking"), t("dg.t2b", "Pick test, date, time")], [FileText, t("dg.t3a", "Digital Reports"), t("dg.t3b", "Patient portal")]] as [typeof Home, string, string][]).map(([I, a, b]) => (
                <span key={a} className="flex items-center gap-2.5 pe-7 @min-[900px]:border-e border-slate-300/70 last:border-0 last:pe-0"><I size={34} className="text-blue-700 shrink-0" /><span className="leading-tight"><b className="block text-[14.5px] text-slate-900">{a}</b><span className="text-[13px] text-slate-600">{b}</span></span></span>))}
            </div>
          </div>
        </section>

        <div className="relative z-20 max-w-[1680px] mx-auto px-6 @min-[1280px]:px-8 -mt-[44px]">
          <div className="rounded-[26px] bg-white border border-white shadow-[0_14px_40px_rgba(30,64,175,0.18)] p-2.5 flex flex-wrap items-center gap-2 max-w-[1100px]">
            <label className="flex items-center gap-3 ps-4 flex-1 min-w-[220px]"><Search size={21} className="text-blue-700 shrink-0" /><input name="q" defaultValue={p.q} placeholder={t("dg.ph", "Search diagnostic center, test or location...")} enterKeyHint="search" className={field} /></label>
            <label className="relative flex items-center gap-2 px-4 h-12 border-s border-slate-200 min-w-[190px]"><MapPin size={19} className="text-blue-700 shrink-0" /><span className="flex-1 truncate text-[14px] font-bold text-slate-800">{p.city || t("dg.allBd", "All Bangladesh")}</span><ChevronDown size={16} className="text-slate-600" />
              <select name="city" defaultValue={p.city} aria-label={t("dg.loc", "Location")} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"><option value="">{t("dg.allBd", "All Bangladesh")}</option>{p.opts.cities.map((c) => <option key={c}>{c}</option>)}</select></label>
            <label className="relative flex items-center gap-2 px-4 h-12 border-s border-slate-200 min-w-[220px]"><ShieldCheck size={19} className="text-blue-700 shrink-0" /><span className="flex-1 truncate text-[14px] font-bold text-slate-800">{p.cats[0] || t("dg.allCats", "All Test Categories")}</span><ChevronDown size={16} className="text-slate-600" />
              <select name="cat" defaultValue={p.cats[0] || ""} aria-label={t("dg.cat", "Test Category")} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"><option value="">{t("dg.allCats", "All Test Categories")}</option>{p.opts.cats.map((c) => <option key={c}>{c}</option>)}</select></label>
            <button type="submit" className="h-12 px-8 rounded-full bg-gradient-to-r from-blue-800 to-blue-600 text-white font-extrabold text-[15px] flex items-center gap-2 shadow-lg shadow-blue-700/30 hover:opacity-95"><Search size={18} />{t("dg.search", "Search")}</button>
          </div>
        </div>

        {/* ---------- body ---------- */}
        <div className="max-w-[1680px] mx-auto px-6 @min-[1280px]:px-8 mt-6 grid gap-x-5 gap-y-4 grid-cols-1 @min-[1024px]:grid-cols-[280px_minmax(0,1fr)] @min-[1380px]:grid-cols-[272px_minmax(0,1fr)_262px] items-start">
          {/* filters */}
          <aside className={`${panel} p-5 @min-[1024px]:sticky @min-[1024px]:top-[92px] @min-[1024px]:row-span-2 @min-[1024px]:row-start-1`}>
            <div className="flex items-center justify-between"><h2 className="flex items-center gap-2 text-[19px] font-black text-slate-900"><Filter size={20} className="text-emerald-600" />{t("dg.filter", "Filter Results")}</h2>
              <Link href="/diagnostics" className="text-[13.5px] font-bold text-blue-700 underline">{t("dg.clear", "Clear All")}</Link></div>

            <p className="mt-5 flex items-center gap-2 text-[15px] font-extrabold text-slate-900"><MapPin size={17} className="text-blue-700" />{t("dg.loc", "Location")}</p>
            <label className="relative mt-2 flex items-center h-11 px-4 rounded-full border border-blue-100 bg-sky-50/70"><span className="flex-1 truncate text-[14px] font-semibold text-slate-800">{p.city || t("dg.allDist", "All Districts")}</span><ChevronDown size={16} />
              <select name="city" defaultValue={p.city} aria-label={t("dg.loc", "Location")} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"><option value="">{t("dg.allDist", "All Districts")}</option>{p.opts.cities.map((c) => <option key={c}>{c}</option>)}</select></label>

            {p.opts.cats.length > 0 && <>
              <p className="mt-5 flex items-center gap-2 text-[15px] font-extrabold text-slate-900"><FlaskConical size={17} className="text-blue-700" />{t("dg.cat", "Test Category")}</p>
              <div className="mt-2 space-y-1.5">{p.opts.cats.slice(0, 8).map((c) => (
                <label key={c} className="flex items-center gap-2.5 text-[14px] text-slate-700 cursor-pointer"><input type="checkbox" name="cat" value={c} defaultChecked={p.cats.includes(c)} className="h-[17px] w-[17px] rounded border-slate-300 accent-blue-600" />{c}</label>))}</div></>}

            <p className="mt-5 flex items-center gap-2 text-[15px] font-extrabold text-slate-900"><Star size={17} className="text-blue-700 fill-blue-700" />{t("dg.rating", "Rating")}</p>
            <div className="mt-2 space-y-1.5">{[[4.5, "4.5 & Above"], [4, "4.0 & Above"], [3.5, "3.5 & Above"]].map(([v, l]) => (
              <label key={v} className="flex items-center gap-2.5 text-[14px] text-slate-700 cursor-pointer"><input type="radio" name="rating" value={String(v)} defaultChecked={p.minRating === v} className="h-[17px] w-[17px] accent-blue-600" />{l}</label>))}
              {p.minRating > 0 && <label className="flex items-center gap-2.5 text-[13px] text-slate-500 cursor-pointer"><input type="radio" name="rating" value="" className="h-4 w-4" />{t("dg.anyRating", "Any rating")}</label>}</div>

            <p className="mt-5 flex items-center gap-2 text-[15px] font-extrabold text-slate-900"><Home size={17} className="text-blue-700" />{t("dg.svc", "Services")}</p>
            <div className="mt-2 space-y-1.5">
              <label className="flex items-center gap-2.5 text-[14px] text-slate-700 cursor-pointer"><input type="checkbox" name="home" value="1" defaultChecked={p.home || p.flag === "home"} className="h-[17px] w-[17px] rounded border-slate-300 accent-blue-600" />{t("dg.home", "Home Collection")}</label>
              <label className="flex items-center gap-2.5 text-[14px] text-slate-700 cursor-pointer"><input type="checkbox" name="open" value="1" defaultChecked={p.open || p.flag === "open"} className="h-[17px] w-[17px] rounded border-slate-300 accent-blue-600" />{t("dg.openNow", "Open Now")}</label>
            </div>

            {ceil > 0 && <>
              <p className="mt-5 flex items-center gap-2 text-[15px] font-extrabold text-slate-900"><span className="text-blue-700 font-black">৳</span>{t("dg.price", "Price Range")}</p>
              <p className="mt-1 text-[12.5px] text-slate-500">{t("dg.priceHint", "Centers whose tests start within this range")}</p>
              <div className="relative mt-4 h-6">
                <span className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-1.5 rounded-full bg-blue-100" />
                <span className="absolute top-1/2 -translate-y-1/2 h-1.5 rounded-full bg-blue-600" style={{ insetInlineStart: `${(lo / ceil) * 100}%`, insetInlineEnd: `${100 - (price / ceil) * 100}%` }} />
                {([["pmin", lo, (v: number) => setLo(Math.min(v, price - 100))], ["price", price, (v: number) => setPrice(Math.max(v, lo + 100))]] as [string, number, (v: number) => void][]).map(([n, v, f]) => (
                  <input key={n} type="range" name={n} min={0} max={ceil} step={100} value={v} onChange={(e) => f(Number(e.target.value))} aria-label={n === "pmin" ? t("dg.priceMin", "Minimum price") : t("dg.priceMax", "Maximum price")}
                    className="absolute inset-0 w-full h-6 appearance-none bg-transparent pointer-events-none [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-blue-600 [&::-webkit-slider-thumb]:shadow [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-white [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-blue-600" />))}
              </div>
              <div className="mt-1 flex justify-between text-[13px] font-bold text-slate-700"><span>{money(lo)}</span><span>{price >= ceil ? `${money(ceil)}+` : money(price)}</span></div></>}

            <button type="submit" className="mt-6 w-full h-12 rounded-full bg-gradient-to-r from-emerald-700 to-teal-500 text-white font-extrabold text-[15px] flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/25"><Filter size={17} />{t("dg.apply", "Apply Filters")}</button>
          </aside>

          {/* chips + sort */}
          <div className="@min-[1024px]:col-start-2 @min-[1380px]:col-span-2 @min-[1024px]:row-start-1 flex flex-wrap items-center gap-2.5">
            {chips.map(([l, h, on, I], i) => h === "#near" ? (
              <button key={i} type="button" onClick={findNear} disabled={locating} className="h-11 px-[18px] rounded-full flex items-center gap-2 text-[14.5px] font-bold border bg-white border-blue-100 text-slate-800 hover:bg-blue-50 disabled:opacity-70"><span className="text-blue-700">{I}</span>{l}</button>
            ) : (
              <Link key={i} href={h} aria-current={on ? "true" : undefined} className={`h-11 px-[18px] rounded-full flex items-center gap-2 text-[14.5px] font-bold border transition ${on ? "bg-blue-700 border-blue-700 text-white shadow-md shadow-blue-700/25" : "bg-white border-blue-100 text-slate-800 hover:bg-blue-50"}`}><span className={on ? "" : "text-blue-700"}>{I}</span>{l}</Link>))}
            <label className="ms-auto flex items-center gap-2 text-[13.5px] font-bold text-slate-700">{t("dg.sort", "Sort By:")}
              <span className="relative h-10 ps-4 pe-3 rounded-full bg-white border border-slate-200 flex items-center gap-2 text-slate-900">{sortLabel[p.sort] || sortLabel.popular}<ChevronDown size={15} />
                <select name="sort" defaultValue={p.sort} onChange={() => form.current?.requestSubmit()} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer">{Object.entries(sortLabel).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></span></label>
          </div>

          {/* list */}
          <main className="min-w-0 @min-[1024px]:col-start-2 @min-[1024px]:row-start-2">
            {p.flag && <input type="hidden" name="flag" value={p.flag} />}
            {p.near && <input type="hidden" name="near" value={p.near} />}
            {locErr && <p role="alert" className="mt-2 text-[13px] font-semibold text-rose-600">{locErr}</p>}

            <p className="mt-4 text-[14px] text-slate-600">{p.total === 0 ? "" : `${t("dg.showing", "Showing")} ${(p.page - 1) * 6 + 1}–${(p.page - 1) * 6 + p.items.length} ${t("dg.of", "of")} ${p.total} ${t("dg.centers", "centers")}`}</p>

            <div className="mt-3 space-y-4">
              {p.items.length === 0 ? (
                <div className={`${panel} p-12 text-center`}><FlaskConical size={44} className="mx-auto text-blue-300" /><p className="mt-3 text-[17px] font-bold text-slate-800">{t("dg.none", "No diagnostic centers found")}</p><p className="mt-1 text-sm text-slate-500">{t("dg.noneSub", "Try a different search or clear the filters.")}</p><Link href="/diagnostics" className="mt-4 inline-flex h-11 px-6 items-center rounded-full bg-blue-600 text-white font-bold">{t("dg.clear", "Clear All")}</Link></div>
              ) : p.items.map((c) => <Card key={c.id} c={c} />)}
            </div>
          </main>

          {/* rail */}
          <aside className="space-y-4 @min-[1380px]:col-start-3 @min-[1380px]:row-start-2 @min-[1380px]:sticky @min-[1380px]:top-[92px] grid gap-4 @min-[1024px]:@max-[1379px]:grid-cols-3 @min-[1024px]:@max-[1379px]:col-span-2 @max-[1023px]:grid-cols-1 @min-[1380px]:block @min-[1380px]:space-y-4">
            <section className="rounded-[22px] bg-gradient-to-br from-blue-900 via-blue-800 to-teal-700 text-white p-5 flex gap-4 items-center shadow-[0_14px_34px_rgba(30,64,175,0.28)]">
              <ShieldCheck size={62} className="shrink-0 text-emerald-300" />
              <div><h3 className="text-[17px] font-black leading-tight">{t("dg.r1", "Trusted & Verified Diagnostic Centers")}</h3><p className="mt-1.5 text-[12.5px] text-blue-100 leading-snug">{t("dg.r1b", "Only centers approved by Tshastho are listed.")}</p><a href="#why" className="mt-3 inline-flex h-9 px-4 rounded-full bg-white text-blue-800 text-[13px] font-extrabold items-center gap-1.5">{t("dg.learn", "Learn More")}<ArrowRight size={14} /></a></div>
            </section>
            <section id="why" className={`${panel} p-5 scroll-mt-28`}>
              <h3 className="text-[18px] font-black text-blue-950">{t("dg.why", "Why Choose Tshastho?")}</h3>
              <ul className="mt-3 space-y-2.5">{[t("dg.w1", "Verified & approved centers"), t("dg.w2", "Transparent test prices"), t("dg.w3", "Book online, pick your time"), t("dg.w4", "Reports in your patient portal"), ...(p.opts.homeCenters > 0 ? [t("dg.w5", "Home sample collection")] : [])].map((x) => (
                <li key={x} className="flex items-center gap-2.5 text-[13.5px] text-slate-700"><span className="h-5 w-5 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0"><Check size={13} strokeWidth={3.5} /></span>{x}</li>))}</ul>
            </section>
            <section className={`${panel} p-5 relative overflow-hidden min-h-[150px]`}>
              <h3 className="text-[19px] font-black text-blue-950">{t("dg.help", "Need Help?")}</h3>
              <p className="mt-1 text-[13px] text-slate-600 max-w-[130px] leading-snug">{t("dg.helpSub", "Our support team is here to help you")}</p>
              <Link href={p.hotline ? `tel:${p.hotline}` : "/contact"} className="mt-4 inline-flex h-11 px-5 rounded-full bg-blue-700 text-white font-bold text-[14px] items-center gap-2 relative z-10">{t("dg.contact", "Contact Us")}<ArrowRight size={16} /></Link>
              <span className="absolute bottom-0 end-0 h-[130px] w-[130px] pointer-events-none"><Art src="/images/hosp/support.webp" className="h-full w-full object-contain object-bottom" fallback={<Headset size={64} className="absolute bottom-4 end-4 text-blue-200" />} /></span>
            </section>
          </aside>
        </div>
      </form>

      {/* bottom bar: coverage + pagination + tagline */}
      <div className="max-w-[1680px] mx-auto px-6 @min-[1280px]:px-8 mt-8 pb-10">
        <section className="rounded-[26px] bg-white/90 border border-white shadow-sm overflow-hidden grid grid-cols-1 @min-[1100px]:grid-cols-[minmax(0,1.55fr)_auto_minmax(0,0.8fr)] items-stretch">
          <div className="px-6 py-5 grid grid-cols-1 @min-[700px]:grid-cols-3 gap-4 @min-[700px]:divide-x divide-slate-200 items-center">
            {([[MapIcon, t("dg.b1a", "Nationwide Coverage"), `${p.opts.cities.length} ${p.opts.cities.length === 1 ? t("dg.city", "city") : t("dg.cities", "cities")} ${t("dg.covered", "covered")}`, "text-blue-700"], [Users, `${p.opts.centers} ${t("dg.b2a", "Verified Centers")}`, `${p.opts.tests.toLocaleString("en")} ${t("dg.b2b", "tests available online")}`, "text-blue-600"], [Zap, t("dg.b3a", "Fast & Easy Booking"), t("dg.b3b", "Test, date and time in minutes"), "text-blue-700"]] as [typeof Home, string, string, string][]).map(([I, a, b, c]) => (
              <div key={a} className="flex items-center gap-3 @min-[700px]:ps-4 first:ps-0"><I size={34} className={`${c} shrink-0`} /><span className="leading-tight min-w-0"><b className="block text-[14px] text-slate-900">{a}</b><span className="text-[12.5px] text-slate-600">{b}</span></span></div>))}
          </div>
          <div className="flex items-center justify-center px-4 pb-4 @min-[1100px]:pb-0">{p.pages > 1 && <Pager page={p.page} pages={p.pages} href={href} />}</div>
          <div className="relative px-6 py-5 bg-gradient-to-r from-emerald-500/0 via-teal-500 to-blue-700 text-white flex items-center justify-end gap-3 text-end">
            <span className="leading-tight font-black text-[16px]">{t("dg.tag1", "Better Diagnostics.")}<br />{t("dg.tag2", "A Healthier Bangladesh.")}</span><HeartPulse size={34} className="shrink-0" />
          </div>
        </section>
      </div>
    </div>
    </DesktopScale>
  );
}

function Card({ c }: { c: DiagCard }) {
  const { t } = useLanguage();
  const hrs = hours(c);
  return (
    <article className={`relative ${panel} p-3.5 grid gap-4 grid-cols-1 @min-[700px]:grid-cols-[200px_minmax(0,1fr)] @min-[1180px]:grid-cols-[200px_minmax(0,1fr)_206px]`}>
      <Link href={`/diagnostics/${c.id}`} aria-label={c.name} className="absolute inset-0 z-[1] rounded-[22px]" />
      <div className="relative h-[170px] @min-[700px]:h-auto @min-[700px]:min-h-[170px] rounded-2xl overflow-hidden bg-gradient-to-b from-sky-200 to-sky-50">
        {c.cover ? <img src={c.cover} alt="" className="absolute inset-0 h-full w-full object-cover" loading="lazy" /> : <Art src="/images/diag/card.webp" className="absolute inset-0 h-full w-full object-cover" fallback={<CenterArt className="absolute inset-0 h-full w-full" />} />}
        {c.logo && <span className="absolute bottom-2.5 end-2.5 flex h-14 w-14 items-center justify-center overflow-hidden rounded-2xl border-2 border-white bg-white shadow-lg"><img src={c.logo} alt={c.name} className="h-full w-full object-contain p-1" loading="lazy" /></span>}
        <span className="absolute top-2.5 start-2.5 inline-flex items-center gap-1.5 h-7 ps-1.5 pe-3 rounded-full bg-emerald-600 text-white text-[12px] font-extrabold shadow"><Check size={14} strokeWidth={3.5} />{t("dg.verified", "Verified")}</span>
        {c.distanceKm != null && <span className="absolute bottom-2.5 start-2.5 inline-flex items-center gap-1.5 h-7 px-3 rounded-full bg-black/55 backdrop-blur text-white text-[12.5px] font-bold"><MapPin size={13} />{c.distanceKm} km</span>}
      </div>
      <div className="min-w-0 py-1">
        <h2 className="flex items-start gap-2 text-[22px] leading-tight font-black text-blue-950"><span className="line-clamp-2">{c.name}</span><BadgeCheck size={21} className="text-blue-600 shrink-0 mt-0.5" /></h2>
        <p className="mt-1.5 flex items-center gap-2 flex-wrap text-[14px]">
          {c.reviews > 0 ? <><Star size={17} className="text-amber-400 fill-amber-400" /><b className="text-[16px] text-slate-900">{c.rating.toFixed(1)}</b><span className="text-slate-600">({c.reviews.toLocaleString("en")} {t("hp.reviews", "reviews")})</span></> : <span className="text-slate-500">{t("hp.noReviews", "No reviews yet")}</span>}
          {c.international && <span className="inline-flex items-center gap-1 h-6 px-2.5 rounded-full text-[12px] font-extrabold bg-indigo-100 text-indigo-700"><Globe size={12} />{t("dg.intl", "International")}</span>}
          {c.badge && <span className={`inline-flex items-center gap-1 h-6 px-2.5 rounded-full text-[12px] font-extrabold ${BADGE[c.badge] || "bg-blue-100 text-blue-700"}`}>{c.badge === "Top Rated" ? <Trophy size={12} /> : c.badge === "Popular" ? <Flame size={12} /> : <ShieldCheck size={12} />}{c.badge}</span>}
        </p>
        <p className="mt-1.5 flex items-center gap-1.5 text-[14px] text-slate-700"><MapPin size={16} className="text-blue-600 shrink-0" /><span className="truncate">{c.address}</span></p>
        {c.certs.length > 0 && <p className="mt-1.5 flex flex-wrap gap-1.5">{c.certs.slice(0, 3).map((x) => <span key={x} className="inline-flex items-center gap-1 h-6 px-2.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[11.5px] font-bold"><Award size={12} />{x}</span>)}</p>}
        <p className="mt-2 text-[14px] leading-snug text-slate-700 line-clamp-2">{c.blurb}</p>
        {(c.cats.length > 0 || c.tests > 0) && <div className="mt-2.5 flex flex-wrap gap-1.5">
          {c.cats.slice(0, 4).map((x) => <span key={x} className="h-7 px-3 rounded-full bg-blue-50 border border-blue-100 text-blue-800 text-[12px] font-semibold flex items-center">{x}</span>)}
          {c.cats.length > 4 && <span className="h-7 px-3 rounded-full bg-white border border-blue-100 text-blue-800 text-[12px] font-semibold flex items-center">+{c.cats.length - 4}</span>}
          {c.cats.length === 0 && <span className="h-7 px-3 rounded-full bg-blue-50 border border-blue-100 text-blue-800 text-[12px] font-semibold flex items-center">{c.tests} {t("dg.testsShort", "tests")}</span>}
        </div>}
        <p className="mt-2 flex flex-wrap gap-x-4 text-[12.5px] text-slate-500">
          {c.fromPrice != null && <span>{t("dg.from", "Tests from")} <b className="text-slate-800">{money(c.fromPrice)}</b></span>}
          {c.fastest != null && <span>{t("dg.fast", "Fastest report")} <b className="text-slate-800">{c.fastest}h</b></span>}
          {c.homeCollection && <span className="text-emerald-700 font-semibold">{t("dg.homeColl", "Home collection")}</span>}
        </p>
      </div>
      <div className="relative z-[2] flex @min-[1180px]:flex-col @min-[1180px]:items-stretch @min-[1180px]:border-s border-slate-200 @min-[1180px]:ps-4 @min-[1180px]:py-1 flex-wrap items-center gap-2.5 @min-[700px]:col-span-2 @min-[1180px]:col-span-1">
        <div className="flex-1 min-w-[170px] space-y-1.5 @min-[1180px]:flex-none">
          <p className={`flex items-center gap-2 font-extrabold text-[14.5px] ${c.isOpen ? "text-emerald-700" : "text-rose-600"}`}><Clock size={18} />{c.isOpen ? t("dg.openNow", "Open Now") : t("dg.closed", "Closed")}</p>
          {hrs && <p className="ps-7 -mt-1 text-[12.5px] text-slate-600">({hrs})</p>}
          {c.phone && <a href={`tel:${c.phone}`} className="flex items-center gap-2 text-[13.5px] text-slate-700 hover:text-blue-700"><Phone size={16} className="text-blue-600" />{c.phone}</a>}
          <a href={c.lat != null && c.lng != null ? `https://www.google.com/maps/search/?api=1&query=${c.lat},${c.lng}` : mapsUrl(c.name + " " + c.address)} target="_blank" rel="noopener noreferrer" className="relative z-[2] flex items-center gap-2 text-[13.5px] text-slate-700 hover:text-blue-700"><MapPin size={16} className="text-blue-600" />{t("dg.viewMap", "View on Map")}</a>
        </div>
        <Link href={`/diagnostics/${c.id}`} className="h-11 px-5 rounded-full bg-blue-600 text-white text-[14px] font-bold flex items-center justify-center gap-1.5 shadow-md shadow-blue-600/25 hover:bg-blue-700">{t("hp.view", "View Details")}<ArrowRight size={16} /></Link>
        <Link href={`/diagnostics/${c.id}#book`} className="h-11 px-5 rounded-full border-[1.5px] border-emerald-500 text-emerald-700 text-[14px] font-bold flex items-center justify-center gap-1.5 hover:bg-emerald-50"><CalendarCheck size={16} />{t("dg.bookTest", "Book Test")}</Link>
      </div>
    </article>
  );
}

function Pager({ page, pages, href }: { page: number; pages: number; href: (n: number, o?: Record<string, string | null>) => string }) {
  const nums = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 1);
  const out: (number | "…")[] = [];
  nums.forEach((n, i) => { if (i > 0 && n - nums[i - 1] > 1) out.push("…"); out.push(n); });
  const b = "h-10 min-w-10 px-3 rounded-full flex items-center justify-center font-bold text-[15px] border";
  return (
    <nav className="flex items-center justify-center gap-2" aria-label="Pagination">
      {page > 1 ? <Link href={href(page - 1)} className={`${b} bg-white border-slate-200 text-blue-700`} aria-label="Previous"><ChevronLeft size={18} /></Link> : <span className={`${b} bg-white/60 border-slate-100 text-slate-300`}><ChevronLeft size={18} /></span>}
      {out.map((n, i) => n === "…" ? <span key={i} className="px-1 text-slate-400">…</span> : <Link key={n} href={href(n)} aria-current={n === page ? "page" : undefined} className={`${b} ${n === page ? "bg-blue-600 border-blue-600 text-white shadow-md" : "bg-white border-slate-200 text-slate-800"}`}>{n}</Link>)}
      {page < pages ? <Link href={href(page + 1)} className={`${b} bg-white border-slate-200 text-blue-700`} aria-label="Next"><ChevronRight size={18} /></Link> : <span className={`${b} bg-white/60 border-slate-100 text-slate-300`}><ChevronRight size={18} /></span>}
    </nav>
  );
}
