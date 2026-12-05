"use client";

import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";

export default function BloodPosterPage() {
  const [origin, setOrigin] = useState("https://tshastho.com");
  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);
  const url = origin + "/blood-bank/donate";

  return (
    <div className="min-h-screen bg-slate-100 print:bg-white flex flex-col items-center py-6 print:py-0">
      <div className="bg-white w-full max-w-[794px] print:max-w-none print:w-[210mm] print:h-[297mm] shadow-xl print:shadow-none flex flex-col items-center text-center px-8 py-10">
        <div className="w-full rounded-3xl bg-red-600 text-white py-8 px-4">
          <p className="text-sm font-bold tracking-widest uppercase opacity-90">Tshastho Blood Bank</p>
          <h1 className="text-4xl sm:text-5xl font-extrabold mt-2 leading-tight">Be a hero.<br />Donate blood.</h1>
        </div>
        <p className="text-xl font-bold text-slate-800 mt-8">Scan to register as a blood donor</p>
        <p className="text-sm text-slate-500 mt-1">Takes about a minute. Free. Patients nearby can find you.</p>
        <div className="mt-6 p-4 rounded-2xl border-4 border-red-600 bg-white">
          <QRCodeSVG value={url + "?src=poster"} size={300} level="M" marginSize={1} />
        </div>
        <p className="text-sm text-slate-600 mt-4 break-all">{url}</p>
        <p className="text-xs text-slate-400 mt-auto pt-8">Your phone number is shown only if you choose to share it.</p>
      </div>
      <button
        type="button"
        onClick={() => window.print()}
        className="print:hidden mt-4 px-6 py-3 rounded-xl bg-red-600 text-white font-bold text-sm"
      >
        Print / Save as PDF
      </button>
    </div>
  );
}
