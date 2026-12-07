"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronLeft, Camera, Check, User as UserIcon, Mail, Phone, Droplet, MapPin, ChevronDown, ChevronRight, Pencil, Gift, Copy, Share2, ArrowRight,
  ShieldCheck, Headset, Bell, History, Settings, LogOut, Save, Loader2, HeartHandshake,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useNotifications } from "@/hooks/useNotifications";
import { useLanguage } from "@/i18n/LanguageProvider";
import { Art } from "@/components/doctors/art";
import { Avatar, BLOOD, CARD, HERO, HeartArt, Ring, Tagline, calcCompletion, patientId, useProfileData } from "@/components/profile/shared";

const input = "w-full min-w-0 bg-transparent text-[14px] font-bold text-slate-900 placeholder:text-slate-400 placeholder:font-medium outline-none";

export default function EditProfilePage() {
  const router = useRouter();
  const { user, loading: authLoading, logout } = useAuth();
  const { t } = useLanguage();
  const { unread } = useNotifications({ sound: false });
  const { profile, sum, loading, failed, setProfile } = useProfileData(!authLoading && !!user);
  const fileRef = useRef<HTMLInputElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState({ name: "", phone: "", bloodGroup: "", address: "", avatarUrl: "" });
  const [orig, setOrig] = useState(form);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [code, setCode] = useState<string | null>(null);
  const [reward, setReward] = useState(50);
  const [unlock, setUnlock] = useState("01 Feb 2027");
  const [copied, setCopied] = useState(false);
  const [making, setMaking] = useState(false);

  useEffect(() => { if (!authLoading && !user) router.push("/login"); }, [authLoading, user, router]);
  useEffect(() => {
    if (!profile || ready) return;
    const f = { name: profile.name || "", phone: profile.phone || "", bloodGroup: profile.patientProfile?.bloodGroup || "", address: profile.patientProfile?.address || profile.address || "", avatarUrl: profile.avatarUrl || "" };
    setForm(f); setOrig(f); setCode(profile.myReferralCode || null); setReady(true);
  }, [profile, ready]);
  useEffect(() => { if (!ready) return; fetch("/api/user/referrals", { credentials: "include" }).then((r) => r.json()).then((j) => { if (j?.success) { setReward(j.reward || 50); if (j.unlockLabel) setUnlock(j.unlockLabel); if (j.code) setCode(j.code); } }).catch(() => {}); }, [ready]);

  const comp = useMemo(() => calcCompletion(form), [form]);
  const dirty = (Object.keys(form) as (keyof typeof form)[]).some((k) => form[k] !== orig[k]);
  const set = (k: keyof typeof form, v: string) => { setForm((f) => ({ ...f, [k]: v })); setMsg(null); };
  const bloodOptions = form.bloodGroup && !BLOOD.includes(form.bloodGroup) ? [form.bloodGroup, ...BLOOD] : BLOOD;

  async function upload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) return setMsg({ ok: false, text: t("pf.notImg", "Please choose an image file") });
    if (file.size > 8 * 1024 * 1024) return setMsg({ ok: false, text: t("pf.tooBig", "Image is too large (max 8 MB)") });
    setUploading(true); setMsg(null);
    try {
      const fd = new FormData(); fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd, credentials: "include" });
      const j = await res.json().catch(() => ({}));
      if (res.ok && j.url) set("avatarUrl", j.url); else setMsg({ ok: false, text: t("pf.upFail", "Image upload failed") });
    } catch { setMsg({ ok: false, text: t("pf.upErr", "Error uploading image") }); }
    setUploading(false);
  }

  async function save() {
    if (form.name.trim().length < 2) { setMsg({ ok: false, text: t("pf.eName", "Enter your full name") }); nameRef.current?.focus(); return; }
    if (form.phone.trim() && !/^(\+?88)?01[3-9]\d{8}$/.test(form.phone.replace(/[\s-]/g, ""))) { setMsg({ ok: false, text: t("pf.ePhone", "Enter a valid mobile number (01XXXXXXXXX)") }); return; }
    setSaving(true); setMsg(null);
    const body: Record<string, string> = {};
    (Object.keys(form) as (keyof typeof form)[]).forEach((k) => { if (form[k] !== orig[k]) body[k] = form[k]; });
    try {
      if (Object.keys(body).length) {
        const res = await fetch("/api/user/profile", { method: "PUT", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify(body) });
        const j = await res.json().catch(() => ({}));
        if (!res.ok) { setMsg({ ok: false, text: j.message || t("pf.failMsg", "Failed to update profile") }); setSaving(false); return; }
        setProfile((p: any) => ({ ...p, ...j.user }));
      }
      router.push("/dashboard/profile?saved=1");
    } catch { setMsg({ ok: false, text: t("pf.netErr", "Network error. Please try again.") }); setSaving(false); }
  }

  async function makeCode() {
    setMaking(true);
    try { const r = await fetch("/api/user/referrals", { method: "POST", credentials: "include" }); const j = await r.json(); if (j?.code) setCode(j.code); } catch {}
    setMaking(false);
  }
  const copy = () => { if (!code) return; try { navigator.clipboard.writeText(code).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1800); }); } catch {} };
  const share = async () => {
    if (!code) return;
    const text = t("pf.shareText", "Join Tshastho with my referral code {code}").replace("{code}", code);
    try { if (navigator.share) await navigator.share({ title: "Tshastho", text, url: window.location.origin + "/register" }); else copy(); } catch {}
  };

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

  const donor = sum?.donor;
  const row = (icon: React.ReactNode, tone: string, label: string, body: React.ReactNode, check = false) => (
    <div className="flex items-center gap-2.5 rounded-2xl bg-sky-50/70 border border-blue-100/70 px-2.5 py-2 min-w-0">
      <span className={`h-9 w-9 shrink-0 rounded-full flex items-center justify-center ${tone}`}>{icon}</span>
      <span className="min-w-0 flex-1"><span className="block text-[11px] leading-tight text-slate-500 font-semibold">{label}</span>{body}</span>
      {check && <span className="h-5 w-5 shrink-0 rounded-full bg-emerald-500 text-white flex items-center justify-center"><Check size={13} strokeWidth={3.5} /></span>}
    </div>
  );
  const links: [typeof Bell, string, string, string, string, number][] = [
    [ShieldCheck, t("pf.accSec", "Account Security"), t("pf.secSub", "Keep your account safe & secure"), "/dashboard/profile/security", "text-emerald-600", 0],
    [Headset, t("pf.help", "Help & Support"), t("pf.helpSub", "Get help and support"), "/help", "text-blue-600", 0],
    [Bell, t("dn.notifications", "Notifications"), t("pf.notifManage", "Manage your notifications"), "/dashboard/notifications", "text-blue-600", unread],
    [History, t("pf.refHist", "Referral History"), t("pf.refHistSub", "View your referral activity"), "/dashboard/profile/referrals", "text-blue-600", 0],
    [Settings, t("pf.appSet", "App Settings"), t("pf.appSetSub", "Customize your app experience"), "/dashboard/profile/settings", "text-blue-600", 0],
  ];

  return (
    <div className="-mx-4 -mt-4 sm:mx-auto sm:mt-0 max-w-[520px] pb-3">
      {/* header */}
      <section className="relative overflow-hidden text-white rounded-b-[30px] sm:rounded-[30px] pb-4 shadow-[0_14px_36px_rgba(30,64,175,0.25)]" style={{ background: HERO }}>
        <span aria-hidden className="absolute -top-14 start-0 h-48 w-80 rounded-full bg-white/10 blur-2xl" />
        <span aria-hidden className="absolute bottom-0 end-0 h-40 w-72 rounded-full bg-emerald-300/25 blur-2xl" />
        <div className="relative flex items-center gap-2 px-3 pt-3">
          <button type="button" onClick={() => router.push("/dashboard/profile")} aria-label={t("nav.back", "Back")} className="h-11 w-11 shrink-0 rounded-full bg-white/90 text-blue-700 flex items-center justify-center shadow active:scale-95"><ChevronLeft size={24} className="rtl:rotate-180" /></button>
          <div className="min-w-0 flex-1 text-center leading-tight"><h1 className="text-[21px] font-black">{t("pf.editProfile2", "Edit Profile")}</h1><p className="text-[12px] text-blue-50 truncate">{t("pf.keepUp", "Keep your information up to date")}</p></div>
          <Link href="/" aria-label="Tshastho" className="shrink-0 w-[76px]"><img src="/logo.png" alt="Tshastho" className="h-8 w-auto object-contain brightness-0 invert ms-auto" /></Link>
        </div>
        <div className="relative mt-3 flex items-center gap-3 px-3.5">
          <div className="relative shrink-0 h-[84px] w-[84px]">
            <Avatar src={form.avatarUrl} name={form.name} size={84} className="ring-4 ring-white/90 shadow-xl" />
            <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading} aria-label={t("pf.changePhoto", "Change photo")} className="absolute bottom-0 end-0 h-9 w-9 rounded-full bg-blue-600 ring-2 ring-white flex items-center justify-center shadow disabled:opacity-60">{uploading ? <Loader2 size={16} className="animate-spin" /> : <Camera size={17} />}</button>
            <input ref={fileRef} type="file" accept="image/*" onChange={upload} className="hidden" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="flex items-center gap-1.5 text-[18px] leading-tight font-black"><span className="truncate">{form.name || t("pf.patient", "Patient")}</span>{profile.isVerified && <span className="h-5 w-5 shrink-0 rounded-full bg-sky-400 flex items-center justify-center"><Check size={12} strokeWidth={3.5} /></span>}</h2>
            <span className="mt-1.5 inline-flex max-w-full items-center gap-1.5 h-7 px-2.5 rounded-full bg-white/95 text-blue-950 text-[11px] font-extrabold"><UserIcon size={13} className="text-blue-600 shrink-0" /><span className="truncate">{patientId(profile.id)}</span></span>
            <div className="mt-1.5"><Tagline compact text={t("pf.tagline", "Stay Healthy, Live Better")} /></div>
          </div>
          <div className="shrink-0 w-[84px] rounded-2xl bg-white/95 text-slate-900 p-2 text-center shadow-lg">
            <b className="block text-[10.5px] leading-tight text-blue-950">{t("pf.complete", "Profile Completion")}</b>
            <div className="mt-1 flex justify-center"><Ring pct={comp.pct} size={50} stroke={6}><b className="text-[13px]">{comp.pct}%</b></Ring></div>
            {comp.pct === 100 ? <span className="mt-1 inline-flex items-center gap-1 h-5 px-2 rounded-full bg-emerald-600 text-white text-[9.5px] font-bold"><Check size={10} strokeWidth={3.5} />{t("pf.complete2", "Profile Complete")}</span> : <span className="mt-1 block text-[9.5px] font-semibold text-slate-500 leading-tight">{comp.missing.length} {t("pf.left", "left")}</span>}
          </div>
        </div>
        <HeartArt className="absolute end-2 top-3 h-14 w-14 opacity-30" />
      </section>

      <div className="px-3 mt-3 space-y-3">
        {/* personal information */}
        <section className={`${CARD} p-3`}>
          <div className="flex items-center justify-between mb-2.5">
            <h2 className="flex items-center gap-2 text-[17px] font-black text-blue-950"><UserIcon size={20} className="text-blue-600 fill-blue-600" />{t("pf.personal", "Personal Information")}</h2>
            <button type="button" onClick={() => nameRef.current?.focus()} className="h-9 px-3.5 rounded-full bg-sky-100 text-blue-700 text-[13px] font-bold flex items-center gap-1.5 active:scale-95">{t("pf.editAll", "Edit All")}<Pencil size={14} /></button>
          </div>
          <div className="space-y-2">
            {row(<UserIcon size={19} />, "bg-blue-100 text-blue-600", t("pf.fullName", "Full Name"), <input ref={nameRef} value={form.name} onChange={(e) => set("name", e.target.value)} autoComplete="name" placeholder={t("pf.fullName", "Full Name")} className={input} />)}
            {row(<Mail size={19} />, "bg-blue-100 text-blue-600", t("pf.email", "Email Address"), <span className="block text-[13.5px] font-bold text-slate-900 truncate">{profile.email}</span>, !!profile.isVerified)}
            <div className="grid grid-cols-2 gap-2">
              {row(<Phone size={19} />, "bg-blue-100 text-blue-600", t("pf.phone", "Phone Number"), <input value={form.phone} onChange={(e) => set("phone", e.target.value)} type="tel" inputMode="tel" autoComplete="tel" placeholder="01XXXXXXXXX" className={input} />)}
              {row(<Droplet size={19} className="fill-red-500" />, "bg-red-100 text-red-500", t("pf.blood", "Blood Group"),
                <span className="relative flex items-center"><select value={form.bloodGroup} onChange={(e) => set("bloodGroup", e.target.value)} className={`${input} appearance-none pe-5`}><option value="">{t("pf.select", "Select")}</option>{bloodOptions.map((b) => <option key={b} value={b}>{b}</option>)}</select><ChevronDown size={16} className="absolute end-0 text-slate-500 pointer-events-none" /></span>)}
            </div>
            {row(<MapPin size={19} className="fill-blue-600/20" />, "bg-blue-100 text-blue-600", t("pf.address", "Address"), <input value={form.address} onChange={(e) => set("address", e.target.value)} autoComplete="street-address" placeholder={t("pf.addrPh", "Area, City")} className={input} />)}
          </div>
        </section>

        {/* referral */}
        <section className="relative overflow-hidden rounded-[24px] text-white p-3.5 shadow-[0_12px_30px_rgba(30,64,175,0.25)]" style={{ background: "linear-gradient(110deg,#1e3a8a 0%,#1d4ed8 55%,#2563eb 100%)" }}>
          <span aria-hidden className="absolute -top-10 start-6 h-28 w-40 rounded-full bg-sky-300/30 blur-2xl" />
          <div className="relative flex gap-2.5">
            <span className="relative shrink-0 h-[84px] w-[84px] self-center"><Art src="/images/profile/gift.webp" className="h-full w-full object-contain" fallback={<span className="h-full w-full rounded-2xl bg-white/15 flex items-center justify-center"><Gift size={44} className="text-amber-300" /></span>} /></span>
            <div className="min-w-0 flex-1">
              <span className="inline-flex items-center gap-1.5 h-7 px-3 rounded-full bg-white/15 border border-white/30 text-[11.5px] font-extrabold"><Gift size={14} className="text-amber-300" />{t("pf.referEarn", "Refer & Earn Rewards")}</span>
              <b className="mt-1.5 block text-[15px] leading-tight font-black">{t("pf.referTitle", "Share your unique referral code with friends and family!")}</b>
              <span className="mt-1 block text-[11px] leading-tight text-blue-100">{t("pf.referSub", "Get ৳{n} for every friend who joins with your code.").replace("{n}", String(reward))}</span>
              <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-amber-400/20 border border-amber-300/50 px-2 py-0.5 text-[10.5px] font-bold text-amber-200">{t("pf.usableFrom", "Usable from")} {unlock}</span>
            </div>
          </div>
          <div className="relative mt-3 rounded-2xl border-2 border-dashed border-sky-300/70 bg-white/10 p-2.5">
            <p className="text-[11px] font-bold text-center text-blue-50">{t("pf.yourCode", "Your Referral Code")}</p>
            {code ? (
              <div className="mt-0.5 flex items-center justify-center gap-2"><b dir="ltr" className="text-[22px] tracking-wider font-black">{code}</b>
                <button type="button" onClick={copy} aria-label={t("pf.copy", "Copy")} className="h-9 w-9 rounded-lg bg-white/15 border border-white/30 flex items-center justify-center active:scale-95">{copied ? <Check size={17} className="text-emerald-300" /> : <Copy size={17} />}</button></div>
            ) : <button type="button" onClick={makeCode} disabled={making} className="mt-1 mx-auto h-10 px-5 rounded-full bg-white text-blue-700 font-extrabold text-[13px] flex items-center gap-2 disabled:opacity-60">{making && <Loader2 size={15} className="animate-spin" />}{t("pf.getCode", "Get my referral code")}</button>}
            {code && <div className="mt-2 grid grid-cols-2 gap-2">
              <button type="button" onClick={share} className="h-10 rounded-full bg-white text-blue-700 font-extrabold text-[13.5px] flex items-center justify-center gap-1.5 active:scale-95"><Share2 size={16} />{t("pf.share", "Share")}</button>
              <Link href="/dashboard/profile/referrals" className="h-10 rounded-full border-[1.5px] border-white/70 text-white font-extrabold text-[13.5px] flex items-center justify-center gap-1.5 active:scale-95">{t("pf.viewHist", "View History")}<ArrowRight size={15} className="rtl:rotate-180" /></Link>
            </div>}
          </div>
        </section>

        {/* blood donor */}
        <section className="relative overflow-hidden rounded-[24px] border border-emerald-300/70 p-3.5 shadow-[0_8px_26px_rgba(16,185,129,0.15)]" style={{ background: "linear-gradient(110deg,#ecfdf5 0%,#d1fae5 55%,#bbf7d0 100%)" }}>
          <div className="flex items-center gap-2.5">
            <span className="shrink-0 h-[84px] w-[118px] -ms-1"><Art src="/images/profile/blood-hand.webp" className="h-full w-full object-contain" fallback={<span className="h-full w-full rounded-2xl bg-white/60 flex items-center justify-center"><Droplet size={44} className="text-red-500 fill-red-500" /></span>} /></span>
            <div className="min-w-0 flex-1">
              <span className="inline-flex items-center gap-1 h-6 px-2.5 rounded-full bg-emerald-700 text-white text-[11px] font-extrabold"><Droplet size={12} className="fill-white" />{t("pf.bloodDonor", "Blood Donor")}</span>
              <b className="mt-1 block text-[18px] leading-tight font-black text-blue-950">{donor?.registered ? t("pf.donorYou", "You are a Blood Donor") : t("pf.becomeDonor", "Become a Blood Donor")}</b>
              <span className="block text-[12px] leading-tight text-slate-700 font-semibold">{t("pf.donateSave", "Donate blood. Save lives.")}</span>
            </div>
          </div>
          <div className="mt-2.5 flex items-center gap-2.5 rounded-2xl bg-white/70 p-2">
            <span className={`h-8 w-8 shrink-0 rounded-full flex items-center justify-center text-white ${donor?.registered ? (donor.suspended ? "bg-amber-500" : "bg-emerald-600") : "bg-slate-400"}`}>{donor?.registered ? <Check size={18} strokeWidth={3.5} /> : <HeartHandshake size={17} />}</span>
            <span className="min-w-0 flex-1 leading-tight"><span className="block text-[10.5px] text-slate-500 font-semibold">{t("pf.donorStatus", "Donor Status")}</span><b className="block text-[14px] text-slate-900 truncate">{donor?.registered ? (donor.suspended ? t("pf.suspended", "Suspended") : t("pf.registered", "Registered")) : t("pf.notReg", "Not registered")}</b>{donor?.registered && !donor.suspended && <span className={`block text-[10.5px] font-semibold ${donor.available ? "text-emerald-700" : "text-amber-700"}`}>{donor.available ? t("pf.available", "Available to donate") : t("pf.notAvail", "Not available now")}</span>}</span>
            <Link href={donor?.registered ? "/blood-bank/me" : "/blood-bank/donate"} className="shrink-0 h-10 px-4 rounded-full bg-gradient-to-r from-emerald-700 to-emerald-500 text-white font-extrabold text-[13px] flex items-center gap-1.5 shadow active:scale-95">{donor?.registered ? t("pf.manageDonor", "Manage Donor") : t("pf.registerDonor", "Register")}<ArrowRight size={15} className="rtl:rotate-180" /></Link>
          </div>
        </section>

        {/* links */}
        <div className="grid grid-cols-2 gap-2">
          {links.map(([I, l, s, href, tone, n]) => (
            <Link key={l} href={href} className={`${CARD} px-2.5 py-2.5 flex items-center gap-2 active:scale-95 transition`}>
              <I size={25} className={`${tone} shrink-0`} />
              <span className="min-w-0 flex-1 leading-tight"><b className="block text-[12.5px] text-blue-950 leading-tight">{l}</b><span className="block text-[10.5px] text-slate-500 line-clamp-2">{s}</span></span>
              {n > 0 && <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">{n > 99 ? "99+" : n}</span>}
              <ChevronRight size={15} className="text-blue-500 shrink-0 rtl:rotate-180" />
            </Link>
          ))}
          <button type="button" onClick={() => logout()} className={`${CARD} px-2.5 py-2.5 flex items-center gap-2 text-start active:scale-95 transition`}>
            <LogOut size={25} className="text-red-500 shrink-0" />
            <span className="min-w-0 flex-1 leading-tight"><b className="block text-[12.5px] text-blue-950">{t("pf.logout", "Log Out")}</b><span className="block text-[10.5px] text-slate-500 line-clamp-2">{t("pf.logoutSub", "Sign out from your account")}</span></span>
            <ChevronRight size={15} className="text-blue-500 shrink-0 rtl:rotate-180" />
          </button>
        </div>

        {msg && <p role="alert" className={`text-[13.5px] font-bold rounded-2xl px-4 py-2.5 ${msg.ok ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-600"}`}>{msg.text}</p>}
        <button type="button" onClick={save} disabled={saving || uploading} className="w-full h-[58px] rounded-full bg-gradient-to-r from-blue-700 via-blue-600 to-emerald-500 text-white font-black text-[18px] flex items-center justify-center gap-2.5 shadow-[0_12px_28px_rgba(37,99,235,0.35)] disabled:opacity-60 active:scale-[.98] transition">
          {saving ? <Loader2 size={22} className="animate-spin" /> : <Save size={22} />}{saving ? t("pf.saving", "Saving...") : t("pf.save", "Save Changes")}
        </button>
      </div>
    </div>
  );
}
