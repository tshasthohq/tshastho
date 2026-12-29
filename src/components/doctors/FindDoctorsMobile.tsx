"use client";
import { useEffect, useState, type ReactNode, type RefObject } from "react";
import { cleanSpecialty, isJunkSpecialty } from "@/lib/public-premium";
import { specialtyLabel } from "@/lib/doctor-seo";
import Link from "next/link";
import { Search, MapPin, Calendar, Video, Briefcase, Star, Building2, Heart, SlidersHorizontal, RefreshCw, ChevronDown, ChevronRight, Headset, ShieldCheck, Stethoscope, User, Zap, BadgeCheck, Award } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";
import { tr6 } from "@/lib/i18n6";
import { doctorTitleName, doctorDegreesLine } from "@/lib/doctor-name";
import MobileTopBar from "./MobileTopBar";
import PatientBottomNav from "./PatientBottomNav";
import { useSavedDoctors } from "./saved";
import { Art } from "./art";
import { EMPTY_FILTERS, doctorTier, tierHeading, tierBadge, districtOptgroups, type DocFilters } from "./FindDoctorsDesktop";
import { DIVISIONS, DISTRICTS, districtBySlug, divisionBySlug, districtsOfDivision } from "@/lib/doctor-location";

const COMMON_SPECIALTIES = ["General Physician", "Medicine Specialist", "Cardiologist", "Gynecologist", "Pediatrician", "Dermatologist", "Orthopedic", "Neurologist", "ENT", "Eye Specialist", "Psychiatrist", "Dentist"];
const FEES = ["500", "1000", "1500", "2000"];

