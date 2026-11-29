"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, Droplet, Printer, Share2 } from "lucide-react";
import BackHeader from "@/components/BackHeader";
import { useAuth } from "@/hooks/useAuth";
import { badgeFor } from "@/lib/blood-milestones";

export default function CertificatePage() {
  const { user } = useAuth();
  const [total, setTotal] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    fetch("/api/blood/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("load"))))
      .then((d) => setTotal(d?.donor ? Number(d.donor.totalDonations) || 0 : 0))
      .catch(() => setFailed(true));
  }, []);

  const name = (((user as any)?.name as string | undefined) || "").trim() || "Blood Donor";
  const b = badgeFor(total ?? 0);
  const date = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

  async function share() {
    const text = `I have donated blood ${total} time${total === 1 ? "" : "s"} on Tshastho.${b.current ? " Badge: " + b.current.label : ""}`;
    try {
      if (navigator.share) await navigator.share({ text });
      else await navigator.clipboard.writeText(text);
    } catch {
      /* cancelled */
    }
  }

  if (failed)
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl p-8 shadow-xl max-w-sm w-full text-center">
          <p className="text-sm text-slate-600">Please log in as a registered donor to see your certificate.</p>
          <Link href="/blood-bank" className="block bg-red-600 text-white font-bold py-3 rounded-xl mt-5">Back</Link>
        </div>
      </div>
    );

  if (total === null)
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="animate-spin text-red-600" />
      </div>
    );

  if (total < 1)
    return (
      <div className="min-h-screen bg-slate-50 p-4">
        <BackHeader title="Certificate" className="-mx-4 -mt-4 mb-4" />
        <div className="max-w-md mx-auto bg-white rounded-2xl p-6 text-center border border-slate-100">
          <p className="text-sm text-slate-600">Your certificate will be ready after your first recorded donation.</p>
          <Link href="/blood-bank/me" className="block bg-red-600 text-white font-bold py-3 rounded-xl mt-5">Back</Link>
        </div>
      </div>
    );

  return (
    <div className="min-h-screen bg-slate-50 p-4 pb-24 print:bg-white print:p-0">
      <div className="print:hidden">
        <BackHeader title="Certificate" className="-mx-4 -mt-4 mb-4" />
      </div>
      <div className="max-w-md mx-auto bg-white border-4 border-double border-amber-400 rounded-2xl p-6 text-center shadow-sm print:shadow-none print:max-w-none">
        <Droplet className="mx-auto text-red-600" size={36} />
        <p className="text-[11px] font-bold tracking-widest text-amber-700 uppercase mt-2">Tshastho</p>
        <h1 className="text-2xl font-extrabold text-slate-900 mt-1">Certificate of Appreciation</h1>
        <p className="text-xs text-slate-500 mt-4">This certificate is proudly presented to</p>
        <p className="text-2xl font-extrabold text-red-600 mt-1 break-words">{name}</p>
        <p className="text-sm text-slate-600 mt-4">
          in recognition of <b>{total}</b> blood donation{total === 1 ? "" : "s"} recorded on Tshastho. Your generosity helps save lives.
        </p>
        {b.current && (
          <p className="inline-block mt-4 bg-amber-50 border border-amber-200 text-amber-800 font-bold text-sm rounded-full px-4 py-1.5">
            🏅 {b.current.label}
          </p>
        )}
        <p className="text-xs text-slate-400 mt-6">Issued on {date}</p>
        <p className="text-[10px] text-slate-400 mt-1">
          A recognition of appreciation based on donations recorded on Tshastho. It is not a medical document.
        </p>
      </div>
      <div className="max-w-md mx-auto grid grid-cols-2 gap-3 mt-4 print:hidden">
        <button onClick={() => window.print()} className="py-3 rounded-xl font-bold text-sm bg-red-600 text-white flex items-center justify-center gap-2">
          <Printer size={16} /> Print / Save PDF
        </button>
        <button onClick={share} className="py-3 rounded-xl font-bold text-sm bg-slate-100 text-slate-800 flex items-center justify-center gap-2">
          <Share2 size={16} /> Share
        </button>
      </div>
    </div>
  );
}
