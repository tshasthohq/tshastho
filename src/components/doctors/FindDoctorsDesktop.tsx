"use client";
import { useState } from "react";
import Link from "next/link";
import { Search, MapPin, User, Calendar, Video, Briefcase, Star, Building2, Filter, RefreshCw, LayoutGrid, List, ChevronDown, ChevronRight, Headset, ShieldCheck, Stethoscope } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";
import DesktopNav from "./DesktopNav";
import { Art } from "./art";

export type DocFilters = {
  name: string; specialty: string; city: string; gender: string; minExp: string; minRating: string;
  online: boolean; mode: "all" | "booking" | "directory"; sort: string; minFee: string; maxFee: string; hospital: string;
};
export const EMPTY_FILTERS: DocFilters = { name: "", specialty: "", city: "", gender: "", minExp: "", minRating: "", online: false, mode: "all", sort: "rating", minFee: "", maxFee: "", hospital: "" };

const CITIES = ["Dhaka", "Chattogram", "Rajshahi", "Khulna", "Barishal", "Sylhet", "Rangpur", "Mymensingh"];
const COMMON_SPECIALTIES = ["General Physician", "Medicine Specialist", "Cardiologist", "Gynecologist", "Pediatrician", "Dermatologist", "Orthopedic", "Neurologist", "ENT", "Eye Specialist", "Psychiatrist", "Dentist"];

const field = "w-full h-11 px-3 rounded-xl bg-white border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500";
const lbl = "flex items-center gap-2 text-sm font-bold text-slate-800 mb-2";