// BN/EN: the dd.* keys used below are absent from src/i18n dictionaries
// (only dd.navSearch exists in bn), so t() fell back to English in Bangla.
// Local EN/BN pairs keep English pure English and Bangla pure Bangla
// (proper nouns - doctor/hospital names - stay as stored). Other locales
// keep the previous English fallback.
const SPEC_BN: Record<string, string> = {
  "general physician": "সাধারণ চিকিৎসক", "family medicine": "পারিবারিক চিকিৎসা",
  "medicine specialist": "মেডিসিন বিশেষজ্ঞ", "internal medicine": "মেডিসিন বিশেষজ্ঞ", "medicine": "মেডিসিন",
  "cardiologist": "হৃদরোগ বিশেষজ্ঞ", "cardiology": "হৃদরোগ",
  "gynecologist": "স্ত্রীরোগ বিশেষজ্ঞ", "gynaecologist": "স্ত্রীরোগ বিশেষজ্ঞ",
  "obstetrician": "প্রসূতি বিশেষজ্ঞ", "gynecology": "স্ত্রীরোগ", "gynaecology": "স্ত্রীরোগ",
  "pediatrician": "শিশু বিশেষজ্ঞ", "paediatrician": "শিশু বিশেষজ্ঞ", "pediatrics": "শিশুরোগ", "paediatrics": "শিশুরোগ",
  "neonatologist": "নবজাতক বিশেষজ্ঞ", "dermatologist": "চর্মরোগ বিশেষজ্ঞ", "dermatology": "চর্মরোগ",
  "orthopedic": "অর্থোপেডিক বিশেষজ্ঞ", "orthopaedic": "অর্থোপেডিক বিশেষজ্ঞ",
  "orthopedic surgeon": "অর্থোপেডিক সার্জন", "orthopaedic surgeon": "অর্থোপেডিক সার্জন",
  "neurologist": "স্নায়ুরোগ বিশেষজ্ঞ", "neurology": "স্নায়ুরোগ", "neurosurgeon": "স্নায়ু সার্জন",
  "ent": "নাক, কান ও গলা বিশেষজ্ঞ", "ent specialist": "নাক, কান ও গলা বিশেষজ্ঞ",
  "ear nose throat": "নাক, কান ও গলা বিশেষজ্ঞ",
  "eye specialist": "চক্ষু বিশেষজ্ঞ", "ophthalmologist": "চক্ষু বিশেষজ্ঞ", "ophthalmology": "চক্ষুরোগ",
  "psychiatrist": "মানসিক রোগ বিশেষজ্ঞ", "psychiatry": "মানসিক রোগ", "psychologist": "মনোবিজ্ঞানী",
  "dentist": "দন্ত চিকিৎসক", "dental": "দন্ত চিকিৎসা", "dental surgeon": "দন্ত সার্জন", "orthodontist": "অর্থোডন্টিস্ট",
  "urologist": "মূত্ররোগ বিশেষজ্ঞ", "urology": "মূত্ররোগ", "nephrologist": "কিডনি বিশেষজ্ঞ", "nephrology": "কিডনি রোগ",
  "gastroenterologist": "পরিপাকতন্ত্র বিশেষজ্ঞ", "gastroenterology": "পরিপাকতন্ত্র",
  "hepatologist": "লিভার বিশেষজ্ঞ", "endocrinologist": "হরমোন ও ডায়াবেটিস বিশেষজ্ঞ",
  "diabetologist": "ডায়াবেটিস বিশেষজ্ঞ", "diabetes": "ডায়াবেটিস",
  "pulmonologist": "বক্ষব্যাধি বিশেষজ্ঞ", "chest specialist": "বক্ষব্যাধি বিশেষজ্ঞ",
  "oncologist": "ক্যানসার বিশেষজ্ঞ", "oncology": "ক্যানসার", "cancer specialist": "ক্যানসার বিশেষজ্ঞ",
  "surgeon": "সার্জন", "general surgeon": "জেনারেল সার্জন", "general surgery": "জেনারেল সার্জারি",
  "plastic surgeon": "প্লাস্টিক সার্জন", "cardiac surgeon": "হৃদরোগ সার্জন",
  "pediatric surgeon": "শিশু সার্জন", "paediatric surgeon": "শিশু সার্জন",
  "vascular surgeon": "রক্তনালী সার্জন", "colorectal surgeon": "কোলোরেক্টাল সার্জন",
  "breast surgeon": "স্তন সার্জন", "maxillofacial surgeon": "মুখ ও চোয়াল সার্জন",
  "anesthesiologist": "অ্যানেস্থেশিয়া বিশেষজ্ঞ", "anaesthesiologist": "অ্যানেস্থেশিয়া বিশেষজ্ঞ",
  "radiologist": "রেডিওলজি বিশেষজ্ঞ", "pathologist": "প্যাথলজি বিশেষজ্ঞ",
  "physiotherapist": "ফিজিওথেরাপিস্ট", "physiotherapy": "ফিজিওথেরাপি",
  "nutritionist": "পুষ্টিবিদ", "dietitian": "পুষ্টিবিদ", "dietician": "পুষ্টিবিদ",
  "hematologist": "রক্তরোগ বিশেষজ্ঞ", "haematologist": "রক্তরোগ বিশেষজ্ঞ",
  "rheumatologist": "বাতরোগ বিশেষজ্ঞ", "fertility specialist": "বন্ধ্যাত্ব বিশেষজ্ঞ",
  "homeopath": "হোমিওপ্যাথি চিকিৎসক", "homeopathy": "হোমিওপ্যাথি",
  "ayurvedic": "আয়ুর্বেদিক চিকিৎসক", "emergency medicine": "জরুরি চিকিৎসা",
  "critical care": "ক্রিটিক্যাল কেয়ার বিশেষজ্ঞ", "infectious disease": "সংক্রামক রোগ বিশেষজ্ঞ",
  "allergy specialist": "অ্যালার্জি বিশেষজ্ঞ", "sports medicine": "ক্রীড়া চিকিৎসা",
  "geriatrician": "বয়স্ক রোগ বিশেষজ্ঞ", "sexologist": "যৌনরোগ বিশেষজ্ঞ",
};
const CITY_BN: Record<string, string> = {
  "dhaka": "ঢাকা", "chattogram": "চট্টগ্রাম", "chittagong": "চট্টগ্রাম", "rajshahi": "রাজশাহী",
  "khulna": "খুলনা", "barishal": "বরিশাল", "barisal": "বরিশাল", "sylhet": "সিলেট",
  "rangpur": "রংপুর", "mymensingh": "ময়মনসিংহ", "cumilla": "কুমিল্লা", "comilla": "কুমিল্লা",
  "narayanganj": "নারায়ণগঞ্জ", "gazipur": "গাজীপুর", "cox's bazar": "কক্সবাজার", "coxs bazar": "কক্সবাজার",
  "jashore": "যশোর", "jessore": "যশোর", "bogura": "বগুড়া", "bogra": "বগুড়া",
  "dinajpur": "দিনাজপুর", "tangail": "টাঙ্গাইল", "faridpur": "ফরিদপুর", "noakhali": "নোয়াখালী",
  "pabna": "পাবনা", "kushtia": "কুষ্টিয়া", "brahmanbaria": "ব্রাহ্মণবাড়িয়া",
  "sirajganj": "সিরাজগঞ্জ", "kishoreganj": "কিশোরগঞ্জ", "jamalpur": "জামালপুর",
  "bangladesh": "বাংলাদেশ",
};
const reverse = (m: Record<string, string>) => { const r: Record<string, string> = {}; for (const [en, bn] of Object.entries(m)) if (!(bn in r)) r[bn] = en.replace(/\b\w/g, (c) => c.toUpperCase()); return r; };
const SPEC_EN = reverse(SPEC_BN);
const CITY_EN = reverse(CITY_BN);

function useFindDoctorsLang() {
  const { locale } = useLanguage();
  const bn = locale === "bn";
  const L = (en: string, bnText: string) => tr6(locale, bnText, en);
  const num = (v: string | number) => (bn ? String(v).replace(/[0-9]/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]) : String(v));
  // v5: one canonical label path (doctor-seo specialtyLabel) —
  // slash variants like "ENT / Head & Neck Surgery" resolve too.
  const spec = (s?: string | null) => (s ? specialtyLabel(String(s), bn) : s || "");
  // Typed/picked Bangla specialty label -> stored English filter value.
  const specValue = (v: string) => SPEC_EN[v.trim()] || v;
  const city = (c?: string | null) => {
    if (!c) return c || "";
    const key = String(c).trim().toLowerCase();
    const dist = districtBySlug(key) || DISTRICTS.find((d) => d.en.toLowerCase() === key);
    if (dist) return bn ? dist.bn : dist.en;
    const hit = CITY_BN[key];
    return bn ? hit || c : CITY_EN[String(c).trim()] || c;
  };
  // Hospital/chamber names are proper nouns; only exact city/district parts translate.
  const placeLabel = (p?: string | null) => (p ? String(p).split(",").map((part) => city(part.trim())).join(", ") : "");
  return { bn, L, num, spec, specValue, city, placeLabel };
}


