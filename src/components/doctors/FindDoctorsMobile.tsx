"use client";
import { useEffect, useState, type ReactNode, type RefObject } from "react";
import Link from "next/link";
import { Search, MapPin, Calendar, Video, Briefcase, Star, Building2, Heart, SlidersHorizontal, RefreshCw, ChevronDown, ChevronRight, Headset, ShieldCheck, Stethoscope, User, Zap, BadgeCheck, Award } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";
import MobileTopBar from "./MobileTopBar";
import PatientBottomNav from "./PatientBottomNav";
import { useSavedDoctors } from "./saved";
import { Art } from "./art";
import { EMPTY_FILTERS, type DocFilters } from "./FindDoctorsDesktop";

const CITIES = ["Dhaka", "Chattogram", "Rajshahi", "Khulna", "Barishal", "Sylhet", "Rangpur", "Mymensingh"];
const COMMON_SPECIALTIES = ["General Physician", "Medicine Specialist", "Cardiologist", "Gynecologist", "Pediatrician", "Dermatologist", "Orthopedic", "Neurologist", "ENT", "Eye Specialist", "Psychiatrist", "Dentist"];
const FEES = ["500", "1000", "1500", "2000"];

/** A tappable box that looks like a field; the real <select> sits invisibly on top so the phone's own picker opens. */
function Pick({ icon, label, shown, active, children, className = "" }: { icon: ReactNode; label: string; shown: string; active?: boolean; children: ReactNode; className?: string }) {
  return (
    <label className={`relative min-w-0 rounded-2xl border px-2.5 py-2 flex flex-col gap-0.5 active:scale-[0.98] transition ${active ? "bg-blue-50 border-blue-300" : "bg-white border-slate-200"} ${className}`}>
      <span className="flex items-center gap-1 min-w-0 text-blue-600 [&>svg]:size-[15px] [&>svg]:shrink-0">{icon}<span className="text-[11.5px] font-extrabold text-slate-800 truncate">{label}</span></span>
      <span className="flex items-center justify-between gap-1 text-[12px] text-slate-600 min-w-0"><span className="truncate">{shown}</span><ChevronDown size={13} className="shrink-0 text-slate-500" /></span>
      {children}
    </label>
  );
}
const sel = "absolute inset-0 h-full w-full opacity-0 cursor-pointer text-base";

