"use client";
import { useEffect, useState } from "react";
import { Gift, Users, Wallet } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useLanguage } from "@/i18n/LanguageProvider";
import { CARD, SubPage, money } from "@/components/profile/shared";

type Data = { locked?: number; unlockLabel?: string; code: string | null; reward: number; earned: number; referrals: { id: string; name: string; joinedAt: string }[] };

export default function ReferralHistoryPage() {
  const { t } = useLanguage();
  const { user, loading: authLoading } = useAuth();
  const [d, setD] = useState<Data | null>(null);
  const [err, setErr] = useState(false);
  useEffect(() => {
    if (authLoading || !user) return;
    fetch("/api/user/referrals", { credentials: "include", cache: "no-store" }).then((r) => r.json()).then((j) => (j?.success ? setD(j) : setErr(true))).catch(() => setErr(true));
  }, [authLoading, user]);
  return (
    <SubPage title={t("pf.refHist", "Referral History")} subtitle={t("pf.refHistSub", "View your referral activity")}>
      {err && <p className="text-sm font-semibold text-red-600">{t("pf.loadErr", "Could not load. Please try again.")}</p>}
      {!d && !err && <div className="py-10 flex justify-center"><div className="h-9 w-9 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" /></div>}
      {d && <>
        <div className="grid grid-cols-2 gap-2.5">
          <div className={`${CARD} p-3.5 text-center`}><Users size={24} className="mx-auto text-blue-600" /><b className="mt-1 block text-[24px] text-slate-900">{d.referrals.length}</b><span className="text-[12px] text-slate-500 font-semibold">{t("pf.friendsJoined", "Friends joined")}</span></div>
          <div className={`${CARD} p-3.5 text-center`}><Wallet size={24} className="mx-auto text-emerald-600" /><b className="mt-1 block text-[24px] text-slate-900">{money(d.earned)}</b><span className="text-[12px] text-slate-500 font-semibold">{t("pf.earned", "Earned in wallet")}</span></div>
        </div>
        {(d.locked ?? 0) > 0 && <p className="rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-[13px] font-semibold px-4 py-2.5">{money(d.locked!)} {t("pf.bonusLocked", "of your referral bonus is locked. You can use it in the wallet from")} <b>{d.unlockLabel}</b>.</p>}
        {d.code && <p className="text-center text-[13px] text-slate-600">{t("pf.yourCode", "Your Referral Code")}: <b dir="ltr" className="text-blue-700">{d.code}</b> · ৳{d.reward} {t("pf.perFriend", "per friend")}</p>}
        <section className={`${CARD} divide-y divide-slate-100`}>
          {d.referrals.length === 0 ? (
            <div className="p-8 text-center"><Gift size={40} className="mx-auto text-blue-300" /><p className="mt-2 font-extrabold text-slate-900">{t("pf.noRef", "No referrals yet")}</p><p className="text-[13px] text-slate-500 mt-1">{t("pf.noRefSub", "Share your code. When a friend joins with it you get a wallet bonus.")}</p></div>
          ) : d.referrals.map((r) => (
            <div key={r.id} className="flex items-center gap-3 px-4 py-3">
              <span className="h-10 w-10 rounded-full bg-blue-100 text-blue-700 font-black flex items-center justify-center">{r.name.charAt(0).toUpperCase()}</span>
              <span className="min-w-0 flex-1 leading-tight"><b className="block text-[14px] text-slate-900 truncate">{r.name}</b><span className="text-[12px] text-slate-500">{new Date(r.joinedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</span></span>
              <b className="text-[13px] text-emerald-600">+{money(d.reward)}</b>
            </div>
          ))}
        </section>
      </>}
    </SubPage>
  );
}
