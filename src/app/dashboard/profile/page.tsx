"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell, Camera, Pencil, ShieldCheck, Wallet, Receipt, FileText, ShoppingBag, ChevronRight, ArrowRight, Zap,
  CalendarCheck, Video, FlaskConical, Droplet, Pill, Ambulance, House, Gift, Headset, Info, LogOut, Check, User as UserIcon, Pill as Capsule, TestTube,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useNotifications } from "@/hooks/useNotifications";
import { useLanguage } from "@/i18n/LanguageProvider";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { Art } from "@/components/doctors/art";
import { Avatar, CARD, HERO, HeartArt, Ring, Tagline, calcCompletion, money, patientId, useProfileData } from "@/components/profile/shared";

const fmtDate = (d: string) => { try { return new Date(d + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }); } catch { return d; } };

export default function ProfilePage() {
  const router = useRouter();
  const { user, loading: authLoading, logout } = useAuth();
  const { t } = useLanguage();
  const { unread } = useNotifications({ sound: false });
  const { profile, sum, loading, failed } = useProfileData(!authLoading && !!user);
  const [hotline, setHotline] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => { if (!authLoading && !user) router.push("/login"); }, [authLoading, user, router]);
  useEffect(() => { fetch("/api/settings/public").then((r) => r.json()).then((j) => { if (j?.hotlineNumber) setHotline(String(j.hotlineNumber)); }).catch(() => {}); }, []);
  useEffect(() => {
    try { if (new URLSearchParams(window.location.search).get("saved")) { setSaved(true); window.history.replaceState(null, "", "/dashboard/profile"); setTimeout(() => setSaved(false), 3500); } } catch {}
  }, []);

  if (authLoading || loading) return <div className="min-h-[60vh] flex items-center justify-center"><div className="h-10 w-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" /></div>;
  if (failed || !profile) return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="bg-white p-8 rounded-3xl shadow-sm border border-red-100 text-center max-w-sm">
        <h2 className="text-lg font-black text-red-600 mb-2">{t("pf.failTitle", "Failed to load profile")}</h2>
        <p className="text-sm text-slate-500 mb-4">{t("pf.failSub", "Your session may have expired. Please log out and log in again.")}</p>
        <button onClick={() => logout()} className="bg-gradient-to-r from-blue-600 to-sky-500 text-white w-full py-3 rounded-2xl font-bold">{t("pf.logout", "Log Out")}</button>
      </div>
    </div>
  );

  const comp = calcCompletion({ name: profile.name, phone: profile.phone, avatarUrl: profile.avatarUrl, bloodGroup: profile.patientProfile?.bloodGroup, address: profile.patientProfile?.address || profile.address });
  const tiles: [typeof Wallet, string, string, string, string, string][] = [
    [Wallet, t("pf.wallet", "Wallet Balance"), money(sum?.wallet ?? 0), "/wallet", "bg-blue-50 text-blue-600", ""],
    [Receipt, t("pf.dues", "My Dues"), money(sum?.due ?? 0), "/dashboard/dues", "bg-emerald-50 text-emerald-600", ""],
    [FileText, t("pf.rx", "Prescriptions"), String(sum?.prescriptions ?? 0), "/dashboard/prescriptions", "bg-indigo-50 text-indigo-600", ""],
    [ShoppingBag, t("pf.orders", "Orders"), String(sum?.orders ?? 0), "/dashboard/orders", "bg-teal-50 text-teal-600", ""],
  ];
  const donor = sum?.donor;
  const services: [typeof Wallet, string, string, string, string?][] = [
    [CalendarCheck, t("pf.s.book", "Book Appointment"), "/doctors", "text-blue-600 bg-blue-50"],
    [Video, t("pf.s.video", "Video Consultation"), "/telemedicine", "text-sky-600 bg-sky-50"],
    [FileText, t("pf.s.rx", "My Prescriptions"), "/dashboard/prescriptions", "text-violet-600 bg-violet-50"],
    [FlaskConical, t("pf.s.lab", "Lab Tests"), "/diagnostics", "text-teal-600 bg-teal-50"],
    [Droplet, donor?.registered ? t("pf.s.donor2", "Blood Donor Profile") : t("pf.s.donor", "Become a Blood Donor"), donor?.registered ? "/blood-bank/me" : "/blood-bank/donate", "text-rose-600 bg-rose-50", donor?.registered ? "" : t("pf.new", "New")],
    [Pill, t("pf.s.pharm", "Pharmacy Orders"), "/dashboard/orders", "text-blue-600 bg-blue-50"],
    [Ambulance, t("pf.s.amb", "Ambulance Service"), "/ambulance", "text-red-600 bg-red-50"],
    [House, t("pf.s.home", "Home Care"), "/home-care", "text-blue-600 bg-sky-50"],
    [Gift, t("pf.s.pkg", "Health Packages"), "/packages", "text-purple-600 bg-purple-50"],
  ];
  const next = sum?.nextAppointment;
  const sub: [typeof Wallet, string, string, string][] = [
    [CalendarCheck, t("pf.next", "Next Appointment"), next ? fmtDate(next.date) : t("pf.none", "None booked"), "text-blue-600 bg-blue-50"],
    [Capsule, t("pf.rx", "Prescriptions"), `${sum?.activePrescriptions ?? 0} ${t("pf.active", "Active")}`, "text-emerald-600 bg-emerald-50"],
    [TestTube, t("pf.labB", "Lab Bookings"), String(sum?.labBookings ?? 0), "text-violet-600 bg-violet-50"],
  ];

  return (
    <div className="-mx-1 -mt-2 sm:mx-auto max-w-[520px] pb-2">
      {saved && <div role="status" className="mb-2 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm font-bold px-4 py-2.5 flex items-center gap-2"><Check size={16} />{t("pf.okMsg", "Profile updated successfully!")}</div>}

      <header className="flex items-center justify-between gap-2 px-1 pb-2.5">
        <Link href="/" aria-label="Tshastho"><img src="/logo.png" alt="Tshastho" className="h-9 w-auto object-contain" /></Link>
        <div className="flex items-center gap-1.5">
          <Link href="/dashboard/notifications" aria-label={t("dn.notifications", "Notifications")} className="relative h-11 w-11 rounded-full bg-white/80 shadow-sm flex items-center justify-center text-blue-700">
            <Bell size={22} />{unread > 0 && <span className="absolute top-0.5 end-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white">{unread > 99 ? "99+" : unread}</span>}
          </Link>
          <LanguageSwitcher />
        </div>
      </header>

      {/* hero */}
      <section className="relative overflow-hidden rounded-[26px] text-white shadow-[0_14px_36px_rgba(30,64,175,0.28)]" style={{ background: HERO }}>
        <span aria-hidden className="absolute -top-16 -start-10 h-52 w-72 rounded-full bg-white/10 blur-2xl" />
        <span aria-hidden className="absolute -bottom-20 end-10 h-44 w-72 rounded-full bg-emerald-300/25 blur-2xl" />
        <HeartArt className="absolute end-1 bottom-2 h-[118px] w-[118px] opacity-90" />
        <Link href="/dashboard/profile/edit" className="absolute top-3 end-3 z-10 h-9 px-3.5 rounded-full border border-white/70 bg-white/10 backdrop-blur text-[12.5px] font-bold flex items-center gap-1.5 active:scale-95"><Pencil size={14} />{t("pf.editProfile", "Edit Profile")}</Link>
        <div className="relative flex gap-3.5 px-4 pt-5 pb-7">
          <div className="relative shrink-0 h-[92px] w-[92px]">
            <Avatar src={profile.avatarUrl} name={profile.name} size={92} className="ring-4 ring-white/90 shadow-xl" />
            {profile.isVerified && <span className="absolute -top-0.5 -end-0.5 h-7 w-7 rounded-full bg-sky-500 ring-2 ring-white flex items-center justify-center"><Check size={15} strokeWidth={3.5} /></span>}
            <Link href="/dashboard/profile/edit" aria-label={t("pf.changePhoto", "Change photo")} className="absolute bottom-0 end-0 h-8 w-8 rounded-full bg-blue-600 ring-2 ring-white flex items-center justify-center shadow"><Camera size={15} /></Link>
            {profile.isVerified && <span className="absolute -bottom-3.5 left-1/2 -translate-x-1/2 whitespace-nowrap h-6 pe-2 ps-1.5 rounded-full bg-emerald-600 ring-2 ring-white text-[10.5px] font-extrabold flex items-center gap-1"><ShieldCheck size={13} />{t("pf.verifiedPt", "Verified Patient")}</span>}
          </div>
          <div className="min-w-0 flex-1 pt-9">
            <h1 className="flex items-center gap-1.5 text-[21px] leading-tight font-black"><span className="truncate">{profile.name || t("pf.patient", "Patient")}</span>{profile.isVerified && <span className="h-5 w-5 shrink-0 rounded-full bg-sky-400 flex items-center justify-center"><Check size={12} strokeWidth={3.5} /></span>}</h1>
            <span className="mt-1.5 inline-flex max-w-full items-center gap-1.5 h-8 px-3 rounded-full bg-white/95 text-blue-950 text-[12px] font-extrabold"><UserIcon size={14} className="text-blue-600 shrink-0" /><span className="truncate">{t("pf.pidShort", "Patient ID")}: {patientId(profile.id)}</span></span>
            <div className="mt-1.5"><Tagline text={t("pf.tagline", "Stay Healthy, Live Better")} /></div>
          </div>
        </div>
      </section>

      {/* counters */}
      <section className={`${CARD} mt-3 grid grid-cols-4 divide-x rtl:divide-x-reverse divide-slate-200 py-3`}>
        {tiles.map(([I, l, v, href, tone]) => (
          <Link key={l} href={href} className="flex flex-col items-center px-1 text-center active:scale-95 transition">
            <span className={`h-10 w-10 rounded-full flex items-center justify-center ${tone}`}><I size={20} /></span>
            <span className="mt-1 text-[10.5px] leading-tight text-slate-600 font-semibold">{l}</span>
            <span className="mt-0.5 flex items-center gap-0.5 text-[14px] font-black text-slate-900 whitespace-nowrap">{v}<ChevronRight size={13} className="text-blue-500 rtl:rotate-180" /></span>
            {href === "/wallet" && (sum?.walletLocked ?? 0) > 0 && <span className="mt-0.5 text-[9.5px] leading-tight font-bold text-amber-600">{money(sum!.walletLocked!)} {t("pf.locked", "locked")}</span>}
          </Link>
        ))}
      </section>

      {/* quick services */}
      <div className="mt-4 mb-2 flex items-center justify-between px-1">
        <h2 className="flex items-center gap-1.5 text-[18px] font-black text-blue-950"><Zap size={19} className="text-blue-600 fill-blue-600" />{t("dh.services", "Quick Services")}</h2>
        <Link href="/dashboard" className="flex items-center gap-1 text-[13.5px] font-bold text-blue-600">{t("dh.viewAll", "View All")}<ArrowRight size={15} className="rtl:rotate-180" /></Link>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {services.map(([I, l, href, tone, badge]) => (
          <Link key={l} href={href} className={`relative ${CARD} min-h-[62px] px-1.5 py-2 flex items-center gap-1 active:scale-95 transition ${badge ? "ring-1 ring-emerald-400" : ""}`}>
            {badge && <span className="absolute -top-2 end-1.5 h-[18px] px-2 rounded-full bg-emerald-500 text-white text-[10px] font-extrabold flex items-center">{badge}</span>}
            <span className={`h-7 w-7 shrink-0 rounded-lg flex items-center justify-center ${tone}`}><I size={15} /></span>
            <span className="min-w-0 flex-1 text-[10.5px] leading-[1.15] font-bold text-slate-800">{l}</span>
          </Link>
        ))}
      </div>

      {/* account + summary */}
      <div className="mt-3 grid grid-cols-2 gap-2.5 items-stretch">
        <section className={`${CARD} p-3`}>
          <Link href="/dashboard/profile/security" className="flex items-center gap-2 pb-2 border-b border-slate-100"><span className="h-8 w-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center"><ShieldCheck size={19} /></span><b className="text-[13.5px] leading-tight text-blue-950">{t("pf.accSec", "Account & Security")}</b></Link>
          {([
            [Bell, t("dn.notifications", "Notifications"), t("pf.notifSub", "View all notifications"), "/dashboard/notifications", unread],
            [Headset, t("pf.help", "Help & Support"), t("pf.helpSub", "Get help and support"), "/help", 0],
            [Info, t("pf.about", "About Tshastho"), t("pf.aboutSub", "About our platform"), "/about", 0],
          ] as [typeof Bell, string, string, string, number][]).map(([I, l, s, href, n]) => (
            <Link key={l} href={href} className="flex items-center gap-2 py-2 border-b border-slate-100 active:bg-slate-50">
              <I size={19} className="text-blue-600 shrink-0" />
              <span className="min-w-0 flex-1 leading-tight"><b className="block text-[12.5px] text-slate-900 truncate">{l}</b><span className="block text-[10.5px] text-slate-500 truncate">{s}</span></span>
              {n > 0 && <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">{n > 99 ? "99+" : n}</span>}
              {n === 0 && <ChevronRight size={14} className="text-slate-400 shrink-0 rtl:rotate-180" />}
            </Link>
          ))}
          <button type="button" onClick={() => logout()} className="w-full flex items-center gap-2 pt-2 text-start active:opacity-70">
            <LogOut size={19} className="text-red-500 shrink-0" />
            <span className="min-w-0 flex-1 leading-tight"><b className="block text-[12.5px] text-slate-900">{t("pf.logout", "Log Out")}</b><span className="block text-[10.5px] text-slate-500 truncate">{t("pf.logoutSub", "Sign out from your account")}</span></span>
            <ChevronRight size={14} className="text-slate-400 shrink-0 rtl:rotate-180" />
          </button>
        </section>

        <section className="rounded-[22px] bg-gradient-to-br from-emerald-50 via-white to-sky-50 border border-white shadow-[0_8px_28px_rgba(30,64,175,0.10)] p-3 flex flex-col">
          <div className="flex items-center justify-between gap-1">
            <b className="text-[13.5px] text-blue-950 leading-tight">{t("pf.hsum", "Health Summary")}</b>
            <Link href="/dashboard/medical-history" className="h-6 px-2 rounded-full bg-sky-100 text-blue-700 text-[10px] font-bold flex items-center gap-0.5 whitespace-nowrap">{t("pf.viewDetails", "View Details")}<ArrowRight size={11} className="rtl:rotate-180" /></Link>
          </div>
          <div className="mt-2 flex items-center gap-2">
            <Ring pct={comp.pct} size={68} stroke={7}><span className="text-center leading-none"><b className="block text-[15px] text-slate-900">{comp.pct}%</b></span></Ring>
            <span className="text-[10.5px] leading-tight text-slate-600 font-semibold">{t("pf.complete", "Profile Completion")}</span>
          </div>
          <div className="mt-2 space-y-1.5">
            {sub.map(([I, l, v, tone]) => (
              <div key={l} className="flex items-center gap-2 rounded-xl bg-white/90 border border-slate-100 px-2 py-1.5"><span className={`h-7 w-7 shrink-0 rounded-lg flex items-center justify-center ${tone}`}><I size={15} /></span><span className="min-w-0 leading-tight"><span className="block text-[10px] text-slate-500 truncate">{l}</span><b className="block text-[11.5px] text-slate-900 truncate">{v}</b></span></div>
            ))}
          </div>
          <p className="mt-auto pt-2 flex items-start gap-1.5 text-[10.5px] leading-tight text-slate-600">
            <ShieldCheck size={16} className="text-emerald-500 shrink-0" />
            {comp.pct === 100 ? <span><b className="text-slate-900">{t("pf.allDone", "Your profile is complete!")}</b></span> : <Link href="/dashboard/profile/edit"><b className="text-blue-700">{t("pf.finish", "Finish your profile")}</b> — {t("pf.finishSub", "add the missing details")}</Link>}
          </p>
        </section>
      </div>

      {/* help banner */}
      <section className="relative mt-3 overflow-hidden rounded-[24px] text-white min-h-[118px] shadow-[0_12px_30px_rgba(30,64,175,0.22)]" style={{ background: "linear-gradient(100deg,#1d4ed8 0%,#0ea5e9 55%,#14b8a6 100%)" }}>
        <div className="absolute inset-y-0 end-0 w-[52%] opacity-70" style={{ WebkitMaskImage: "linear-gradient(to right,transparent,#000 45%)", maskImage: "linear-gradient(to right,transparent,#000 45%)" }}><Art src="/images/diag/building.webp" className="h-full w-full object-cover object-center" fallback={<span />} /></div>
        <div className="relative flex items-center">
          <span className="relative h-[118px] w-[84px] shrink-0 overflow-hidden"><Art src="/images/hosp/support.webp" className="absolute inset-0 h-full w-full object-cover object-top" fallback={<Headset size={44} className="absolute start-4 top-8 text-white/90" />} /></span>
          <div className="min-w-0 flex-1 py-3 pe-[88px]">
            <b className="block text-[21px] leading-tight font-black">{t("dg.help", "Need Help?")}</b>
            <span className="block text-[11.5px] text-blue-50 leading-tight mt-0.5">{t("pf.helpBanner", "Our support team is here for you 24/7")}</span>
            <a href={hotline ? `tel:${hotline}` : "/contact"} className="mt-2 inline-flex h-10 px-4 rounded-full bg-white text-blue-700 font-extrabold text-[13px] items-center gap-2 shadow active:scale-95"><Headset size={17} />{t("pf.contactSupport", "Contact Support")}<ArrowRight size={15} className="rtl:rotate-180" /></a>
          </div>
          <span className="absolute end-3 top-1/2 -translate-y-1/2 flex flex-col items-center text-center text-[11px] font-bold leading-tight w-[72px]"><ShieldCheck size={44} strokeWidth={1.5} className="text-white" />{t("pf.trusted", "Trusted & Secure")}</span>
        </div>
      </section>
    </div>
  );
}
