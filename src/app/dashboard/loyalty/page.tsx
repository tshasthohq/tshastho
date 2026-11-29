"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useLanguage } from "@/i18n/LanguageProvider";
import { Star, TrendingUp, Gift, Award } from "lucide-react";

export default function LoyaltyPage() {
  const { user } = useAuth();
  const { t: tr } = useLanguage();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    fetch("/api/loyalty", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => setData(d))
      .finally(() => setLoading(false));
  }, [user]);

  const bg = { background: "linear-gradient(180deg,#eaf3ff 0%,#f6f9ff 60%,#ffffff 100%)" };

  if (loading) return <div className="min-h-screen p-6 text-center text-slate-500" style={bg}>{tr("tm.loading", "Loading...")}</div>;
  if (!data?.account) return <div className="min-h-screen p-6 text-center text-slate-500" style={bg}>{tr("ly.noAccount", "No account")}</div>;

  const tierColor = (t: string) => {
    switch (t) {
      case "PLATINUM": return "from-slate-600 to-slate-800";
      case "GOLD": return "from-yellow-500 to-amber-600";
      case "SILVER": return "from-slate-400 to-slate-500";
      default: return "from-amber-600 to-orange-700";
    }
  };

  const tier = tr("ly.tier." + data.account.tier, data.account.tier);

  return (
    <div className="min-h-screen text-slate-900" style={bg}>
      <div className="p-4 max-w-3xl mx-auto pb-28">
        <div className="flex items-center gap-2 mb-5">
          <Star className="text-amber-500" size={22} />
          <h1 className="text-xl font-black text-slate-800">{tr("ly.title", "Loyalty Points")}</h1>
        </div>

        <div className={`bg-gradient-to-br ${tierColor(data.account.tier)} rounded-3xl p-5 text-white mb-4 shadow-xl`}>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Award size={18} />
              <span className="text-xs text-white/80">{tr("ly.member", "{t} Member").replace("{t}", tier)}</span>
            </div>
          </div>
          <div className="text-3xl font-black mb-1">{tr("ly.points", "{n} points").replace("{n}", String(data.account.points))}</div>
          <div className="text-sm text-white/80">{tr("ly.worth", "Worth ৳{v} discount").replace("{v}", String(data.account.discountValue))}</div>
        </div>

        <div className="grid grid-cols-2 gap-3 mb-5">
          <div className="bg-white/90 backdrop-blur p-4 rounded-3xl border border-white shadow-sm">
            <div className="flex items-center gap-1 text-xs text-slate-500 mb-1">
              <TrendingUp size={12} /> {tr("ly.lifetime", "Lifetime Points")}
            </div>
            <div className="text-lg font-black text-slate-800">{data.account.lifetimePoints}</div>
          </div>
          <div className="bg-white/90 backdrop-blur p-4 rounded-3xl border border-white shadow-sm">
            <div className="flex items-center gap-1 text-xs text-slate-500 mb-1">
              <Gift size={12} /> {tr("ly.tier", "Tier")}
            </div>
            <div className="text-lg font-black text-slate-800">{tier}</div>
          </div>
        </div>

        <h2 className="text-xs font-black text-slate-400 uppercase tracking-wider mb-2 px-1">{tr("ly.history", "History")}</h2>
        {data.transactions?.length === 0 ? (
          <div className="bg-white/90 backdrop-blur p-6 text-center rounded-3xl text-slate-500 text-sm border border-white">
            {tr("ly.noTx", "No transactions yet. Shop to earn points!")}
          </div>
        ) : (
          <div className="bg-white/90 backdrop-blur rounded-3xl border border-white shadow-sm divide-y divide-slate-100 overflow-hidden">
            {data.transactions.map((t: any) => (
              <div key={t.id} className="p-4 flex justify-between items-center gap-3">
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-800 break-words">{t.description}</div>
                  <div className="text-xs text-slate-500">
                    {new Date(t.createdAt).toLocaleDateString()}
                  </div>
                </div>
                <div className={`font-black text-sm shrink-0 ${t.points > 0 ? "text-emerald-600" : "text-red-600"}`} dir="ltr">
                  {t.points > 0 ? "+" : ""}{t.points}
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="mt-4 bg-blue-50/80 border border-blue-100 rounded-3xl p-4 text-xs text-blue-800 leading-relaxed">
          <strong>{tr("ly.how", "How it works:")}</strong>{" "}
          {tr("ly.howText", "Earn 1 point for every ৳100 spent. 100 points = ৳100 discount. Tiers: Silver (1000 pts), Gold (5000 pts), Platinum (15000 pts).")}
        </div>
      </div>
    </div>
  );
}
