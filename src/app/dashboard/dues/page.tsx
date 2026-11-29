"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Wallet, Phone, AlertCircle, ShoppingBag, Store, CheckCircle, Receipt } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useLanguage } from "@/i18n/LanguageProvider";

export default function PatientDuesPage() {
  const { user, loading: authLoading } = useAuth();
  const { t: tr } = useLanguage();
  const router = useRouter();

  const [dues, setDues] = useState<any[]>([]);
  const [totalDue, setTotalDue] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    const email = user?.email;
    if (!email) { router.push("/login"); return; }

    fetch("/api/orders/my-dues", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    })
      .then(res => res.json())
      .then(data => {
        if (data.dues) setDues(data.dues);
        if (data.totalDue !== undefined) setTotalDue(data.totalDue);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [user, authLoading, router]);

  const bg = { background: "linear-gradient(180deg,#eaf3ff 0%,#f6f9ff 60%,#ffffff 100%)" };

  if (loading || authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={bg}>
        <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen text-slate-900 pb-28" style={bg}>
      <div className="max-w-3xl mx-auto p-4 sm:p-6">

        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 bg-gradient-to-br from-rose-100 to-rose-50 text-rose-600 rounded-2xl flex items-center justify-center shadow-sm shrink-0">
            <Wallet size={24} />
          </div>
          <div className="min-w-0">
            <h1 className="text-xl font-black text-slate-900">{tr("du.title", "My Dues")}</h1>
            <p className="text-[13px] text-slate-500">{tr("du.sub", "Manage your outstanding payments")}</p>
          </div>
        </div>

        {dues.length === 0 ? (
          <div className="bg-white/90 backdrop-blur p-10 rounded-3xl text-center border border-white shadow-[0_8px_30px_-10px_rgba(30,64,175,0.15)]">
            <div className="w-20 h-20 bg-emerald-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle size={40} className="text-emerald-500" />
            </div>
            <h2 className="text-xl font-black text-slate-800 mb-2">{tr("du.empty", "You're all caught up!")}</h2>
            <p className="text-slate-500 text-sm mb-6">{tr("du.emptySub", "You have no outstanding dues or pending payments.")}</p>
            <Link href="/medicines" className="inline-flex items-center justify-center bg-gradient-to-r from-blue-600 to-sky-500 text-white px-6 py-3 rounded-2xl font-bold shadow-md shadow-blue-500/25 transition">
              {tr("du.shop", "Continue Shopping")}
            </Link>
          </div>
        ) : (
          <div className="space-y-6">

            {/* Total Outstanding Card */}
            <div className="bg-gradient-to-br from-rose-500 to-red-600 rounded-3xl p-6 sm:p-8 text-white shadow-xl shadow-rose-500/20 relative overflow-hidden">
              <div className="absolute top-0 end-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -me-10 -mt-10"></div>
              <div className="relative z-10 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 mb-2 text-rose-100">
                    <AlertCircle size={18} />
                    <p className="text-sm font-bold uppercase tracking-wider">{tr("du.total", "Total Outstanding")}</p>
                  </div>
                  <p className="text-4xl font-black mb-1">৳{Number(totalDue).toFixed(2)}</p>
                  <p className="text-sm text-rose-100">{tr("du.across", "Across {n} pharmacies").replace("{n}", String(dues.length))}</p>
                </div>
                <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm shrink-0">
                  <Receipt size={32} />
                </div>
              </div>
            </div>

            {/* Dues List */}
            <div className="space-y-4">
              <h2 className="text-xs font-black text-slate-400 uppercase tracking-wider px-2">{tr("du.breakdown", "Breakdown by Pharmacy")}</h2>
              {dues.map((due) => {
                const remaining = parseFloat(due.amount.toString()) - parseFloat(due.paidAmount.toString());
                return (
                  <div key={due.id} className="bg-white/90 backdrop-blur rounded-3xl p-5 border border-white shadow-[0_8px_30px_-10px_rgba(30,64,175,0.15)]">

                    <div className="flex items-start justify-between gap-3 mb-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-12 h-12 bg-slate-50 border border-slate-100 rounded-2xl flex items-center justify-center text-slate-600 shrink-0">
                          <Store size={20} />
                        </div>
                        <div className="min-w-0">
                          <p className="font-extrabold text-slate-900 text-base break-words">{due.pharmacy?.shopName}</p>
                          <p className="text-xs text-slate-500">{due.pharmacy?.city}</p>
                        </div>
                      </div>
                      <span className={`shrink-0 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wide border ${
                        due.status === "PAID" ? "bg-emerald-50 text-emerald-700 border-emerald-200" :
                        due.status === "PARTIAL" ? "bg-amber-50 text-amber-700 border-amber-200" :
                        "bg-rose-50 text-rose-700 border-rose-200"
                      }`}>
                        {tr("du.st." + due.status, due.status)}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 bg-slate-50 rounded-2xl p-4 mb-4">
                      <div className="text-center border-e border-slate-200">
                        <p className="text-[10px] uppercase font-bold text-slate-400 mb-1">{tr("du.tot", "Total")}</p>
                        <p className="font-bold text-slate-700">৳{parseFloat(due.amount.toString()).toFixed(2)}</p>
                      </div>
                      <div className="text-center border-e border-slate-200">
                        <p className="text-[10px] uppercase font-bold text-slate-400 mb-1">{tr("du.paid", "Paid")}</p>
                        <p className="font-bold text-emerald-600">৳{parseFloat(due.paidAmount.toString()).toFixed(2)}</p>
                      </div>
                      <div className="text-center">
                        <p className="text-[10px] uppercase font-bold text-slate-400 mb-1">{tr("du.due", "Due")}</p>
                        <p className="font-bold text-rose-600">৳{remaining.toFixed(2)}</p>
                      </div>
                    </div>

                    {due.note && (
                      <p className="text-xs text-slate-600 bg-amber-50 p-3 rounded-2xl border border-amber-100 mb-4 flex items-start gap-2">
                        <AlertCircle size={14} className="text-amber-500 shrink-0 mt-0.5" />
                        {due.note}
                      </p>
                    )}

                    <div className="flex gap-3">
                      {due.pharmacy?.user?.phone && (
                        <a href={`tel:${due.pharmacy.user.phone}`} className="flex-1 flex items-center justify-center gap-2 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 py-2.5 rounded-2xl text-sm font-bold transition-colors">
                          <Phone size={16} /> {tr("du.call", "Call to Pay")}
                        </a>
                      )}
                      {due.orderId && (
                        <Link href={`/dashboard/orders/${due.orderId}`} className="flex-1 flex items-center justify-center gap-2 bg-slate-100 text-slate-700 hover:bg-slate-200 py-2.5 rounded-2xl text-sm font-bold transition-colors">
                          <ShoppingBag size={16} /> {tr("du.viewOrder", "View Order")}
                        </Link>
                      )}
                    </div>

                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