function MobileCard({ doc, saved, onSave }: { doc: any; saved: boolean; onSave: () => void }) {
  const { t } = useLanguage();
  const claimed = !!doc.isClaimed;
  const verified = claimed && doc.verificationStatus === "VERIFIED";
  const rating = Number(doc.averageRating || 0);
  const reviews = Number(doc.totalReviews || 0);
  const top = claimed && reviews >= 5 && rating >= 4.5;
  const place = doc.hospitalAffiliation || doc.chamberAddress || doc.district || "";
  const fee = Number(doc.consultationFee || 0);
  return (
    <article className="relative rounded-[24px] bg-white border border-slate-100 shadow-[0_8px_28px_rgba(30,64,175,0.09)] p-3.5">
      <Link href={`/doctors/${doc.id}`} className="absolute inset-0 rounded-[24px]" aria-label={`Dr. ${doc.displayName}`} />
      <button type="button" onClick={onSave} aria-pressed={saved} aria-label={saved ? t("dd.unsave", "Remove from saved doctors") : t("dd.save", "Save doctor")}
        className="absolute z-10 top-2.5 end-2.5 h-10 w-10 rounded-full flex items-center justify-center active:scale-90 transition"><Heart size={23} className={saved ? "text-red-500 fill-red-500" : "text-slate-400"} /></button>
      <div className="flex gap-3.5">
        <div className="relative w-[96px] h-[124px] shrink-0 rounded-2xl overflow-hidden bg-gradient-to-br from-sky-100 to-blue-50 ring-1 ring-blue-100 flex items-center justify-center">
          {(doc.photoUrl || doc.user?.avatarUrl) ? <img src={doc.photoUrl || doc.user.avatarUrl} alt="" className="h-full w-full object-cover" /> : <User className="text-blue-400" size={44} />}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap gap-1.5 mb-1 pe-8">
            {top && <span className="inline-flex items-center gap-1 text-[10.5px] font-extrabold text-white bg-emerald-600 rounded-full px-2 py-0.5"><Award size={11} />{t("dd.topRated", "Top Rated")}</span>}
            {verified && <span className="inline-flex items-center gap-1 text-[10.5px] font-extrabold text-blue-700 bg-blue-50 border border-blue-100 rounded-full px-2 py-0.5"><BadgeCheck size={11} />{t("dd.verifiedDoc", "Verified Doctor")}</span>}
            {!claimed && <span className="text-[10px] font-bold uppercase tracking-wide text-slate-500 bg-slate-100 rounded-full px-2 py-0.5">{t("dd.directory", "Directory listing")}</span>}
          </div>
          <h2 className="text-[17px] leading-tight font-black text-slate-900 line-clamp-2 pe-7">Dr. {doc.displayName}</h2>
          <p className="mt-0.5 text-[14px] font-bold text-blue-700 line-clamp-1">{doc.specialty}</p>
          <div className="mt-1.5 space-y-1 text-[13px] text-slate-600">
            {claimed && reviews > 0 && <div className="flex items-center gap-1.5"><Star size={14} className="text-amber-500 fill-amber-500 shrink-0" /><b className="text-slate-800">{rating.toFixed(1)}</b><span className="truncate">({reviews} {reviews === 1 ? t("dd.review", "review") : t("dd.reviews", "reviews")})</span></div>}
            {Number(doc.experience) > 0 && <div className="flex items-center gap-1.5"><Briefcase size={14} className="text-slate-400 shrink-0" /><span className="truncate">{doc.experience} {t("dd.yrs", "Years Experience")}</span></div>}
            {place && <div className="flex items-start gap-1.5"><Building2 size={14} className="text-slate-400 mt-0.5 shrink-0" /><span className="line-clamp-1">{place}</span></div>}
          </div>
        </div>
      </div>
      <div className="relative mt-3 flex items-stretch gap-2.5">
        {fee > 0 && (
          <div className="shrink-0 min-w-[92px] rounded-2xl bg-emerald-50 border border-emerald-100 px-3 py-1.5 text-center leading-tight flex flex-col justify-center">
            <span className="text-[19px] font-black text-emerald-700">৳{fee.toFixed(0)}</span>
            <span className="text-[10px] font-semibold text-emerald-700/80">{t("dd.fee", "Consultation Fee")}</span>
          </div>
        )}
        {claimed ? (
          <Link href={`/doctors/${doc.id}#slots`} className="relative flex-1 min-h-[46px] rounded-2xl bg-gradient-to-r from-blue-700 to-blue-500 text-white text-[14.5px] font-bold shadow-md shadow-blue-600/25 flex items-center justify-center gap-1.5 active:scale-[0.99]">
            <Calendar size={17} />{t("doc.book", "Book Appointment")}<ChevronRight size={16} className="rtl:rotate-180" />
          </Link>
        ) : (
          <Link href={`/doctors/${doc.id}`} className="relative flex-1 min-h-[46px] rounded-2xl bg-white text-blue-700 border border-blue-200 text-[14.5px] font-bold flex items-center justify-center">{t("dd.viewProfile", "View Profile")}</Link>
        )}
      </div>
      {claimed && doc.onlineAvailable && (
        <Link href={`/doctors/${doc.id}#slots`} className="relative mt-2.5 min-h-[44px] rounded-2xl border border-blue-300 text-blue-700 text-[14px] font-bold flex items-center justify-center gap-2 bg-white active:bg-blue-50"><Video size={17} />{t("dd.videoConsult", "Video Consultation")}</Link>
      )}
    </article>
  );
}