function DoctorCard({ doc, list }: { doc: any; list: boolean }) {
  const { t } = useLanguage();
  const claimed = !!doc.isClaimed;
  const verified = claimed && doc.verificationStatus === "VERIFIED";
  const rating = Number(doc.averageRating || 0);
  const place = doc.hospitalAffiliation || doc.chamberAddress || doc.district || "";
  return (
    <article className={`group relative bg-white rounded-3xl border border-slate-100 shadow-[0_8px_30px_rgba(30,64,175,0.08)] p-4 flex ${list ? "flex-row items-center gap-5" : "flex-col gap-3"} hover:shadow-[0_14px_40px_rgba(30,64,175,0.16)] transition`}>
      <Link href={`/doctors/${doc.id}`} className="absolute inset-0 rounded-3xl" aria-label={`Dr. ${doc.displayName}`} />
      <div className={`flex gap-4 min-w-0 ${list ? "flex-1" : ""}`}>
        <div className="w-[104px] h-[124px] shrink-0 rounded-2xl overflow-hidden bg-gradient-to-br from-sky-100 to-blue-50 flex items-center justify-center ring-1 ring-blue-100">
          {(doc.photoUrl || doc.user?.avatarUrl) ? <img src={doc.photoUrl || doc.user.avatarUrl} alt="" className="w-full h-full object-cover" /> : <User className="text-blue-500" size={44} />}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-2">
            <h2 className="text-[17px] leading-snug font-extrabold text-slate-900 line-clamp-2">Dr. {doc.displayName}</h2>
          </div>
          <p className="text-sm font-semibold text-blue-700 mt-0.5 truncate">{doc.specialty}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
            {verified && <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded-full"><ShieldCheck size={12} />{t("dd.verified", "Verified")}</span>}
            {!claimed && <span className="text-[10px] uppercase tracking-wide text-slate-400">{t("dd.directory", "Directory listing")}</span>}
          </div>
          <div className="mt-2 space-y-1 text-[13px] text-slate-600">
            {claimed && (doc.totalReviews || 0) > 0 && (
              <div className="flex items-center gap-1.5"><Star size={14} className="text-amber-500 fill-amber-500" /><b className="text-slate-800">{rating.toFixed(1)}</b><span>({doc.totalReviews} {doc.totalReviews === 1 ? t("dd.review", "review") : t("dd.reviews", "reviews")})</span></div>
            )}
            {Number(doc.experience) > 0 && (
              <div className="flex items-center gap-1.5"><Briefcase size={14} className="text-slate-400" />{doc.experience} {t("dd.yrs", "Years Experience")}</div>
            )}
            {place && <div className="flex items-start gap-1.5"><Building2 size={14} className="text-slate-400 mt-0.5 shrink-0" /><span className="line-clamp-1">{place}</span></div>}
          </div>
        </div>
      </div>
      <div className={`relative flex items-center gap-2.5 ${list ? "shrink-0" : "mt-auto"}`}>
        {Number(doc.consultationFee || 0) > 0 && (
          <div className="shrink-0 rounded-xl bg-emerald-50 border border-emerald-100 px-3 py-1.5 text-center leading-tight">
            <div className="text-lg font-extrabold text-emerald-700">৳{Number(doc.consultationFee || 0).toFixed(0)}</div>
            <div className="text-[10px] font-semibold text-emerald-700/80">{t("dd.fee", "Consultation Fee")}</div>
          </div>
        )}
        {claimed ? (
          <Link href={`/doctors/${doc.id}#slots`} className="relative flex-1 min-w-[140px] h-11 px-4 rounded-full bg-gradient-to-r from-blue-600 to-blue-500 text-white text-sm font-bold shadow-md shadow-blue-600/25 flex items-center justify-center gap-1.5 whitespace-nowrap">
            {t("doc.book", "Book Appointment")} <ChevronRight size={16} className="rtl:rotate-180" />
          </Link>
        ) : (
          <Link href={`/doctors/${doc.id}`} className="relative flex-1 min-w-[140px] h-11 px-4 rounded-full bg-white text-blue-700 border border-blue-200 text-sm font-bold flex items-center justify-center">{t("dd.viewProfile", "View Profile")}</Link>
        )}
        {claimed && doc.onlineAvailable && (
          <Link href={`/doctors/${doc.id}#slots`} aria-label={t("dd.video", "Video consultation")} title={t("dd.video", "Video consultation")} className="relative h-11 w-11 shrink-0 rounded-full bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center"><Video size={18} /></Link>
        )}
      </div>
    </article>
  );
}

export default function FindDoctorsDesktop({ doctors, total, hasMore, loadingMore, onMore, applied, onApply, hotline }: {
  doctors: any[]; total: number; hasMore: boolean; loadingMore: boolean; onMore: () => void;
  applied: DocFilters; onApply: (f: DocFilters) => void; hotline: string;
}) {
  const { t } = useLanguage();
  const [f, setF] = useState<DocFilters>(applied);
  const [view, setView] = useState<"grid" | "list">("grid");
  const set = (p: Partial<DocFilters>) => setF((x) => ({ ...x, ...p }));
  const apply = (next: DocFilters = f) => onApply(next);
  const reset = () => { setF(EMPTY_FILTERS); onApply(EMPTY_FILTERS); };
  const specs = Array.from(new Set([...COMMON_SPECIALTIES, ...doctors.map((d) => d.specialty).filter(Boolean)]));
  const chip = (on: boolean) => `h-9 px-3.5 rounded-full text-sm font-semibold border transition ${on ? "bg-blue-600 border-blue-600 text-white shadow-sm" : "bg-white border-slate-200 text-slate-600 hover:border-blue-300"}`;

  return (
    <div className="min-h-screen" style={{ background: "linear-gradient(180deg,#dbeafe 0%,#eff6ff 30%,#f8fafc 100%)" }}>
      <DesktopNav initialSearch={f.name} onSearch={(q) => { const n = { ...f, name: q }; setF(n); apply(n); }} />
      <main className="max-w-[1680px] mx-auto px-6 xl:px-8 pt-5 pb-16">
        {/* Banner */}
        <section className="relative h-[250px] xl:h-[270px] rounded-[28px] overflow-hidden bg-gradient-to-r from-white via-sky-50 to-sky-200 shadow-[0_10px_40px_rgba(30,64,175,0.12)]">
          <Art src="/images/dash/banner-bg.webp" className="absolute inset-0 h-full w-full object-cover" fallback={<img src="/images/hero-bg.webp" alt="" aria-hidden className="absolute inset-0 h-full w-full object-cover" />} />
          <div className="absolute inset-y-0 start-0 w-[58%] bg-gradient-to-r from-white/95 via-white/70 to-transparent rtl:bg-gradient-to-l" />
          <Art src="/images/dash/banner-doctor.webp" className="absolute bottom-0 end-[24%] h-[100%] w-auto max-w-none" />
          <div className="relative z-10 h-full flex flex-col justify-center ps-10 xl:ps-12 max-w-[640px]">
            <h1 className="text-[40px] xl:text-5xl font-black leading-[1.08] text-slate-900">{t("dd.heroA", "Find the Right Doctor")}<br /><span className="text-slate-900">{t("dd.heroB", "for")} </span><span className="text-emerald-600">{t("dd.heroC", "Better Health")}</span></h1>
            <p className="mt-3 text-lg font-semibold text-slate-700 max-w-[360px] min-[1200px]:max-w-none">{t("dd.heroSub", "Search doctors, book appointments, and consult online.")}</p>
          </div>
          <div className="absolute z-10 end-10 top-1/2 -translate-y-1/2 text-end hidden xl:block pointer-events-none">
            <div className="font-serif italic font-bold text-[34px] leading-tight text-blue-700 drop-shadow-[0_2px_6px_rgba(255,255,255,0.9)] -rotate-6">{t("dd.tag1", "Your Health")}<br />{t("dd.tag2", "Our Priority")}</div>
          </div>
        </section>

        {/* Search row */}
        <section className="mt-5 bg-white rounded-[22px] shadow-[0_8px_30px_rgba(30,64,175,0.10)] border border-slate-100 p-3.5 flex items-center gap-3">
          <label className="flex-1 min-w-0 flex items-center gap-3 px-3 border-e border-slate-100">
            <Stethoscope className="text-blue-600 shrink-0" size={26} />
            <span className="min-w-0 flex-1"><span className="block text-sm font-bold text-slate-800">{t("dd.specialty", "Specialty")}</span>
              <input list="dd-specs" value={f.specialty} onChange={(e) => set({ specialty: e.target.value })} placeholder={t("dd.anySpec", "Any Specialty")} className="w-full text-sm text-slate-700 bg-transparent focus:outline-none placeholder:text-slate-500" /></span>
          </label>
          <label className="flex-1 min-w-0 flex items-center gap-3 px-3 border-e border-slate-100">
            <MapPin className="text-blue-600 shrink-0" size={26} />
            <span className="min-w-0 flex-1"><span className="block text-sm font-bold text-slate-800">{t("dd.location", "Location")}</span>
              <select value={f.city} onChange={(e) => set({ city: e.target.value })} className="w-full text-sm text-slate-700 bg-transparent focus:outline-none">
                <option value="">{t("w.All Bangladesh", "All Bangladesh")}</option>
                {CITIES.map((c) => <option key={c} value={c}>{t("w." + c, c)}</option>)}
              </select></span>
          </label>
          <label className="flex-1 min-w-0 flex items-center gap-3 px-3 border-e border-slate-100">
            <User className="text-blue-600 shrink-0" size={26} />
            <span className="min-w-0 flex-1"><span className="block text-sm font-bold text-slate-800">{t("dd.docName", "Doctor Name")}</span>
              <input value={f.name} onChange={(e) => set({ name: e.target.value })} onKeyDown={(e) => e.key === "Enter" && apply()} placeholder={t("dd.searchDoctor", "Search Doctor...")} className="w-full text-sm text-slate-700 bg-transparent focus:outline-none placeholder:text-slate-500" /></span>
          </label>
          <label className="flex-1 min-w-0 flex items-center gap-3 px-3">
            <Calendar className="text-blue-600 shrink-0" size={26} />
            <span className="min-w-0 flex-1"><span className="block text-sm font-bold text-slate-800">{t("dd.avail", "Consultation")}</span>
              <select value={f.online ? "online" : ""} onChange={(e) => set({ online: e.target.value === "online" })} className="w-full text-sm text-slate-700 bg-transparent focus:outline-none">
                <option value="">{t("dd.anyType", "Any")}</option>
                <option value="online">{t("dd.onlineVideo", "Online (Video)")}</option>
              </select></span>
          </label>
          <button onClick={() => apply()} className="shrink-0 h-14 px-8 rounded-2xl bg-gradient-to-r from-emerald-700 to-emerald-500 text-white font-bold text-base flex items-center gap-2 shadow-lg shadow-emerald-600/25"><Search size={20} />{t("dd.searchBtn", "Search Doctors")}<ChevronRight size={18} className="rtl:rotate-180" /></button>
          <datalist id="dd-specs">{specs.map((s) => <option key={s} value={s} />)}</datalist>
        </section>

        <div className="mt-5 grid grid-cols-[300px_minmax(0,1fr)] xl:grid-cols-[320px_minmax(0,1fr)] gap-6 items-start">
          {/* Filters */}
          <aside className="bg-white rounded-[22px] shadow-[0_8px_30px_rgba(30,64,175,0.08)] border border-slate-100 p-5 space-y-5 sticky top-[92px] max-h-[calc(100vh-110px)] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900"><Filter size={20} className="text-blue-600" />{t("dd.filters", "Advanced Filters")}</h2>
              <button onClick={reset} className="flex items-center gap-1 text-sm font-semibold text-blue-600"><RefreshCw size={14} />{t("dd.reset", "Reset All")}</button>
            </div>
            <div><div className={lbl}><Stethoscope size={16} className="text-blue-600" />{t("dd.specialty", "Specialty")}</div>
              <input list="dd-specs" value={f.specialty} onChange={(e) => set({ specialty: e.target.value })} placeholder={t("dd.allSpec", "All Specialties")} className={field} /></div>
            <div><div className={lbl}><MapPin size={16} className="text-blue-600" />{t("dd.location", "Location")}</div>
              <div className="relative"><select value={f.city} onChange={(e) => set({ city: e.target.value })} className={field + " appearance-none pe-9"}>
                <option value="">{t("dd.allLoc", "All Locations")}</option>{CITIES.map((c) => <option key={c} value={c}>{t("w." + c, c)}</option>)}</select>
                <ChevronDown size={16} className="absolute end-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" /></div></div>
            <div><div className={lbl}><Building2 size={16} className="text-blue-600" />{t("dd.hospital", "Hospital")}</div>
              <input value={f.hospital} onChange={(e) => set({ hospital: e.target.value })} onKeyDown={(e) => { if (e.key === "Enter") apply(); }} placeholder={t("dd.anyHospital", "Any hospital or clinic")} className={field} /></div>
            <div><div className={lbl}><User size={16} className="text-blue-600" />{t("dd.gender", "Gender")}</div>
              <div className="flex gap-2 flex-wrap">{([["", "Any"], ["MALE", "Male"], ["FEMALE", "Female"]] as const).map(([v, l]) => <button key={v} type="button" onClick={() => set({ gender: v })} className={chip(f.gender === v)}>{t("dd.g." + (v || "ANY"), l)}</button>)}</div></div>
            <div><div className={lbl}><Briefcase size={16} className="text-blue-600" />{t("dd.exp", "Experience")}</div>
              <div className="relative"><select value={f.minExp} onChange={(e) => set({ minExp: e.target.value })} className={field + " appearance-none pe-9"}>
                <option value="">{t("dd.anyExp", "Any Experience")}</option>{[5, 10, 15, 20].map((n) => <option key={n} value={n}>{n}+ {t("dd.years", "years")}</option>)}</select>
                <ChevronDown size={16} className="absolute end-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" /></div></div>
            <div><div className={lbl}><Star size={16} className="text-amber-500" />{t("dd.rating", "Rating")}</div>
              <div className="flex gap-2 flex-wrap">{([["", "Any"], ["4", "4+"], ["4.5", "4.5+"]] as const).map(([v, l]) => <button key={v} type="button" onClick={() => set({ minRating: v })} className={chip(f.minRating === v)}>{v ? <span className="inline-flex items-center gap-1"><Star size={13} className="text-amber-500 fill-amber-500" />{l}</span> : t("dd.g.ANY", l)}</button>)}</div></div>
            <div><div className={lbl}><span className="text-blue-600 font-black">৳</span>{t("dd.feeRange", "Consultation Fee")}</div>
              <div className="grid grid-cols-2 gap-2"><input type="number" min={0} value={f.minFee} onChange={(e) => set({ minFee: e.target.value })} placeholder={t("dd.min", "Min")} className={field} /><input type="number" min={0} value={f.maxFee} onChange={(e) => set({ maxFee: e.target.value })} placeholder={t("dd.max", "Max")} className={field} /></div></div>
            <div><div className={lbl}><Video size={16} className="text-blue-600" />{t("dd.consType", "Consultation Type")}</div>
              <label className="flex items-center gap-2 text-sm text-slate-700 font-medium"><input type="checkbox" checked={f.online} onChange={(e) => set({ online: e.target.checked })} className="h-4 w-4 rounded border-slate-300 text-blue-600" />{t("dd.onlineVideo", "Online (Video)")}</label></div>
            <div><div className={lbl}><Building2 size={16} className="text-blue-600" />{t("dd.listing", "Listing")}</div>
              <div className="flex gap-2 flex-wrap">{([["all", "All"], ["booking", "Online Booking"], ["directory", "Directory Only"]] as const).map(([k, l]) => <button key={k} type="button" onClick={() => set({ mode: k })} className={chip(f.mode === k)}>{l}</button>)}</div></div>
            <button onClick={() => apply()} className="w-full h-12 rounded-full bg-gradient-to-r from-blue-700 to-blue-500 text-white font-bold flex items-center justify-center gap-2 shadow-lg shadow-blue-600/25"><Filter size={17} />{t("dd.apply", "Apply Filters")}</button>
          </aside>

          {/* Results */}
          <section className="min-w-0">
            <div className="flex items-center justify-between gap-4 mb-4 flex-wrap">
              <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-900"><User size={22} className="text-blue-600" />{t("dd.showing", "Showing")} {total} {total === 1 ? t("dd.doctor", "Doctor") : t("dd.doctors", "Doctors")}</h2>
              <div className="flex items-center gap-3">
                <div className="flex rounded-full bg-white border border-slate-200 p-1 shadow-sm">
                  <button onClick={() => setView("grid")} className={`h-9 px-4 rounded-full text-sm font-bold flex items-center gap-1.5 ${view === "grid" ? "bg-blue-600 text-white" : "text-slate-600"}`}><LayoutGrid size={16} />{t("dd.grid", "Grid View")}</button>
                  <button onClick={() => setView("list")} className={`h-9 px-4 rounded-full text-sm font-bold flex items-center gap-1.5 ${view === "list" ? "bg-blue-600 text-white" : "text-slate-600"}`}><List size={16} />{t("dd.list", "List View")}</button>
                </div>
                <label className="flex items-center gap-2 h-11 px-4 rounded-full bg-white border border-slate-200 shadow-sm text-sm">
                  <span className="text-slate-600">{t("dd.sort", "Sort By:")}</span>
                  <select value={applied.sort} onChange={(e) => { const n = { ...f, sort: e.target.value }; setF(n); apply(n); }} className="font-bold text-slate-800 bg-transparent focus:outline-none">
                    <option value="rating">{t("dd.sortBest", "Best Match")}</option><option value="experience">{t("dd.sortExp", "Experience")}</option><option value="fee_low">{t("dd.sortLow", "Fee: Low to High")}</option><option value="fee_high">{t("dd.sortHigh", "Fee: High to Low")}</option>
                  </select>
                </label>
              </div>
            </div>
            {doctors.length === 0 ? (
              <div className="bg-white rounded-3xl border border-slate-100 shadow-[0_8px_30px_rgba(30,64,175,0.08)] p-12 text-center text-slate-500">{t("doc.none", "No doctors found")}</div>
            ) : (
              <div className={view === "grid" ? "grid grid-cols-1 xl:grid-cols-2 2xl:grid-cols-3 gap-4" : "grid grid-cols-1 gap-4"}>
                {doctors.map((d) => <DoctorCard key={d.id} doc={d} list={view === "list"} />)}
              </div>
            )}
            <div className="mt-6 flex items-center justify-between gap-4 text-sm text-slate-600">
              <span>{t("dd.shown", "Showing")} {doctors.length} {t("dd.of", "of")} {total}</span>
              {hasMore && <button onClick={onMore} disabled={loadingMore} className="h-11 px-7 rounded-full bg-white border border-blue-200 text-blue-700 font-bold shadow-sm disabled:opacity-60">{loadingMore ? t("dd.loading", "Loading...") : t("dd.more", "Load more doctors")}</button>}
            </div>
            <div className="mt-6 bg-white rounded-3xl border border-slate-100 shadow-[0_8px_30px_rgba(30,64,175,0.08)] p-5 flex items-center justify-between gap-4">
              <div><p className="font-bold text-slate-900">{t("doc.helpTitle", "Need help finding a doctor?")}</p><p className="text-sm text-slate-600 mt-0.5">{t("doc.helpText", "Call our support team.")}</p></div>
              <a href={`tel:${hotline}`} className="inline-flex items-center gap-2 bg-gradient-to-r from-emerald-600 to-teal-500 text-white font-bold px-5 py-3 rounded-2xl text-sm shadow-lg shadow-emerald-600/25"><Headset size={16} />{hotline}</a>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
