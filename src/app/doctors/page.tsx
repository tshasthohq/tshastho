"use client";

import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/i18n/LanguageProvider";
import FindDoctorsMobile from "@/components/doctors/FindDoctorsMobile";
import FindDoctorsDesktop, { EMPTY_FILTERS, type DocFilters } from "@/components/doctors/FindDoctorsDesktop";

export default function DoctorsPage() {
  const { t } = useLanguage();
  const [doctors, setDoctors] = useState<any[]>([]);
  const [filtered, setFiltered] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [city, setCity] = useState("");
  const [mode, setMode] = useState<"all" | "booking" | "directory">("all");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [dSearch, setDSearch] = useState("");
  const [extra, setExtra] = useState({ specialty: "", gender: "", minExp: "", minRating: "", online: false, sort: "rating", minFee: "", maxFee: "", hospital: "" });
  const extraQs = Object.entries(extra).filter(([, v]) => v !== "" && v !== false).map(([k, v]) => `&${k}=${encodeURIComponent(String(v))}`).join("");
  const [loadingMore, setLoadingMore] = useState(false);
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
    const h = setTimeout(() => { setDSearch(search); setPage(1); }, 300);
    return () => clearTimeout(h);
  }, [search]);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("q");
    if (q) setSearch(q);
    setCity(new URLSearchParams(window.location.search).get("city") || "");
    const sp = new URLSearchParams(window.location.search).get("specialty");
    const hs = new URLSearchParams(window.location.search).get("hospital");
    if (sp || hs) setExtra((x) => ({ ...x, specialty: sp || x.specialty, hospital: (hs || x.hospital).slice(0, 80) }));
  }, []);
  const [loading, setLoading] = useState(true);
  const [hotlineNumber, setHotlineNumber] = useState("01737326555");

  useEffect(() => {
    fetch('/api/settings/public').then(res => res.json()).then(data => { if(data?.hotlineNumber) setHotlineNumber(data.hotlineNumber); }).catch(() => {});
    let ignore = false;
    setLoadingMore(true);
    fetch(`/api/doctors?mode=${mode}&q=${encodeURIComponent(dSearch)}&city=${encodeURIComponent(city)}${extraQs}&page=${page}&limit=24`)
      .then(res => res.json())
      .then(data => {
        if (ignore) return;
        setDoctors((prev: any[]) => {
          const list = data.doctors || [];
          if (page <= 1) return list;
          const seen = new Set(prev.map((d: any) => d.id));
          return [...prev, ...list.filter((d: any) => !seen.has(d.id))];
        });
        setFiltered(data.doctors || []);
        setPages(data.pages || 1);
        setTotal(data.total || 0);
        setLoadingMore(false);
        busyRef.current = false;
        setLoading(false);
      })
      .catch(() => { setLoading(false); setLoadingMore(false); busyRef.current = false; });
    return () => { ignore = true; };
  }, [mode, dSearch, page, city, extraQs]);

  useEffect(() => {
    const filterList = doctors.filter(d =>
      d.displayName?.toLowerCase().includes(search.toLowerCase()) ||
      d.licenseNumber?.toLowerCase().includes(search.toLowerCase()) ||
      d.specialty?.toLowerCase().includes(search.toLowerCase())
    );
    setFiltered(doctors);
  }, [search, doctors]);

  const applied: DocFilters = { ...EMPTY_FILTERS, name: search, city, mode, ...extra, online: extra.online };
  const applyFilters = (f: DocFilters) => {
    setSearch(f.name); setDSearch(f.name); setCity(f.city); setMode(f.mode);
    setExtra({ specialty: f.specialty, gender: f.gender, minExp: f.minExp, minRating: f.minRating, online: f.online, sort: f.sort, minFee: f.minFee, maxFee: f.maxFee, hospital: f.hospital.trim() });
    setPage(1);
  };
  const loadMore = () => { if (!busyRef.current && page < pages) { busyRef.current = true; setPage((p) => p + 1); } };

  if (loading) return <div className="p-10 text-center text-slate-500">{t("doc.loading")}</div>;

  return (
    <>
    <div className="hidden min-[960px]:block">
      <FindDoctorsDesktop doctors={doctors} total={total} hasMore={page < pages} loadingMore={loadingMore} onMore={loadMore} applied={applied} onApply={applyFilters} hotline={hotlineNumber} />
    </div>
    <div className="min-[960px]:hidden">
      <FindDoctorsMobile doctors={doctors} total={total} hasMore={page < pages} loadingMore={loadingMore} onMore={loadMore} applied={applied} onApply={applyFilters} hotline={hotlineNumber} sentinelRef={sentinelRef} />
    </div>
    </>
  );
}
