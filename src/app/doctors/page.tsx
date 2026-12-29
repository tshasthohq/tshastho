"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useLanguage } from "@/i18n/LanguageProvider";
import {
  canonicalDistrict, canonicalSpecialty,
  districtLandingPath, specialtyLandingPath,
} from "@/lib/doctor-seo";
import FindDoctorsMobile from "@/components/doctors/FindDoctorsMobile";
import { districtBySlug } from "@/lib/doctor-location";
import FindDoctorsDesktop, { EMPTY_FILTERS, type DocFilters } from "@/components/doctors/FindDoctorsDesktop";
import AutoLocationPrompt, { type NearSource } from "@/components/doctors/AutoLocationPrompt";

export default function DoctorsPage() {
  const { t, locale } = useLanguage();
  const bn = locale === "bn";
  const [doctors, setDoctors] = useState<any[]>([]);
  const [filtered, setFiltered] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [city, setCity] = useState("");
  // Patient's own district slug: tier ordering only, remembered in
  // localStorage and mirrored to ?near= so refresh/share keep it.
  const [near, setNear] = useState("");
  const [nearSource, setNearSource] = useState<NearSource>("");
  const [mode, setMode] = useState<"all" | "booking" | "directory">("all");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [tierTotals, setTierTotals] = useState<Record<string, number> | undefined>(undefined);
  const [filterLoading, setFilterLoading] = useState(false);
  const [dSearch, setDSearch] = useState("");
  const [extra, setExtra] = useState({ specialty: "", gender: "", minExp: "", minRating: "", online: false, sort: "rating", minFee: "", maxFee: "", hospital: "" });
  const extraQs = Object.entries(extra).filter(([, v]) => v !== "" && v !== false).map(([k, v]) => `&${k}=${encodeURIComponent(String(v))}`).join("");
  const [loadingMore, setLoadingMore] = useState(false);
  // False until the URL query (filters + ?page=) has been read, so the
  // first fetch already uses them instead of fetching page 1 and then
  // appending the preserved page onto it.
  const [ready, setReady] = useState(false);
  const busyRef = useRef(false);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const io = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting && !busyRef.current && page < pages) {
        busyRef.current = true;
        setPage((p) => p + 1);
      }
    }, { rootMargin: "500px" });
    io.observe(el);
    return () => io.disconnect();
  }, [page, pages, doctors.length]);
  useEffect(() => {
    // Already-synced search (URL parse / Apply) must not reset the
    // preserved ?page= back to 1; only fresh typing does.
    if (search === dSearch) return;
    const h = setTimeout(() => {
      setDSearch(search); setPage(1);
      const params = new URLSearchParams(window.location.search);
      if (search.trim()) params.set("q", search.trim());
      else params.delete("q");
      params.delete("page");
      const qs = params.toString();
      window.history.replaceState(null, "", qs ? `/doctors?${qs}` : "/doctors");
    }, 300);
    return () => clearTimeout(h);
  }, [search, dSearch]);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const q = params.get("q") || "";
    if (q) { setSearch(q); setDSearch(q); }
    // ?district=rajshahi (slug/EN/BN) is an alias of the city filter —
    // shared/SEO links use it, it must not be silently ignored.
    const districtParam = params.get("district") || "";
    const districtTerm = districtParam ? canonicalDistrict(districtParam) : null;
    const cityParam = params.get("city") || (districtTerm && !districtTerm.junk ? districtTerm.label : "");
    setCity(districtBySlug(cityParam.toLowerCase())?.en || cityParam);
    if (districtParam) {
      params.delete("district");
      if (cityParam) params.set("city", districtBySlug(cityParam.toLowerCase())?.en || cityParam);
      const qsD = params.toString();
      window.history.replaceState(null, "", qsD ? `/doctors?${qsD}` : "/doctors");
    }
    const nearParam = (params.get("near") || "").toLowerCase();
    let storedNear = "";
    try { storedNear = (localStorage.getItem("tshastho_near_district") || "").toLowerCase(); } catch { /* private mode */ }
    const initialNear = districtBySlug(nearParam) ? nearParam : districtBySlug(storedNear) ? storedNear : "";
    setNear(initialNear);
    try {
      const src = localStorage.getItem("tshastho_near_source");
      if (initialNear && (src === "auto" || src === "manual")) setNearSource(src);
    } catch { /* private mode */ }
    if (initialNear && nearParam !== initialNear) {
      params.set("near", initialNear);
      const qs0 = params.toString();
      window.history.replaceState(null, "", qs0 ? `/doctors?${qs0}` : "/doctors");
    } else if (!initialNear && nearParam) {
      params.delete("near");
      const qs0 = params.toString();
      window.history.replaceState(null, "", qs0 ? `/doctors?${qs0}` : "/doctors");
    }
    const modeParam = params.get("mode");
    if (modeParam === "booking" || modeParam === "directory") setMode(modeParam);
    setExtra((x) => ({
      ...x,
      specialty: params.get("specialty") || "",
      gender: params.get("gender") || "",
      minExp: params.get("minExp") || "",
      minRating: params.get("minRating") || "",
      online: params.get("online") === "true",
      sort: params.get("sort") || "rating",
      minFee: params.get("minFee") || "",
      maxFee: params.get("maxFee") || "",
      hospital: (params.get("hospital") || "").slice(0, 80),
    }));
    const p = Math.floor(Number(params.get("page")));
    if (p > 1) setPage(p);
    setReady(true);
  }, []);
  // Keep ?page= in the URL as infinite scroll advances, preserving
  // every filter/tracking param, so refresh/share lands on the same
  // pagination state instead of silently restarting at page 1.
  useEffect(() => {
    if (!ready) return;
    const params = new URLSearchParams(window.location.search);
    if (page > 1) params.set("page", String(page));
    else params.delete("page");
    const qs = params.toString();
    window.history.replaceState(null, "", qs ? `/doctors?${qs}` : "/doctors");
  }, [page, ready]);
  const [loading, setLoading] = useState(true);
  const [hotlineNumber, setHotlineNumber] = useState("01737326555");

  // Which filter set + how many pages are already loaded, so a reload
  // landing on ?page=3 fetches pages 1..3 cumulatively (not just page
  // 3), while Load More only fetches the next page.
  const loadedRef = useRef<{ key: string; through: number }>({ key: "", through: 0 });
  useEffect(() => {
    if (!ready) return;
    fetch('/api/settings/public').then(res => res.json()).then(data => { if(data?.hotlineNumber) setHotlineNumber(data.hotlineNumber); }).catch(() => {});
    let ignore = false;
    setLoadingMore(true);
    // Filter/area changed (not Load More): show skeleton, never stale
    // previous cards under new headings.
    if (loadedRef.current.key && loadedRef.current.key !== [mode, dSearch, city, near, extraQs].join("|")) setFilterLoading(true);
    const filterKey = [mode, dSearch, city, near, extraQs].join("|");
    const prevLoaded = loadedRef.current;
    const fromPage = prevLoaded.key === filterKey && prevLoaded.through >= 1 && prevLoaded.through < page
      ? prevLoaded.through + 1
      : 1;
    const pageNos = Array.from({ length: page - fromPage + 1 }, (_, i) => fromPage + i);
    Promise.all(pageNos.map((pn) =>
      fetch(`/api/doctors?mode=${mode}&q=${encodeURIComponent(dSearch)}&city=${encodeURIComponent(city)}${near ? `&near=${encodeURIComponent(near)}` : ""}${extraQs}&page=${pn}&limit=24`)
        .then((res) => res.json())
    ))
      .then((results) => {
        if (ignore) return;
        const fresh = results.flatMap((data) => data.doctors || []);
        const last = results[results.length - 1] || {};
        setDoctors((prev: any[]) => {
          const base = fromPage <= 1 ? [] : prev;
          const seen = new Set(base.map((d: any) => d.id));
          return [...base, ...fresh.filter((d: any) => !seen.has(d.id))];
        });
        setFiltered(fresh);
        setPages(last.pages || 1);
        setTotal(last.total || 0);
        setTierTotals(last.tierTotals);
        loadedRef.current = { key: filterKey, through: page };
        setLoadingMore(false);
        setFilterLoading(false);
        busyRef.current = false;
        setLoading(false);
      })
      .catch(() => { setLoading(false); setLoadingMore(false); setFilterLoading(false); busyRef.current = false; });
    return () => { ignore = true; };
  }, [mode, dSearch, page, city, near, extraQs, ready]);

  useEffect(() => {
    const filterList = doctors.filter(d =>
      d.displayName?.toLowerCase().includes(search.toLowerCase()) ||
      d.licenseNumber?.toLowerCase().includes(search.toLowerCase()) ||
      d.specialty?.toLowerCase().includes(search.toLowerCase())
    );
    setFiltered(doctors);
  }, [search, doctors]);

  const applied: DocFilters = useMemo(() => ({ ...EMPTY_FILTERS, name: search, city, mode, ...extra, online: extra.online, near }), [search, city, mode, extra, near]);
  const applyFilters = (f: DocFilters) => {
    setSearch(f.name); setDSearch(f.name); setCity(f.city); setMode(f.mode); setNear(f.near);
    setNearSource(f.near ? "manual" : "");
    try {
      if (f.near) { localStorage.setItem("tshastho_near_district", f.near); localStorage.setItem("tshastho_near_source", "manual"); }
      else { localStorage.removeItem("tshastho_near_district"); localStorage.removeItem("tshastho_near_source"); }
    } catch { /* private mode */ }
    setExtra({ specialty: f.specialty, gender: f.gender, minExp: f.minExp, minRating: f.minRating, online: f.online, sort: f.sort, minFee: f.minFee, maxFee: f.maxFee, hospital: f.hospital.trim() });
    setPage(1);
    // Reflect the applied filters in the URL (shareable / refresh-safe),
    // keeping unknown params (utm_*) and dropping ?page= with the reset.
    const params = new URLSearchParams(window.location.search);
    for (const k of ["q", "city", "district", "mode", "specialty", "gender", "minExp", "minRating", "online", "sort", "minFee", "maxFee", "hospital", "page", "near"]) params.delete(k);
    const put = (k: string, v: string) => { if (v) params.set(k, v); };
    put("q", f.name.trim());
    put("city", f.city);
    if (f.mode !== "all") params.set("mode", f.mode);
    put("specialty", f.specialty);
    put("gender", f.gender);
    put("minExp", f.minExp);
    put("minRating", f.minRating);
    if (f.online) params.set("online", "true");
    if (f.sort && f.sort !== "rating") params.set("sort", f.sort);
    put("minFee", f.minFee);
    put("maxFee", f.maxFee);
    put("hospital", f.hospital.trim());
    put("near", f.near);
    const qs = params.toString();
    window.history.replaceState(null, "", qs ? `/doctors?${qs}` : "/doctors");
  };
  // Reset All clears search/filters ONLY — the patient's area stays
  // (separate "Clear area" in the location bar removes it), so ranking
  // never silently changes. Header search box clears too.
  const resetAll = () => {
    setSearch(""); setDSearch(""); setCity(""); setMode("all");
    setExtra({ specialty: "", gender: "", minExp: "", minRating: "", online: false, sort: "rating", minFee: "", maxFee: "", hospital: "" });
    setPage(1);
    window.dispatchEvent(new CustomEvent("tshastho:clear-header-search"));
    const params = new URLSearchParams(window.location.search);
    for (const k of ["q", "city", "district", "mode", "specialty", "gender", "minExp", "minRating", "online", "sort", "minFee", "maxFee", "hospital", "page"]) params.delete(k);
    if (near) params.set("near", near);
    const qs = params.toString();
    window.history.replaceState(null, "", qs ? `/doctors?${qs}` : "/doctors");
  };
  // Browser tab title follows the language toggle. v6: read the toggle
  // cookie directly too (locale state can lag on reload) and re-apply
  // briefly, since server metadata/hydration can overwrite the title
  // after mount — that left an English tab in Bangla mode on reload.
  useEffect(() => {
    const apply = () => {
      const cookieBn = document.cookie.split(";").some((c) => c.trim() === "tshastho_lang=bn");
      document.title = bn || cookieBn
        ? "বাংলাদেশে ডাক্তার খুঁজুন | Tshastho"
        : "Find Doctors in Bangladesh | Tshastho";
    };
    apply();
    const timers = [300, 1000, 2500].map((ms) => setTimeout(apply, ms));
    return () => timers.forEach(clearTimeout);
  }, [bn]);
  const loadMore = () => { if (!busyRef.current && page < pages) { busyRef.current = true; setPage((p) => p + 1); } };

  // Crawlable SEO landing URLs for the active specialty/district
  // filters (canonical slug, current ?page= preserved), plus the two
  // hub pages so /doctors always links into the landing tree. Junk
  // filter values get no landing link (helpers return null).
  const specialtyPath = specialtyLandingPath(extra.specialty, { page });
  const districtPath = districtLandingPath(city, { page });
  const specTerm = extra.specialty ? canonicalSpecialty(extra.specialty) : null;
  const distTerm = city ? canonicalDistrict(city) : null;
  // Premium browse section — page-er ekdom upore (header-er age) stray
  // chips na; hero/search/list-er pore ekta sajano section hisebe thake,
  // ar label sobsomoy current language (EN mode-e English, BN mode-e Bangla).
  const seoNav = (
    <section aria-label={bn ? "বিশেষজ্ঞতা ও জেলা অনুযায়ী ডাক্তার" : "Doctors by specialty and district"} className="mx-auto w-full max-w-6xl px-4 pb-36 pt-2">
      <div className="rounded-3xl border border-teal-100 dark:border-teal-900 bg-gradient-to-br from-teal-50 dark:from-slate-900 via-white dark:via-slate-900 to-emerald-50 dark:to-slate-900 p-5 shadow-[0_12px_40px_rgba(13,148,136,0.10)] sm:p-6">
        <h2 className="text-base font-bold text-slate-900 dark:text-slate-50 sm:text-lg">
          {bn ? "বিশেষজ্ঞতা বা জেলা অনুযায়ী ডাক্তার খুঁজুন" : "Browse doctors by specialty or district"}
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {bn ? "আপনার এলাকার ও প্রয়োজনীয় বিভাগের ডাক্তারদের তালিকা এক ক্লিকে দেখুন।" : "Jump straight to doctors in your area or the specialty you need."}
        </p>
        <nav className="mt-4 flex flex-wrap items-center gap-2 text-sm">
          {specialtyPath && specTerm && (
            <Link href={specialtyPath} className="rounded-full bg-teal-700 px-4 py-2 font-semibold text-white shadow-sm transition hover:bg-teal-800">
              {bn ? `${specTerm.bn} ডাক্তার — সব দেখুন` : `View all ${specTerm.label} doctors`}
            </Link>
          )}
          {districtPath && distTerm && (
            <Link href={districtPath} className="rounded-full bg-teal-700 px-4 py-2 font-semibold text-white shadow-sm transition hover:bg-teal-800">
              {bn ? `${distTerm.bn}র ডাক্তার — সব দেখুন` : `View all doctors in ${distTerm.label}`}
            </Link>
          )}
          <Link href="/doctors/specialty" className="rounded-full border border-teal-200 dark:border-teal-800 bg-white dark:bg-slate-900 px-4 py-2 font-semibold text-teal-700 dark:text-teal-300 shadow-sm transition hover:border-teal-400 hover:bg-teal-50 dark:hover:bg-teal-950">
            {bn ? "বিশেষজ্ঞতা অনুযায়ী ডাক্তার" : "Doctors by specialty"}
          </Link>
          <Link href="/doctors/district" className="rounded-full border border-teal-200 dark:border-teal-800 bg-white dark:bg-slate-900 px-4 py-2 font-semibold text-teal-700 dark:text-teal-300 shadow-sm transition hover:border-teal-400 hover:bg-teal-50 dark:hover:bg-teal-950">
            {bn ? "জেলা অনুযায়ী ডাক্তার" : "Doctors by district"}
          </Link>
        </nav>
      </div>
    </section>
  );

  // Auto-detected (or re-detected) district: same ranking as manual,
  // remembered as district slug + source only, never coordinates.
  const selectNear = (slug: string, source: NearSource) => {
    setNear(slug); setNearSource(source); setPage(1);
    try {
      if (slug) { localStorage.setItem("tshastho_near_district", slug); localStorage.setItem("tshastho_near_source", source); }
      else { localStorage.removeItem("tshastho_near_district"); localStorage.removeItem("tshastho_near_source"); }
    } catch { /* private mode */ }
    const params = new URLSearchParams(window.location.search);
    if (slug) params.set("near", slug); else params.delete("near");
    params.delete("page");
    const qs = params.toString();
    window.history.replaceState(null, "", qs ? `/doctors?${qs}` : "/doctors");
  };
  const locationPrompt = <AutoLocationPrompt near={near} source={nearSource} onSelect={selectNear} />;

  if (loading) return <div className="p-10 pb-36 text-center text-slate-500 dark:text-slate-400">{t("doc.loading")}</div>;

  return (
    <>
    <div className="hidden min-[960px]:block">
      <FindDoctorsDesktop locationPrompt={locationPrompt} doctors={doctors} total={total} tierTotals={tierTotals} filterLoading={filterLoading} hasMore={page < pages} loadingMore={loadingMore} onMore={loadMore} applied={applied} onApply={applyFilters} onReset={resetAll} hotline={hotlineNumber} />
    </div>
    <div className="min-[960px]:hidden">
      <FindDoctorsMobile locationPrompt={locationPrompt} doctors={doctors} total={total} tierTotals={tierTotals} filterLoading={filterLoading} hasMore={page < pages} loadingMore={loadingMore} onMore={loadMore} applied={applied} onApply={applyFilters} onReset={resetAll} hotline={hotlineNumber} sentinelRef={sentinelRef} />
    </div>
    {seoNav}
    </>
  );
}