export default function FindDoctorsMobile({ doctors, total, hasMore, loadingMore, onMore, applied, onApply, hotline, sentinelRef }: {
  doctors: any[]; total: number; hasMore: boolean; loadingMore: boolean; onMore: () => void;
  applied: DocFilters; onApply: (f: DocFilters) => void; hotline: string; sentinelRef: RefObject<HTMLDivElement | null>;
}) {
  const { t } = useLanguage();
  const [f, setF] = useState<DocFilters>(applied);
  const [open, setOpen] = useState(false);
  const [onlySaved, setOnlySaved] = useState(false);
  const [hosp, setHosp] = useState(applied.hospital);
  const [seen, setSeen] = useState<string[]>([]);
  const saved = useSavedDoctors();
  useEffect(() => {
    setSeen((s) => { const n = Array.from(new Set([...s, ...doctors.map((d) => d.hospitalAffiliation).filter(Boolean)])).slice(0, 80); return n.length === s.length ? s : n; });
  }, [doctors]);
  const go = (p: Partial<DocFilters>) => { const n = { ...f, ...p }; setF(n); onApply(n); };
  const reset = () => { setF(EMPTY_FILTERS); setHosp(""); setOnlySaved(false); onApply(EMPTY_FILTERS); };
  const specs = Array.from(new Set([...COMMON_SPECIALTIES, ...doctors.map((d) => d.specialty).filter(Boolean)])).slice(0, 90);
  if (f.specialty && !specs.includes(f.specialty)) specs.unshift(f.specialty);
  const feeOpts = FEES.includes(f.maxFee) || !f.maxFee ? FEES : [f.maxFee, ...FEES];
  const nFilters = [f.hospital, f.gender, f.minExp, f.minRating, f.maxFee, f.minFee, f.online, f.mode !== "all"].filter(Boolean).length;
  const chip = (on: boolean) => `h-10 px-4 rounded-full text-[13px] font-bold border whitespace-nowrap flex items-center gap-1.5 transition active:scale-95 ${on ? "bg-blue-600 border-blue-600 text-white shadow-sm" : "bg-white border-slate-200 text-slate-700"}`;
  const topRated = f.minRating === "4";
  const shown = onlySaved ? doctors.filter((d) => saved.has(d.id)) : doctors;

  return (
    <div className="min-h-screen pb-6 overflow-x-hidden" style={{ background: "linear-gradient(180deg,#dbeafe 0%,#eff6ff 34%,#f8fafc 100%)" }}>
      <MobileTopBar />

      {/* Banner */}
      <section className="relative overflow-hidden bg-gradient-to-r from-white via-sky-50 to-sky-200">
        <Art src="/images/dash/banner-bg.webp" className="absolute inset-0 h-full w-full object-cover" fallback={<img src="/images/hero-bg.webp" alt="" aria-hidden className="absolute inset-0 h-full w-full object-cover" />} />
        <div className="absolute inset-y-0 start-0 w-[80%] bg-gradient-to-r from-white/95 via-white/70 to-transparent rtl:bg-gradient-to-l" />
        <Art src="/images/dash/banner-doctor.webp" className="absolute bottom-10 end-[-8%] h-[74%] w-auto max-w-none" />
        <div className="relative z-10 px-4 pt-5 pb-[52px]">
          <h1 className="max-w-[68%] text-[27px] leading-[1.08] font-black text-slate-900">{t("dd.heroA", "Find the Right Doctor")}<br />{t("dd.heroB", "for")} <span className="text-emerald-600">{t("dd.heroC", "Better Health")}</span></h1>
          <p className="mt-2 max-w-[58%] text-[13px] leading-snug font-semibold text-slate-700">{t("dd.heroSub", "Search doctors, book appointments, and consult online.")}</p>
          <div className="mt-4 -mx-1 px-1 flex gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <button type="button" onClick={() => go({ minRating: topRated ? "" : "4", sort: "rating" })} className={`shrink-0 h-9 px-2.5 rounded-full text-[12px] font-bold flex items-center gap-1.5 shadow-sm border ${topRated ? "bg-blue-600 text-white border-blue-600" : "bg-white/95 text-slate-800 border-white"}`}><Star size={15} className={topRated ? "fill-white" : "text-amber-500 fill-amber-400"} />{t("dd.topRated", "Top Rated")}</button>
            <button type="button" onClick={() => go({ mode: f.mode === "booking" ? "all" : "booking" })} className={`shrink-0 h-9 px-2.5 rounded-full text-[12px] font-bold flex items-center gap-1.5 shadow-sm border ${f.mode === "booking" ? "bg-blue-600 text-white border-blue-600" : "bg-white/95 text-slate-800 border-white"}`}><Zap size={15} className={f.mode === "booking" ? "" : "text-blue-600"} />{t("dd.quickBooking", "Quick Booking")}</button>
            <button type="button" onClick={() => go({ online: !f.online })} className={`shrink-0 h-9 px-2.5 rounded-full text-[12px] font-bold flex items-center gap-1.5 shadow-sm border ${f.online ? "bg-blue-600 text-white border-blue-600" : "bg-white/95 text-slate-800 border-white"}`}><Video size={15} className={f.online ? "" : "text-blue-600"} />{t("dd.videoShort", "Video Call")}</button>
          </div>
        </div>
      </section>

      {/* Search + quick pickers */}
      <section className="relative -mt-9 mx-3 rounded-[24px] bg-white/95 backdrop-blur border border-white shadow-[0_10px_34px_rgba(30,64,175,0.14)] p-3 space-y-3">
        <form onSubmit={(e) => { e.preventDefault(); onApply(f); }} className="flex items-center gap-2">
          <label className="relative flex-1 min-w-0">
            <Search size={20} className="absolute start-3.5 top-1/2 -translate-y-1/2 text-blue-600 pointer-events-none" />
            <input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder={t("dd.searchPh", "Search doctors, specialities...")} enterKeyHint="search"
              className="w-full h-12 ps-11 pe-3 rounded-2xl bg-white border border-slate-200 text-[15px] text-slate-800 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </label>
          <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={t("dd.filters", "Advanced Filters")} className={`relative h-12 w-12 shrink-0 rounded-2xl flex items-center justify-center shadow-md active:scale-95 transition ${open ? "bg-blue-800 text-white" : "bg-blue-600 text-white shadow-blue-600/30"}`}>
            <SlidersHorizontal size={21} />
            {nFilters > 0 && <span className="absolute -top-1.5 -end-1.5 min-w-[19px] h-[19px] px-1 rounded-full bg-emerald-500 text-white text-[11px] font-bold flex items-center justify-center ring-2 ring-white">{nFilters}</span>}
          </button>
        </form>

        <div className="grid grid-cols-3 gap-2">
          <Pick icon={<Stethoscope size={16} />} label={t("dd.specialty", "Specialty")} shown={f.specialty || t("dd.g.ANY", "Any")} active={!!f.specialty}>
            <select aria-label={t("dd.specialty", "Specialty")} value={f.specialty} onChange={(e) => go({ specialty: e.target.value })} className={sel}>
              <option value="">{t("dd.anySpec", "Any Specialty")}</option>{specs.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </Pick>
          <Pick icon={<MapPin size={16} />} label={t("dd.location", "Location")} shown={f.city ? t("w." + f.city, f.city) : t("dd.allShort", "All")} active={!!f.city}>
            <select aria-label={t("dd.location", "Location")} value={f.city} onChange={(e) => go({ city: e.target.value })} className={sel}>
              <option value="">{t("w.All Bangladesh", "All Bangladesh")}</option>{CITIES.map((c) => <option key={c} value={c}>{t("w." + c, c)}</option>)}
            </select>
          </Pick>
          <Pick icon={<Calendar size={16} />} label={t("dd.visit", "Visit")} shown={f.online ? t("dd.videoShort", "Video Call") : t("dd.anyType", "Any")} active={f.online}>
            <select aria-label={t("dd.avail", "Consultation")} value={f.online ? "online" : ""} onChange={(e) => go({ online: e.target.value === "online" })} className={sel}>
              <option value="">{t("dd.anyType", "Any")}</option><option value="online">{t("dd.onlineVideo", "Online (Video)")}</option>
            </select>
          </Pick>
        </div>

        <button type="button" onClick={() => onApply(f)} className="w-full h-[52px] rounded-2xl bg-gradient-to-r from-emerald-700 to-emerald-500 text-white font-extrabold text-[16px] flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/25 active:scale-[0.99]">
          <Search size={20} />{t("dd.searchBtnShort", "Search")}
        </button>
      </section>

      {/* Advanced filters */}
      <section className="mx-3 mt-3 rounded-[22px] bg-blue-50/80 border border-blue-100 overflow-hidden">
        <div className="h-[54px] pe-3 ps-4 flex items-center gap-2">
          <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex-1 min-w-0 h-full flex items-center gap-2.5 text-start">
            <SlidersHorizontal size={20} className="text-blue-600 shrink-0" />
            <span className="flex-1 text-[16px] font-extrabold text-slate-900 truncate">{t("dd.filters", "Advanced Filters")}</span>
          </button>
          <button type="button" onClick={reset} className="shrink-0 flex items-center gap-1 text-[13px] font-bold text-blue-600 h-10 px-1"><RefreshCw size={14} />{t("dd.reset", "Reset All")}</button>
          <button type="button" onClick={() => setOpen(!open)} aria-label={t("dd.filters", "Advanced Filters")} className="shrink-0 h-10 w-8 flex items-center justify-center"><ChevronDown size={20} className={`text-slate-700 transition ${open ? "rotate-180" : ""}`} /></button>
        </div>
        {open && (
          <div className="px-3 pb-3.5 space-y-3">
            <div className="grid grid-cols-2 min-[430px]:grid-cols-4 gap-2">
              <Pick icon={<User size={16} />} label={t("dd.gender", "Gender")} shown={f.gender === "MALE" ? t("dd.g.MALE", "Male") : f.gender === "FEMALE" ? t("dd.g.FEMALE", "Female") : t("dd.g.ANY", "Any")} active={!!f.gender}>
                <select aria-label={t("dd.gender", "Gender")} value={f.gender} onChange={(e) => go({ gender: e.target.value })} className={sel}>
                  <option value="">{t("dd.g.ANY", "Any")}</option><option value="MALE">{t("dd.g.MALE", "Male")}</option><option value="FEMALE">{t("dd.g.FEMALE", "Female")}</option>
                </select>
              </Pick>
              <Pick icon={<Briefcase size={16} />} label={t("dd.exp", "Experience")} shown={f.minExp ? `${f.minExp}+ ${t("dd.years", "years")}` : t("dd.anyExp", "Any Experience")} active={!!f.minExp}>
                <select aria-label={t("dd.exp", "Experience")} value={f.minExp} onChange={(e) => go({ minExp: e.target.value })} className={sel}>
                  <option value="">{t("dd.anyExp", "Any Experience")}</option>{[5, 10, 15, 20].map((n) => <option key={n} value={n}>{n}+ {t("dd.years", "years")}</option>)}
                </select>
              </Pick>
              <Pick icon={<Star size={16} className="text-amber-500" />} label={t("dd.rating", "Rating")} shown={f.minRating ? `${f.minRating}+` : t("dd.g.ANY", "Any")} active={!!f.minRating}>
                <select aria-label={t("dd.rating", "Rating")} value={f.minRating} onChange={(e) => go({ minRating: e.target.value })} className={sel}>
                  <option value="">{t("dd.g.ANY", "Any")}</option><option value="4">4+</option><option value="4.5">4.5+</option>
                </select>
              </Pick>
              <Pick icon={<span className="text-[15px] leading-none font-black">৳</span>} label={t("dd.feeShort", "Fee")} shown={f.maxFee ? `≤ ৳${f.maxFee}` : t("dd.g.ANY", "Any")} active={!!f.maxFee}>
                <select aria-label={t("dd.feeShort", "Fee")} value={f.maxFee} onChange={(e) => go({ maxFee: e.target.value, minFee: "" })} className={sel}>
                  <option value="">{t("dd.g.ANY", "Any")}</option>{feeOpts.map((n) => <option key={n} value={n}>≤ ৳{n}</option>)}
                </select>
              </Pick>
            </div>
            <label className={`rounded-2xl border px-3 py-2 flex items-center gap-2.5 ${f.hospital ? "bg-blue-50 border-blue-300" : "bg-white border-slate-200"}`}>
              <Building2 size={18} className="text-blue-600 shrink-0" />
              <span className="min-w-0 flex-1">
                <span className="block text-[11.5px] font-extrabold text-slate-800">{t("dd.hospital", "Hospital")}</span>
                <input list="dm-hosp" value={hosp} onChange={(e) => setHosp(e.target.value)} onBlur={() => { if (hosp.trim() !== f.hospital) go({ hospital: hosp.trim() }); }}
                  onKeyDown={(e) => { if (e.key === "Enter") { (e.target as HTMLInputElement).blur(); } }} placeholder={t("dd.anyHospital", "Any hospital or clinic")} enterKeyHint="done"
                  className="w-full bg-transparent text-[13px] text-slate-700 placeholder:text-slate-500 focus:outline-none" />
              </span>
              {hosp && <button type="button" aria-label="Clear" onClick={() => { setHosp(""); go({ hospital: "" }); }} className="h-8 w-8 shrink-0 rounded-full text-slate-500 text-lg leading-none">×</button>}
              <datalist id="dm-hosp">{seen.map((h) => <option key={h} value={h} />)}</datalist>
            </label>
            <div className="flex gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden -mx-0.5 px-0.5">
              {([["all", "All"], ["booking", "Online Booking"], ["directory", "Directory Only"]] as const).map(([k, l]) => (
                <button key={k} type="button" onClick={() => go({ mode: k })} className={chip(f.mode === k)}>{l}</button>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Results */}
      <div className="mx-3 mt-4 flex items-center justify-between gap-3">
        <h2 className="text-[16px] font-extrabold text-slate-900 min-w-0 flex-1 truncate">{total} {total === 1 ? t("dd.doctor", "Doctor") : t("dd.doctors", "Doctors")} <span className="font-semibold text-slate-600">{t("dd.found", "found")}</span></h2>
        <button type="button" onClick={() => setOnlySaved(!onlySaved)} aria-pressed={onlySaved} aria-label={t("dd.savedOnly", "Saved doctors")} className={`shrink-0 h-10 px-3 rounded-full border shadow-sm flex items-center gap-1.5 text-[13px] font-bold ${onlySaved ? "bg-red-50 border-red-200 text-red-600" : "bg-white border-slate-200 text-slate-700"}`}><Heart size={16} className={onlySaved ? "fill-red-500 text-red-500" : "text-slate-500"} />{saved.ids.length}</button>
        <label className="relative shrink-0 h-10 pl-3.5 pr-3 rounded-full bg-white border border-slate-200 shadow-sm flex items-center gap-1.5 text-[13px]">
          <span className="text-slate-500">{t("dd.sortShort", "Sort")}:</span>
          <b className="text-slate-800">{({ rating: t("dd.sortBest", "Best Match"), experience: t("dd.sortExp", "Experience"), fee_low: t("dd.sortLowS", "Fee ↑"), fee_high: t("dd.sortHighS", "Fee ↓") } as Record<string, string>)[applied.sort] || t("dd.sortBest", "Best Match")}</b>
          <ChevronDown size={14} className="text-slate-500" />
          <select aria-label="Sort" value={applied.sort} onChange={(e) => go({ sort: e.target.value })} className={sel}>
            <option value="rating">{t("dd.sortBest", "Best Match")}</option><option value="experience">{t("dd.sortExp", "Experience")}</option><option value="fee_low">{t("dd.sortLow", "Fee: Low to High")}</option><option value="fee_high">{t("dd.sortHigh", "Fee: High to Low")}</option>
          </select>
        </label>
      </div>

      <div className="mx-3 mt-3 space-y-3.5">
        {shown.length === 0 ? (
          <div className="rounded-3xl bg-white border border-slate-100 shadow-[0_8px_30px_rgba(30,64,175,0.08)] p-8 text-center text-slate-500">{onlySaved ? t("dd.noSaved", "No saved doctors in this list. Tap the heart on a doctor to save.") : t("doc.none", "No doctors found")}</div>
        ) : shown.map((d) => <MobileCard key={d.id} doc={d} saved={saved.has(d.id)} onSave={() => saved.toggle(d.id)} />)}
      </div>

      <div ref={sentinelRef} className="mx-3 h-12 flex items-center justify-center">
        {hasMore ? (
          <button type="button" onClick={onMore} disabled={loadingMore} className="h-11 px-7 rounded-full bg-white border border-blue-200 text-blue-700 text-sm font-bold shadow-sm disabled:opacity-60">{loadingMore ? t("dd.loading", "Loading...") : t("dd.more", "Load more doctors")}</button>
        ) : doctors.length > 0 && total > 24 ? <span className="text-sm text-slate-500">{t("dd.allShown", "All")} {total} {t("dd.doctorsShown", "doctors shown")}</span> : null}
      </div>

      {/* Help */}
      <section className="mx-3 mt-2 rounded-[24px] bg-white border border-slate-100 shadow-[0_8px_28px_rgba(30,64,175,0.08)] p-4 flex items-center gap-3">
        <span className="h-12 w-12 shrink-0 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center"><Headset size={24} /></span>
        <div className="min-w-0 flex-1"><p className="font-extrabold text-slate-900 text-[15px] leading-tight">{t("doc.helpTitle", "Need help finding a doctor?")}</p><p className="text-[13px] text-slate-600 mt-0.5">{t("doc.helpText", "Call our support team.")}</p></div>
        <a href={`tel:${hotline}`} className="shrink-0 h-11 px-4 rounded-full bg-gradient-to-r from-emerald-600 to-teal-500 text-white font-bold text-[13px] flex items-center gap-1.5 shadow-md shadow-emerald-600/25"><Headset size={15} />{hotline}</a>
      </section>
      <div className="mx-3 mt-3 flex items-center justify-center gap-1.5 text-[12px] text-slate-500"><ShieldCheck size={14} className="text-emerald-600" />{t("dd.secureNote", "Your data is secure and confidential")}</div>
      <PatientBottomNav />
    </div>
  );
}
