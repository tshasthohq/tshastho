"use client";
import { useState } from "react";
import { Eye, EyeOff, Loader2, Lock, ShieldCheck } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";
import { CARD, SubPage } from "@/components/profile/shared";

export default function SecurityPage() {
  const { t } = useLanguage();
  const [cur, setCur] = useState(""); const [nw, setNw] = useState(""); const [again, setAgain] = useState("");
  const [show, setShow] = useState(false); const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const field = "w-full h-12 rounded-2xl border border-slate-200 bg-white ps-11 pe-11 text-[14.5px] font-semibold text-slate-900 placeholder:text-slate-400 placeholder:font-medium focus:outline-none focus:ring-2 focus:ring-blue-500";
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setMsg(null);
    if (nw.length < 8) return setMsg({ ok: false, text: t("pf.pw8", "New password must be at least 8 characters") });
    if (nw !== again) return setMsg({ ok: false, text: t("pf.pwMatch", "The two new passwords do not match") });
    setBusy(true);
    try {
      const r = await fetch("/api/user/change-password", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify({ currentPassword: cur, newPassword: nw }) });
      const j = await r.json().catch(() => ({}));
      if (r.ok) { setMsg({ ok: true, text: t("pf.pwOk", "Password changed successfully") }); setCur(""); setNw(""); setAgain(""); } else setMsg({ ok: false, text: j.message || t("pf.failMsg", "Failed to update profile") });
    } catch { setMsg({ ok: false, text: t("pf.netErr", "Network error. Please try again.") }); }
    setBusy(false);
  }
  const box = (v: string, set: (s: string) => void, ph: string, auto: string) => (
    <label className="relative block"><Lock size={18} className="absolute start-4 top-1/2 -translate-y-1/2 text-blue-600" />
      <input type={show ? "text" : "password"} value={v} onChange={(e) => set(e.target.value)} placeholder={ph} autoComplete={auto} className={field} />
      <button type="button" onClick={() => setShow(!show)} aria-label="Show password" className="absolute end-2 top-1/2 -translate-y-1/2 h-9 w-9 rounded-full text-slate-500 flex items-center justify-center">{show ? <EyeOff size={18} /> : <Eye size={18} />}</button></label>
  );
  return (
    <SubPage title={t("pf.accSec", "Account Security")} subtitle={t("pf.secSub", "Keep your account safe & secure")}>
      <form onSubmit={submit} className={`${CARD} p-4 space-y-3`}>
        <h2 className="flex items-center gap-2 text-[17px] font-black text-blue-950"><ShieldCheck size={20} className="text-emerald-600" />{t("pf.chPw", "Change Password")}</h2>
        {box(cur, setCur, t("pf.curPw", "Current password"), "current-password")}
        {box(nw, setNw, t("pf.newPw", "New password (min 8 characters)"), "new-password")}
        {box(again, setAgain, t("pf.againPw", "Repeat new password"), "new-password")}
        {msg && <p role="alert" className={`text-[13.5px] font-bold rounded-2xl px-4 py-2.5 ${msg.ok ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-600"}`}>{msg.text}</p>}
        <button type="submit" disabled={busy || !nw} className="w-full h-12 rounded-full bg-gradient-to-r from-blue-700 to-emerald-500 text-white font-extrabold text-[15px] flex items-center justify-center gap-2 disabled:opacity-55">{busy && <Loader2 size={18} className="animate-spin" />}{t("pf.chPw", "Change Password")}</button>
        <p className="text-[12px] text-slate-500">{t("pf.pwHelp", "Forgot your current password? Log out and use “Forgot password” on the login page.")}</p>
      </form>
    </SubPage>
  );
}
