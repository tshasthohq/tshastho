"use client";
// Privacy-first auto location for /doctors:
// - No silent permission prompt: geolocation runs ONLY after the
//   patient taps "Location on korun / Turn on location".
// - Coordinates stay in the browser; only the matched district slug
//   (+ source auto/manual) is remembered. Precise location is never
//   stored or sent to the server.
// - Manual division->district choice always overrides auto-detect.
import { useEffect, useState } from "react";
import { LocateFixed, MapPin, RefreshCw, X } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";
import { districtBySlug, divisionBySlug, nearestDistrict } from "@/lib/doctor-location";

export type NearSource = "auto" | "manual" | "";
const DISMISS_KEY = "tshastho_location_prompt_dismissed";

function scrollToSelector() {
  window.dispatchEvent(new Event("tshastho:change-location"));
  const els = Array.from(document.querySelectorAll<HTMLElement>("[data-location-selector]"));
  const visible = els.find((el) => el.offsetParent !== null) || els[0];
  if (!visible) return;
  visible.scrollIntoView({ behavior: "smooth", block: "center" });
  const sel = visible.querySelector<HTMLSelectElement>("select");
  window.setTimeout(() => sel?.focus({ preventScroll: true }), 450);
}

export default function AutoLocationPrompt({
  near, source, onSelect,
}: {
  near: string;
  source: NearSource;
  onSelect: (slug: string, source: NearSource) => void;
}) {
  // Single location UI: this bar is the only always-visible location
  // element; division/district selectors appear only while changing.
  const { locale } = useLanguage();
  const bn = locale === "bn";
  const L = (en: string, b: string) => (bn ? b : en);
  const [dismissed, setDismissed] = useState(true); // until storage read
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [justDetected, setJustDetected] = useState("");

  useEffect(() => {
    const read = () => {
      try { setDismissed(localStorage.getItem(DISMISS_KEY) === "1"); }
      catch { setDismissed(false); }
    };
    read();
    window.addEventListener("tshastho:location-prompt", read);
    return () => window.removeEventListener("tshastho:location-prompt", read);
  }, []);

  const dismiss = () => {
    setDismissed(true);
    try { localStorage.setItem(DISMISS_KEY, "1"); } catch { /* private mode */ }
    window.dispatchEvent(new Event("tshastho:location-prompt"));
  };

  const detect = () => {
    setMsg("");
    if (!("geolocation" in navigator)) {
      setMsg(L("Location is not available on this device. Please choose your district yourself.",
               "এই ডিভাইসে লোকেশন পাওয়া যাচ্ছে না। অনুগ্রহ করে নিজে জেলা বেছে নিন।"));
      return;
    }
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setBusy(false);
        const hit = nearestDistrict(pos.coords.latitude, pos.coords.longitude);
        // Coordinates are discarded here; only the district slug is kept.
        if (!hit || hit.distanceKm > 250) {
          setMsg(L("You seem to be outside Bangladesh, so we did not set an area. Please choose your district yourself.",
                   "আপনি বাংলাদেশের বাইরে আছেন মনে হচ্ছে, তাই এলাকা সেট করা হয়নি। অনুগ্রহ করে নিজে জেলা বেছে নিন।"));
          return;
        }
        setJustDetected(hit.district.slug);
        dismiss();
        onSelect(hit.district.slug, "auto");
      },
      () => {
        setBusy(false);
        setMsg(L("Location permission was not given. No problem — choose your division and district yourself below.",
                 "লোকেশনের অনুমতি দেওয়া হয়নি। সমস্যা নেই — নিচে নিজে বিভাগ ও জেলা বেছে নিন।"));
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 }
    );
  };

  const nearD = near ? districtBySlug(near) : undefined;
  const nearDiv = nearD ? divisionBySlug(nearD.division) : undefined;

  // Area already set (auto or manual): compact bar with change + re-detect.
  if (nearD) {
    return (
      <section aria-label={L("Your area", "আপনার এলাকা")}
        className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-[22px] border border-teal-100 dark:border-teal-900 bg-gradient-to-r from-teal-50 dark:from-slate-900 via-white dark:via-slate-900 to-emerald-50 dark:to-slate-900 p-4 shadow-[0_8px_30px_rgba(13,148,136,0.10)]">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#0456A8] via-[#0EA0A9] to-[#20B884] text-white">
          <MapPin size={19} />
        </span>
        <p className="min-w-[200px] flex-1 text-sm leading-snug text-slate-700 dark:text-slate-200">
          <b className="text-slate-900 dark:text-slate-50">
            {source === "auto" || justDetected === nearD.slug
              ? L(`Detected area: ${nearD.en}${nearDiv ? `, ${nearDiv.en} Division` : ""}`,
                  `শনাক্ত করা এলাকা: ${nearD.bn}${nearDiv ? `, ${nearDiv.bn} বিভাগ` : ""}`)
              : L(`Your area: ${nearD.en}${nearDiv ? `, ${nearDiv.en} Division` : ""}`,
                  `আপনার এলাকা: ${nearD.bn}${nearDiv ? `, ${nearDiv.bn} বিভাগ` : ""}`)}
          </b>{" "}
          {L("Doctors are sorted for your area: divisional city first, then your district and division.",
             "আপনার এলাকা অনুযায়ী সাজানো: আগে বিভাগীয় শহর, তারপর আপনার জেলা ও বিভাগ।")}
          {msg && <span className="mt-1 block font-semibold text-red-600 dark:text-red-400">{msg}</span>}
        </p>
        <button type="button" onClick={scrollToSelector}
          className="h-11 shrink-0 rounded-full border border-teal-300 dark:border-teal-700 bg-white dark:bg-slate-900 px-4 text-sm font-bold text-teal-700 dark:text-teal-300">
          {L("Change location", "এলাকা বদলান")}
        </button>
        <button type="button" onClick={() => onSelect("", "")}
          className="h-11 shrink-0 rounded-full px-3 text-sm font-bold text-slate-600 dark:text-slate-300 hover:underline">
          {L("Clear area", "এলাকা মুছুন")}
        </button>
        <button type="button" onClick={detect} disabled={busy}
          className="flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-gradient-to-r from-[#0456A8] via-[#0EA0A9] to-[#20B884] px-4 text-sm font-bold text-white shadow-md disabled:opacity-60">
          <RefreshCw size={16} className={busy ? "animate-spin" : ""} />
          {busy ? L("Detecting…", "খুঁজছি…") : L("Detect again", "আবার শনাক্ত করুন")}
        </button>
      </section>
    );
  }

  if (dismissed && !msg) return null;

  // First visit, no saved area: premium prompt card. Inline (not fixed)
  // so Tee / bottom nav never cover its buttons.
  return (
    <section aria-label={L("Show doctors for your area", "আপনার এলাকার ডাক্তার দেখুন")}
      className="relative mt-5 overflow-hidden rounded-[24px] border border-teal-100 dark:border-teal-900 bg-gradient-to-br from-[#0456A8] via-[#0EA0A9] to-[#20B884] p-5 text-white shadow-[0_14px_40px_rgba(14,160,169,0.30)]">
      <button type="button" onClick={dismiss} aria-label={L("Close", "বন্ধ করুন")}
        className="absolute end-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white">
        <X size={18} />
      </button>
      <div className="flex items-start gap-3 pe-10">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/20">
          <LocateFixed size={24} />
        </span>
        <div className="min-w-0">
          <h2 className="text-lg font-extrabold leading-snug">
            {L("Shall we show doctors for your area?", "আপনার এলাকা অনুযায়ী ডাক্তার দেখাই?")}
          </h2>
          <p className="mt-1 text-sm leading-snug text-white/90">
            {L("Turn on location and we will show your divisional city first, then your district. Only your district is remembered — your exact location is never saved.",
               "লোকেশন চালু করলে আগে আপনার বিভাগীয় শহর, তারপর নিজের জেলার ডাক্তার দেখাব। শুধু জেলার নাম মনে থাকবে — আপনার সঠিক অবস্থান কখনো সংরক্ষণ করা হয় না।")}
          </p>
        </div>
      </div>
      {msg && <p className="mt-3 rounded-2xl bg-white/15 px-3 py-2 text-sm font-semibold">{msg}</p>}
      <div className="mt-4 flex flex-wrap gap-2.5">
        <button type="button" onClick={detect} disabled={busy}
          className="flex h-12 items-center gap-2 rounded-full bg-white px-5 text-[15px] font-extrabold text-[#0456A8] shadow-md disabled:opacity-70">
          <LocateFixed size={19} className={busy ? "animate-pulse" : ""} />
          {busy ? L("Detecting your area…", "আপনার এলাকা খুঁজছি…") : L("Turn on location", "লোকেশন চালু করুন")}
        </button>
        <button type="button" onClick={() => { dismiss(); scrollToSelector(); }}
          className="h-12 rounded-full border border-white/60 px-5 text-[15px] font-bold text-white">
          {L("I will choose myself", "নিজে বেছে নিই")}
        </button>
      </div>
    </section>
  );
}