/** A tappable box that looks like a field; the real <select> sits invisibly on top so the phone's own picker opens. */
function Pick({ icon, label, shown, active, children, className = "" }: { icon: ReactNode; label: string; shown: string; active?: boolean; children: ReactNode; className?: string }) {
  return (
    <label className={`relative min-w-0 rounded-2xl border px-2.5 py-2 flex flex-col gap-0.5 active:scale-[0.98] transition ${active ? "bg-blue-50 dark:bg-blue-950/60 border-blue-300 dark:border-blue-700" : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700"} ${className}`}>
      <span className="flex items-center gap-1 min-w-0 text-blue-600 dark:text-blue-400 [&>svg]:size-[15px] [&>svg]:shrink-0">{icon}<span className="text-[11.5px] font-extrabold text-slate-800 dark:text-slate-100 truncate">{label}</span></span>
      <span className="flex items-center justify-between gap-1 text-[12px] text-slate-600 dark:text-slate-300 min-w-0"><span className="truncate">{shown}</span><ChevronDown size={13} className="shrink-0 text-slate-500 dark:text-slate-400" /></span>
      {children}
    </label>
  );
}
const sel = "absolute inset-0 h-full w-full opacity-0 cursor-pointer text-base";

function MobileCard({ doc, saved, onSave, near = "" }: { doc: any; saved: boolean; onSave: () => void; near?: string }) {
  const { bn, L, num, spec, placeLabel } = useFindDoctorsLang();
  const tier = near ? doctorTier(doc) : null;
  const claimed = !!doc.isClaimed;
  const verified = claimed && doc.verificationStatus === "VERIFIED";
  const rating = Number(doc.averageRating || 0);
  const reviews = Number(doc.totalReviews || 0);
  const top = claimed && reviews >= 5 && rating >= 4.5;
  const place = doc.hospitalAffiliation || doc.chamberAddress || doc.district || "";
  const fee = Number(doc.consultationFee || 0);
  return (
    <article className="relative rounded-[24px] bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 shadow-[0_8px_28px_rgba(30,64,175,0.09)] p-3.5">
      <Link href={`/doctors/${doc.id}`} className="absolute inset-0 rounded-[24px]" aria-label={doctorTitleName(doc, L("en","bn")==="bn")} />
      <button type="button" onClick={onSave} aria-pressed={saved} aria-label={saved ? L("Remove from saved doctors", "সংরক্ষিত ডাক্তার থেকে সরান") : L("Save doctor", "ডাক্তার সংরক্ষণ করুন")}
        className="absolute z-10 top-2.5 end-2.5 h-10 w-10 rounded-full flex items-center justify-center active:scale-90 transition"><Heart size={23} className={saved ? "text-red-500 fill-red-500" : "text-slate-400"} /></button>
      <div className="flex gap-3.5">
        <div className="relative w-[96px] h-[124px] shrink-0 rounded-2xl overflow-hidden bg-gradient-to-br from-sky-100 dark:from-slate-800 to-blue-50 dark:to-slate-900 ring-1 ring-blue-100 dark:ring-blue-900 flex items-center justify-center">
          {(doc.photoUrl || doc.user?.avatarUrl) ? <img src={doc.photoUrl || doc.user.avatarUrl} alt="" className="h-full w-full object-cover" /> : <User className="text-blue-400" size={44} />}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap gap-1.5 mb-1 pe-8">
            {top && <span className="inline-flex items-center gap-1 text-[10.5px] font-extrabold text-white bg-emerald-600 rounded-full px-2 py-0.5"><Award size={11} />{L("Top Rated", "সেরা রেটিংপ্রাপ্ত")}</span>}
            {verified && <span className="inline-flex items-center gap-1 text-[10.5px] font-extrabold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 border border-blue-100 dark:border-blue-900 rounded-full px-2 py-0.5"><BadgeCheck size={11} />{L("Verified Doctor", "যাচাইকৃত ডাক্তার")}</span>}
            {!claimed && <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 rounded-full px-2 py-0.5">{L("Directory listing", "ডিরেক্টরি তালিকা")}</span>}
            {tier !== null && <span className="inline-flex items-center gap-1 text-[10.5px] font-extrabold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 border border-teal-100 dark:border-teal-900 rounded-full px-2 py-0.5"><MapPin size={11} />{tierBadge(tier, near, bn)}</span>}
          </div>
          <h2 className="text-[17px] leading-tight font-black text-slate-900 dark:text-slate-50 line-clamp-3 break-words [overflow-wrap:anywhere] pe-7">{doctorTitleName(doc, L("en","bn")==="bn")}</h2>
          {doctorDegreesLine(doc) && <p className="text-[12.5px] font-semibold text-slate-700 dark:text-slate-200 mt-0.5 line-clamp-2 break-words">{doctorDegreesLine(doc)}</p>}
          <p className="mt-0.5 text-[14px] font-bold text-blue-700 dark:text-blue-300 line-clamp-2 break-words">{spec(cleanSpecialty(doc.specialty))}</p>
          <div className="mt-1.5 space-y-1 text-[13px] text-slate-600 dark:text-slate-300">
            {claimed && reviews > 0 && <div className="flex items-center gap-1.5"><Star size={14} className="text-amber-500 fill-amber-500 shrink-0" /><b className="text-slate-800 dark:text-slate-100">{num(rating.toFixed(1))}</b><span className="truncate">({num(reviews)} {reviews === 1 ? L("review", "রিভিউ") : L("reviews", "রিভিউ")})</span></div>}
            {Number(doc.experience) > 0 && <div className="flex items-center gap-1.5"><Briefcase size={14} className="text-slate-400 shrink-0" /><span className="truncate">{num(doc.experience)} {L("Years Experience", "বছরের অভিজ্ঞতা")}</span></div>}
            {place && <div className="flex items-start gap-1.5"><Building2 size={14} className="text-slate-400 mt-0.5 shrink-0" /><span className="line-clamp-2 break-words">{placeLabel(place)}</span></div>}
          </div>
        </div>
      </div>
      <div className="relative mt-3 flex items-stretch gap-2.5">
        {fee > 0 && (
          <div className="shrink-0 min-w-[92px] rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-100 dark:border-emerald-900 px-3 py-1.5 text-center leading-tight flex flex-col justify-center">
            <span className="text-[19px] font-black text-emerald-700 dark:text-emerald-300">৳{num(fee.toFixed(0))}</span>
            <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-300/80">{L("Consultation Fee", "পরামর্শ ফি")}</span>
          </div>
        )}
        {claimed ? (
          <Link href={`/doctors/${doc.id}#slots`} className="relative flex-1 min-h-[46px] rounded-2xl bg-gradient-to-r from-blue-700 to-blue-500 text-white text-[14.5px] font-bold shadow-md shadow-blue-600/25 flex items-center justify-center gap-1.5 active:scale-[0.99]">
            <Calendar size={17} />{L("Book Appointment", "অ্যাপয়েন্টমেন্ট বুক করুন")}<ChevronRight size={16} className="rtl:rotate-180" />
          </Link>
        ) : (
          <Link href={`/doctors/${doc.id}`} className="relative flex-1 min-h-[46px] rounded-2xl bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 text-[14.5px] font-bold flex items-center justify-center">{L("View Profile", "প্রোফাইল দেখুন")}</Link>
        )}
      </div>
      {claimed && doc.onlineAvailable && (
        <Link href={`/doctors/${doc.id}#slots`} className="relative mt-2.5 min-h-[44px] rounded-2xl border border-blue-300 dark:border-blue-700 text-blue-700 dark:text-blue-300 text-[14px] font-bold flex items-center justify-center gap-2 bg-white dark:bg-slate-900 active:bg-blue-50 dark:bg-blue-950/60"><Video size={17} />{L("Video Consultation", "ভিডিও পরামর্শ")}</Link>
      )}
    </article>
  );
}

export default function FindDoctorsMobile({ doctors, total, tierTotals, filterLoading, hasMore, loadingMore, onMore, applied, onApply, onReset, hotline, sentinelRef, locationPrompt }: {
  doctors: any[]; total: number; tierTotals?: Record<string, number>; filterLoading?: boolean; hasMore: boolean; loadingMore: boolean; onMore: () => void;
  applied: DocFilters; onApply: (f: DocFilters) => void; onReset?: () => void; hotline: string; sentinelRef: RefObject<HTMLDivElement | null>; locationPrompt?: ReactNode;
}) {
  const { bn, L, num, spec, city } = useFindDoctorsLang();
  const [f, setF] = useState<DocFilters>(applied);
  const [division, setDivision] = useState<string>(() => districtBySlug(applied.near)?.division || "");
  // URL/storage init and Reset land in `applied` after mount; mirror it.
  useEffect(() => { setF(applied); }, [applied]);
  useEffect(() => { const d = districtBySlug(f.near); if (d) setDivision(d.division); }, [f.near]);
  const [open, setOpen] = useState(false);
  const [onlySaved, setOnlySaved] = useState(false);
  const [hosp, setHosp] = useState(applied.hospital);
  useEffect(() => { setHosp(applied.hospital); }, [applied.hospital]);
  const [seen, setSeen] = useState<string[]>([]);
  const saved = useSavedDoctors();
  useEffect(() => {
    setSeen((s) => { const n = Array.from(new Set([...s, ...doctors.map((d) => d.hospitalAffiliation).filter(Boolean)])).slice(0, 80); return n.length === s.length ? s : n; });
  }, [doctors]);
  const go = (p: Partial<DocFilters>) => { const n = { ...f, ...p }; setF(n); onApply(n); };
  const [showLoc, setShowLoc] = useState(false);
  useEffect(() => { const h = () => setShowLoc(true); window.addEventListener("tshastho:change-location", h); return () => window.removeEventListener("tshastho:change-location", h); }, []);
  const reset = () => { const n = { ...EMPTY_FILTERS, near: f.near }; setF(n); setHosp(""); setOnlySaved(false); if (onReset) onReset(); else onApply(n); };
  const pickDivision = (slug: string) => { setDivision(slug); if (!slug) go({ near: "" }); else if (f.near && districtBySlug(f.near)?.division !== slug) go({ near: "" }); };
  const nearD = f.near ? districtBySlug(f.near) : undefined;
  const nearDiv = nearD ? divisionBySlug(nearD.division) : undefined;
  const specs = Array.from(new Set([...COMMON_SPECIALTIES, ...doctors.map((d) => d.specialty).filter((x) => !isJunkSpecialty(x))])).slice(0, 90);
  if (f.specialty && !specs.includes(f.specialty)) specs.unshift(f.specialty);
  const feeOpts = FEES.includes(f.maxFee) || !f.maxFee ? FEES : [f.maxFee, ...FEES];
  const nFilters = [f.hospital, f.gender, f.minExp, f.minRating, f.maxFee, f.minFee, f.online, f.mode !== "all"].filter(Boolean).length;
  const chip = (on: boolean) => `h-10 px-4 rounded-full text-[13px] font-bold border whitespace-nowrap flex items-center gap-1.5 transition active:scale-95 ${on ? "bg-blue-600 border-blue-600 text-white shadow-sm" : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"}`;
    const shown = onlySaved ? doctors.filter((d) => saved.has(d.id)) : doctors;

  return (
    <div className="min-h-screen pb-40 overflow-x-hidden bg-[linear-gradient(180deg,#dbeafe_0%,#eff6ff_34%,#f8fafc_100%)] dark:bg-[linear-gradient(180deg,#020617_0%,#0f172a_34%,#020617_100%)] [color-scheme:light] dark:[color-scheme:dark]">
      <MobileTopBar />

      {/* Banner */}
      <section className="relative overflow-hidden bg-gradient-to-r from-white dark:from-slate-900 via-sky-50 dark:via-slate-900 to-sky-200 dark:to-slate-800">
        <Art src="/images/dash/banner-bg.webp" className="absolute inset-0 h-full w-full object-cover" fallback={<img src="/images/hero-bg.webp" alt="" aria-hidden className="absolute inset-0 h-full w-full object-cover" />} />
        <div className="absolute inset-y-0 start-0 w-[80%] bg-gradient-to-r from-white/95 dark:from-slate-950/95 via-white/70 dark:via-slate-950/70 to-transparent rtl:bg-gradient-to-l" />
        <Art src="/images/dash/banner-doctor.webp" className="absolute bottom-10 end-[-8%] h-[74%] w-auto max-w-none" />
        <div className="relative z-10 px-4 pt-5 pb-[52px]">
          <h1 className="max-w-[68%] text-[27px] leading-[1.08] font-black text-slate-900 dark:text-slate-50">{L("Find the Right Doctor", "সঠিক ডাক্তার খুঁজুন")}<br />{L("for", "ভালো স্বাস্থ্যের")} <span className="text-emerald-600 dark:text-emerald-400">{L("Better Health", "জন্য")}</span></h1>
          <p className="mt-2 max-w-[58%] text-[13px] leading-snug font-semibold text-slate-700 dark:text-slate-200">{L("Search doctors, book appointments, and consult online.", "ডাক্তার খুঁজুন, অ্যাপয়েন্টমেন্ট বুক করুন এবং অনলাইনে পরামর্শ নিন।")}</p>
          <div className="mt-4 -mx-1 px-1 flex gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <button type="button" onClick={() => go({ mode: f.mode === "booking" ? "all" : "booking" })} className={`shrink-0 h-9 px-2.5 rounded-full text-[12px] font-bold flex items-center gap-1.5 shadow-sm border ${f.mode === "booking" ? "bg-blue-600 text-white border-blue-600" : "bg-white/95 dark:bg-slate-900/95 text-slate-800 dark:text-slate-100 border-white dark:border-slate-800"}`}><Zap size={15} className={f.mode === "booking" ? "" : "text-blue-600 dark:text-blue-400"} />{L("Quick Booking", "দ্রুত বুকিং")}</button>
            <button type="button" onClick={() => go({ online: !f.online })} className={`shrink-0 h-9 px-2.5 rounded-full text-[12px] font-bold flex items-center gap-1.5 shadow-sm border ${f.online ? "bg-blue-600 text-white border-blue-600" : "bg-white/95 dark:bg-slate-900/95 text-slate-800 dark:text-slate-100 border-white dark:border-slate-800"}`}><Video size={15} className={f.online ? "" : "text-blue-600 dark:text-blue-400"} />{L("Video Call", "ভিডিও কল")}</button>
          </div>
        </div>
      </section>

      {/* Search + quick pickers */}
      <section className="relative -mt-9 mx-3 rounded-[24px] bg-white/95 dark:bg-slate-900/95 backdrop-blur border border-white dark:border-slate-800 shadow-[0_10px_34px_rgba(30,64,175,0.14)] p-3 space-y-3">
        <form onSubmit={(e) => { e.preventDefault(); onApply(f); }} className="flex items-center gap-2">
          <label className="relative flex-1 min-w-0">
            <Search size={20} className="absolute start-3.5 top-1/2 -translate-y-1/2 text-blue-600 dark:text-blue-400 pointer-events-none" />
            <input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder={L("Search doctors, specialities...", "ডাক্তার, বিশেষজ্ঞতা খুঁজুন...")} enterKeyHint="search"
              className="w-full h-12 ps-11 pe-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[15px] text-slate-800 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </label>
          <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={L("Advanced Filters", "বিস্তারিত ফিল্টার")} className={`relative h-12 w-12 shrink-0 rounded-2xl flex items-center justify-center shadow-md active:scale-95 transition ${open ? "bg-blue-800 text-white" : "bg-blue-600 text-white shadow-blue-600/30"}`}>
            <SlidersHorizontal size={21} />
            {nFilters > 0 && <span className="absolute -top-1.5 -end-1.5 min-w-[19px] h-[19px] px-1 rounded-full bg-emerald-500 text-white text-[11px] font-bold flex items-center justify-center ring-2 ring-white dark:ring-slate-900">{num(nFilters)}</span>}
          </button>
        </form>

        <div className="grid grid-cols-3 gap-2">
          <Pick icon={<Stethoscope size={16} />} label={L("Specialty", "বিশেষজ্ঞতা")} shown={f.specialty ? spec(f.specialty) : L("Any", "যেকোনো")} active={!!f.specialty}>
            <select aria-label={L("Specialty", "বিশেষজ্ঞতা")} value={f.specialty} onChange={(e) => go({ specialty: e.target.value })} className={sel}>
              <option value="">{L("Any Specialty", "যেকোনো বিশেষজ্ঞতা")}</option>{specs.map((s) => <option key={s} value={s}>{spec(s)}</option>)}
            </select>
          </Pick>
          <Pick icon={<MapPin size={16} />} label={L("Filter by district", "জেলা দিয়ে ছাঁকুন")} shown={f.city ? city(f.city) : L("All", "সব")} active={!!f.city}>
            <select aria-label={L("Filter by district", "জেলা দিয়ে ছাঁকুন")} value={f.city} onChange={(e) => go({ city: e.target.value })} className={sel}>
              <option value="">{L("All Bangladesh", "সারা বাংলাদেশ")}</option>{districtOptgroups(bn, "en")}
            </select>
          </Pick>
          <Pick icon={<Calendar size={16} />} label={L("Visit", "ভিজিটের ধরন")} shown={f.online ? L("Video Call", "ভিডিও কল") : L("Any", "যেকোনো")} active={f.online}>
            <select aria-label={L("Consultation", "পরামর্শ")} value={f.online ? "online" : ""} onChange={(e) => go({ online: e.target.value === "online" })} className={sel}>
              <option value="">{L("Any", "যেকোনো")}</option><option value="online">{L("Online (Video)", "অনলাইন (ভিডিও)")}</option>
            </select>
          </Pick>
        </div>

        {locationPrompt}
        {(!f.near || showLoc) && (
        <div data-location-selector className="grid grid-cols-2 gap-2">
          <Pick icon={<MapPin size={16} />} label={L("Your division", "আপনার বিভাগ")} shown={division ? (bn ? `${divisionBySlug(division)?.bn || ""} বিভাগ` : `${divisionBySlug(division)?.en || ""} Division`) : L("All Bangladesh", "সারা বাংলাদেশ")} active={!!division}>
            <select aria-label={L("Your division", "আপনার বিভাগ")} value={division} onChange={(e) => pickDivision(e.target.value)} className={sel}>
              <option value="">{L("All Bangladesh", "সারা বাংলাদেশ")}</option>
              {DIVISIONS.map((div) => <option key={div.slug} value={div.slug}>{bn ? `${div.bn} বিভাগ` : `${div.en} Division`}</option>)}
            </select>
          </Pick>
          <Pick icon={<MapPin size={16} />} label={L("Your district", "আপনার জেলা")} shown={nearD ? (bn ? nearD.bn : nearD.en) : L("Choose district", "জেলা বেছে নিন")} active={!!nearD}>
            <select aria-label={L("Your district", "আপনার জেলা")} value={f.near} onChange={(e) => go({ near: e.target.value })} className={sel}>
              <option value="">{L("Choose your district", "আপনার জেলা বেছে নিন")}</option>
              {division
                ? districtsOfDivision(division).map((d) => <option key={d.slug} value={d.slug}>{bn ? d.bn : d.en}</option>)
                : districtOptgroups(bn, "slug")}
            </select>
          </Pick>
        </div>
        )}

        <button type="button" onClick={() => onApply(f)} className="w-full h-[52px] rounded-2xl bg-gradient-to-r from-emerald-700 to-emerald-500 text-white font-extrabold text-[16px] flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/25 active:scale-[0.99]">
          <Search size={20} />{L("Search", "খুঁজুন")}
        </button>
      </section>

      {/* Advanced filters */}
      <section className="mx-3 mt-3 rounded-[22px] bg-blue-50/80 dark:bg-slate-900/80 border border-blue-100 dark:border-blue-900 overflow-hidden">
        <div className="h-[54px] pe-3 ps-4 flex items-center gap-2">
          <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex-1 min-w-0 h-full flex items-center gap-2.5 text-start">
            <SlidersHorizontal size={20} className="text-blue-600 dark:text-blue-400 shrink-0" />
            <span className="flex-1 text-[16px] font-extrabold text-slate-900 dark:text-slate-50 truncate">{L("Advanced Filters", "বিস্তারিত ফিল্টার")}</span>
          </button>
          <button type="button" onClick={reset} className="shrink-0 flex items-center gap-1 text-[13px] font-bold text-blue-600 dark:text-blue-400 h-10 px-1"><RefreshCw size={14} />{L("Reset All", "সব রিসেট করুন")}</button>
          <button type="button" onClick={() => setOpen(!open)} aria-label={L("Advanced Filters", "বিস্তারিত ফিল্টার")} className="shrink-0 h-10 w-8 flex items-center justify-center"><ChevronDown size={20} className={`text-slate-700 dark:text-slate-200 transition ${open ? "rotate-180" : ""}`} /></button>
        </div>
        {open && (
          <div className="px-3 pb-3.5 space-y-3">
            <div className="grid grid-cols-2 min-[430px]:grid-cols-4 gap-2">
              <Pick icon={<User size={16} />} label={L("Gender", "লিঙ্গ")} shown={f.gender === "MALE" ? L("Male", "পুরুষ") : f.gender === "FEMALE" ? L("Female", "নারী") : L("Any", "যেকোনো")} active={!!f.gender}>
                <select aria-label={L("Gender", "লিঙ্গ")} value={f.gender} onChange={(e) => go({ gender: e.target.value })} className={sel}>
                  <option value="">{L("Any", "যেকোনো")}</option><option value="MALE">{L("Male", "পুরুষ")}</option><option value="FEMALE">{L("Female", "নারী")}</option>
                </select>
              </Pick>
              <Pick icon={<Briefcase size={16} />} label={L("Experience", "অভিজ্ঞতা")} shown={f.minExp ? `${num(f.minExp)}+ ${L("years", "বছর")}` : L("Any Experience", "যেকোনো অভিজ্ঞতা")} active={!!f.minExp}>
                <select aria-label={L("Experience", "অভিজ্ঞতা")} value={f.minExp} onChange={(e) => go({ minExp: e.target.value })} className={sel}>
                  <option value="">{L("Any Experience", "যেকোনো অভিজ্ঞতা")}</option>{[5, 10, 15, 20].map((n) => <option key={n} value={n}>{num(n)}+ {L("years", "বছর")}</option>)}
                </select>
              </Pick>
              <Pick icon={<span className="text-[15px] leading-none font-black">৳</span>} label={L("Fee", "ফি")} shown={f.maxFee ? `≤ ৳${num(f.maxFee)}` : L("Any", "যেকোনো")} active={!!f.maxFee}>
                <select aria-label={L("Fee", "ফি")} value={f.maxFee} onChange={(e) => go({ maxFee: e.target.value, minFee: "" })} className={sel}>
                  <option value="">{L("Any", "যেকোনো")}</option>{feeOpts.map((n) => <option key={n} value={n}>≤ ৳{num(n)}</option>)}
                </select>
              </Pick>
            </div>
            <label className={`rounded-2xl border px-3 py-2 flex items-center gap-2.5 ${f.hospital ? "bg-blue-50 dark:bg-blue-950/60 border-blue-300 dark:border-blue-700" : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700"}`}>
              <Building2 size={18} className="text-blue-600 dark:text-blue-400 shrink-0" />
              <span className="min-w-0 flex-1">
                <span className="block text-[11.5px] font-extrabold text-slate-800 dark:text-slate-100">{L("Hospital", "হাসপাতাল")}</span>
                <input list="dm-hosp" value={hosp} onChange={(e) => setHosp(e.target.value)} onBlur={() => { if (hosp.trim() !== f.hospital) go({ hospital: hosp.trim() }); }}
                  onKeyDown={(e) => { if (e.key === "Enter") { (e.target as HTMLInputElement).blur(); } }} placeholder={L("Any hospital or clinic", "যেকোনো হাসপাতাল বা ক্লিনিক")} enterKeyHint="done"
                  className="w-full bg-transparent text-[13px] text-slate-700 dark:text-slate-200 placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-none" />
              </span>
              {hosp && <button type="button" aria-label={L("Clear", "মুছুন")} onClick={() => { setHosp(""); go({ hospital: "" }); }} className="h-8 w-8 shrink-0 rounded-full text-slate-500 dark:text-slate-400 text-lg leading-none">×</button>}
              <datalist id="dm-hosp">{seen.map((h) => <option key={h} value={h} />)}</datalist>
            </label>
            <div className="flex gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden -mx-0.5 px-0.5">
              {([["all", "All"], ["booking", "Online Booking"], ["directory", "Directory Only"]] as const).map(([k, l]) => (
                <button key={k} type="button" onClick={() => go({ mode: k })} className={chip(f.mode === k)}>{L(l, k === "all" ? "সব" : k === "booking" ? "অনলাইন বুকিং" : "শুধু ডিরেক্টরি")}</button>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Results */}
      <div className="mx-3 mt-4 flex items-center justify-between gap-3">
        <h2 className="text-[16px] font-extrabold text-slate-900 dark:text-slate-50 min-w-0 flex-1 truncate">{filterLoading ? L("Loading doctors…", "ডাক্তার লোড হচ্ছে…") : <>{num(total)} {total === 1 ? L("Doctor", "ডাক্তার") : L("Doctors", "ডাক্তার")} <span className="font-semibold text-slate-600 dark:text-slate-300">{L("found", "পাওয়া গেছে")}</span></>}</h2>
        <button type="button" onClick={() => setOnlySaved(!onlySaved)} aria-pressed={onlySaved} aria-label={L("Saved doctors", "সংরক্ষিত ডাক্তার")} className={`shrink-0 h-10 px-3 rounded-full border shadow-sm flex items-center gap-1.5 text-[13px] font-bold ${onlySaved ? "bg-red-50 dark:bg-red-950/60 border-red-200 dark:border-red-900 text-red-600 dark:text-red-400" : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"}`}><Heart size={16} className={onlySaved ? "fill-red-500 text-red-500" : "text-slate-500 dark:text-slate-400"} />{num(saved.ids.length)}</button>
        <label className="relative shrink-0 h-10 pl-3.5 pr-3 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-sm flex items-center gap-1.5 text-[13px]">
          <span className="text-slate-500 dark:text-slate-400">{L("Sort", "সাজান")}:</span>
          <b className="text-slate-800 dark:text-slate-100">{({ rating: L("Best Match", "সেরা মিল"), experience: L("Experience", "অভিজ্ঞতা"), fee_low: L("Fee ↑", "ফি ↑"), fee_high: L("Fee ↓", "ফি ↓") } as Record<string, string>)[applied.sort] || L("Best Match", "সেরা মিল")}</b>
          <ChevronDown size={14} className="text-slate-500 dark:text-slate-400" />
          <select aria-label={L("Sort", "সাজান")} value={applied.sort} onChange={(e) => go({ sort: e.target.value })} className={sel}>
            <option value="rating">{L("Best Match", "সেরা মিল")}</option><option value="experience">{L("Experience", "অভিজ্ঞতা")}</option><option value="fee_low">{L("Fee: Low to High", "ফি: কম থেকে বেশি")}</option><option value="fee_high">{L("Fee: High to Low", "ফি: বেশি থেকে কম")}</option>
          </select>
        </label>
      </div>

      <div className="mx-3 mt-3 space-y-3.5">
        {filterLoading ? (
          <div aria-busy="true" aria-label={L("Loading doctors", "ডাক্তার লোড হচ্ছে")} className="space-y-3.5">{[0,1,2,3].map((i) => <div key={i} className="h-[190px] rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 animate-pulse" />)}</div>
        ) : shown.length === 0 ? (
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 shadow-[0_8px_30px_rgba(30,64,175,0.08)] p-8 text-center text-slate-500 dark:text-slate-400">{onlySaved ? L("No saved doctors in this list. Tap the heart on a doctor to save.", "এই তালিকায় সংরক্ষিত ডাক্তার নেই। সংরক্ষণ করতে ডাক্তারের পাশের হৃদয় চিহ্নে চাপ দিন।") : L("No doctors found. Try a different name or specialty.", "কোনো ডাক্তার পাওয়া যায়নি। অন্য নাম বা বিশেষজ্ঞতা দিয়ে চেষ্টা করুন।")}</div>
        ) : shown.flatMap((d, i) => {
          const tier = f.near ? doctorTier(d) : null;
          const prevTier = i > 0 && f.near ? (doctorTier(shown[i - 1]) ?? 3) : null;
          const head = tier !== null && (i === 0 || (tier ?? 3) !== prevTier) ? (
            <h3 key={`tier-${tier}-${i}`} className="flex flex-wrap items-center gap-2 pt-2 text-[16px] font-extrabold text-slate-900 dark:text-slate-50">
              <MapPin size={18} className="text-teal-600 dark:text-teal-400" />{tierHeading(tier ?? 3, f.near, bn)}
              <span className="rounded-full bg-teal-50 dark:bg-teal-950/60 border border-teal-100 dark:border-teal-900 px-2.5 py-0.5 text-xs font-bold text-teal-700 dark:text-teal-300">{num(tierTotals?.[String(tier ?? 3)] ?? "")}</span>
            </h3>
          ) : null;
          const card = <MobileCard key={d.id} doc={d} saved={saved.has(d.id)} onSave={() => saved.toggle(d.id)} near={f.near} />;
          return head ? [head, card] : [card];
        })}
      </div>

      <div ref={sentinelRef} className="mx-3 h-12 flex items-center justify-center">
        {hasMore ? (
          <button type="button" onClick={onMore} disabled={loadingMore} className="h-11 px-7 rounded-full bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 text-sm font-bold shadow-sm disabled:opacity-60">{loadingMore ? L("Loading...", "লোড হচ্ছে...") : L("Load more doctors", "আরও ডাক্তার দেখুন")}</button>
        ) : !filterLoading && doctors.length > 0 && total > 24 ? <span className="text-sm text-slate-500 dark:text-slate-400">{L("All", "সব")} {num(total)} {L("doctors shown", "ডাক্তার দেখানো হয়েছে")}</span> : null}
      </div>

      {/* Help */}
      <section className="mx-3 mt-2 rounded-[24px] bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 shadow-[0_8px_28px_rgba(30,64,175,0.08)] p-4 flex items-center gap-3">
        <span className="h-12 w-12 shrink-0 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center"><Headset size={24} /></span>
        <div className="min-w-0 flex-1"><p className="font-extrabold text-slate-900 dark:text-slate-50 text-[15px] leading-tight">{L("Can't find the right doctor?", "সঠিক ডাক্তার খুঁজে পাচ্ছেন না?")}</p><p className="text-[13px] text-slate-600 dark:text-slate-300 mt-0.5">{L("Call our hotline and we will help you choose.", "আমাদের হটলাইনে কল করুন, আমরা বেছে নিতে সাহায্য করব।")}</p></div>
        <a href={`tel:${hotline}`} className="shrink-0 h-11 px-4 rounded-full bg-gradient-to-r from-emerald-600 to-teal-500 text-white font-bold text-[13px] flex items-center gap-1.5 shadow-md shadow-emerald-600/25"><Headset size={15} />{num(hotline)}</a>
      </section>
      <div className="mx-3 mt-3 flex items-center justify-center gap-1.5 text-[12px] text-slate-500 dark:text-slate-400"><ShieldCheck size={14} className="text-emerald-600 dark:text-emerald-400" />{L("Your data is secure and confidential", "আপনার তথ্য নিরাপদ ও গোপনীয়")}</div>
      <PatientBottomNav />
    </div>
  );
}
