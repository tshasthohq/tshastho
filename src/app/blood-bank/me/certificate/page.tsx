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
  const [donorId, setDonorId] = useState("");

  useEffect(() => {
    fetch("/api/blood/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("load"))))
      .then((d) => { setDonorId(d?.donor?.id ? String(d.donor.id) : ""); setTotal(d?.donor ? Number(d.donor.totalDonations) || 0 : 0); })
      .catch(() => setFailed(true));
  }, []);

  const name = (((user as any)?.name as string | undefined) || "").trim() || "Blood Donor";
  const b = badgeFor(total ?? 0);
  const serial = donorId ? `TSH-${donorId.slice(-6).toUpperCase()}-${String(total ?? 0).padStart(3, "0")}` : "";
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

  async function shareImage() {
    const W = 1080;
    const c = document.createElement("canvas");
    c.width = W; c.height = W;
    const g = c.getContext("2d");
    if (!g) return;
    g.fillStyle = "#ffffff"; g.fillRect(0, 0, W, W);
    g.strokeStyle = "#fbbf24"; g.lineWidth = 14; g.strokeRect(40, 40, W - 80, W - 80);
    g.strokeStyle = "#fde68a"; g.lineWidth = 4; g.strokeRect(70, 70, W - 140, W - 140);
    g.textAlign = "center";
    g.font = "120px sans-serif"; g.fillStyle = "#dc2626"; g.fillText("\u{1FA78}", W / 2, 250);
    g.font = "bold 34px sans-serif"; g.fillStyle = "#b45309"; g.fillText("TSHASTHO", W / 2, 320);
    g.font = "bold 66px sans-serif"; g.fillStyle = "#0f172a"; g.fillText("Certificate of Appreciation", W / 2, 410);
    g.font = "32px sans-serif"; g.fillStyle = "#64748b"; g.fillText("proudly presented to", W / 2, 490);
    let size = 84;
    g.font = `bold ${size}px sans-serif`;
    while (g.measureText(name).width > W - 220 && size > 30) { size -= 4; g.font = `bold ${size}px sans-serif`; }
    g.fillStyle = "#dc2626"; g.fillText(name, W / 2, 600);
    g.font = "36px sans-serif"; g.fillStyle = "#334155";
    g.fillText(`for ${total} blood donation${total === 1 ? "" : "s"} recorded on Tshastho`, W / 2, 690);
    if (b.current) {
      g.font = "bold 44px sans-serif"; g.fillStyle = "#92400e";
      g.fillText(`\u{1F3C5} ${b.current.label}`, W / 2, 790);
    }
    g.font = "28px sans-serif"; g.fillStyle = "#94a3b8";
    g.fillText(`Issued on ${date}${serial ? "  •  " + serial : ""}`, W / 2, 900);
    g.font = "24px sans-serif"; g.fillText("Not a medical document", W / 2, 950);
    const blob: Blob | null = await new Promise((r) => c.toBlob((x) => r(x), "image/png"));
    if (!blob) return;
    const file = new File([blob], "tshastho-certificate.png", { type: "image/png" });
    const nav = navigator as any;
    try {
      if (nav.canShare && nav.canShare({ files: [file] })) {
        await nav.share({ files: [file], text: `I have donated blood ${total} time${total === 1 ? "" : "s"} on Tshastho.` });
        return;
      }
    } catch {
      return;
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "tshastho-certificate.png";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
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
        <p className="text-xs text-slate-400 mt-6">Issued on {date}{serial ? ` • ${serial}` : ""}</p>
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
        <button onClick={shareImage} className="col-span-2 py-3 rounded-xl font-bold text-sm bg-amber-500 text-white flex items-center justify-center gap-2">
          <Share2 size={16} /> Share as image
        </button>
      </div>
    </div>
  );
}
