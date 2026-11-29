"use client";

import Link from "next/link";
import { AlertCircle, Home, RefreshCw } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";

export default function PaymentCancelledPage() {
  const { t: tr } = useLanguage();
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-lg p-8 text-center">
        <div className="w-20 h-20 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <AlertCircle className="text-amber-600" size={48} />
        </div>
        <h1 className="text-2xl font-bold text-slate-800 mb-2">{tr("px.d2ba3687", "Payment Cancelled")}</h1>
        <p className="text-slate-500 text-sm mb-6">
          {tr("px.1f93b352", "Your payment was cancelled. You can try again at any time.")}
        </p>

        <div className="flex gap-2">
          <Link
            href="/cart"
            className="flex-1 flex items-center justify-center gap-2 bg-blue-600 text-white py-3 rounded-xl font-medium hover:bg-blue-700"
          >
            <RefreshCw size={18} />{" "}{tr("px.9f5cd8a2", "Retry")}
          </Link>
          <Link
            href="/dashboard"
            className="flex-1 flex items-center justify-center gap-2 bg-slate-100 text-slate-700 py-3 rounded-xl font-medium hover:bg-slate-200"
          >
            <Home size={18} />{" "}{tr("px.d87f47b4", "Dashboard")}
          </Link>
        </div>
      </div>
    </div>
  );
}
