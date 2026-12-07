"use client";
import { useEffect, useRef, useState } from "react";
import { Share2 } from "lucide-react";
import BackHeader from "@/components/BackHeader";

const gl = (g: string) => (g || "").replace("_POS", "+").replace("_NEG", "-");
const S = 1080;

export default function DonorFramePage() {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [group, setGroup] = useState("");
  const [showGroup, setShowGroup] = useState(true);
  const [ready, setReady] = useState(false);
  const cv = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    fetch("/api/blood/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (d?.donor?.bloodGroup) setGroup(gl(d.donor.bloodGroup)); })
      .catch(() => {});
  }, []);

  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f || !f.type.startsWith("image/")) return;
    const url = URL.createObjectURL(f);
    const im = new Image();
    im.onload = () => { setImg(im); URL.revokeObjectURL(url); };
    im.src = url;
  }

  useEffect(() => {
    const c = cv.current;
    if (!c || !img) return;
    const g = c.getContext("2d");
    if (!g) return;
    c.width = S; c.height = S;
    g.fillStyle = "#fff"; g.fillRect(0, 0, S, S);
    const side = Math.min(img.width, img.height);
    g.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, S, S);
    g.lineWidth = 64; g.strokeStyle = "#C62828";
    g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 32, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 8; g.strokeStyle = "#ffffff";
    g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 68, 0, Math.PI * 2); g.stroke();
    g.fillStyle = "#C62828";
    g.beginPath();
    if ((g as any).roundRect) (g as any).roundRect(S / 2 - 320, 835, 640, 100, 50); else g.rect(S / 2 - 320, 835, 640, 100);
    g.fill();
    g.fillStyle = "#fff"; g.textAlign = "center";
    g.font = "bold 46px sans-serif"; g.fillText("PROUD BLOOD DONOR", S / 2, 900);
    if (showGroup && group) {
      g.fillStyle = "#fff"; g.beginPath(); g.arc(823, 257, 88, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#C62828"; g.beginPath(); g.arc(823, 257, 76, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#fff"; g.font = "bold 62px sans-serif"; g.fillText(group, 823, 280);
    }
    setReady(true);
  }, [img, group, showGroup]);

  async function out(share: boolean) {
    const c = cv.current; if (!c) return;
    const blob: Blob | null = await new Promise((r) => c.toBlob((x) => r(x), "image/png"));
    if (!blob) return;
    const file = new File([blob], "proud-blood-donor.png", { type: "image/png" });
    const nav = navigator as any;
    if (share) {
      try {
        if (nav.canShare && nav.canShare({ files: [file] })) { await nav.share({ files: [file], text: "Proud blood donor on Tshastho" }); return; }
      } catch { return; }
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "proud-blood-donor.png"; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  return (
    <div className="min-h-screen bg-slate-50 p-4 pb-24">
      <BackHeader title="Profile frame" className="-mx-4 -mt-4 mb-4" />
      <div className="max-w-md mx-auto">
        <p className="text-sm text-slate-600">Pick a photo and get a &quot;Proud Blood Donor&quot; frame for your Facebook or WhatsApp profile. Your photo stays on your phone and is never uploaded.</p>
        <label className="block mt-4 py-3 rounded-xl text-center font-bold text-sm bg-red-600 text-white cursor-pointer">
          Choose photo
          <input type="file" accept="image/*" onChange={onFile} className="hidden" />
        </label>
        {group && (
          <label className="flex items-center gap-2 mt-3 text-sm text-slate-700">
            <input type="checkbox" checked={showGroup} onChange={(e) => setShowGroup(e.target.checked)} /> Show my blood group ({group})
          </label>
        )}
        <canvas ref={cv} className={`w-full aspect-square rounded-3xl mt-4 bg-white border border-slate-200 ${img ? "" : "hidden"}`} />
        {ready && img && (
          <div className="grid grid-cols-2 gap-3 mt-4">
            <button onClick={() => out(true)} className="py-3 rounded-xl font-bold text-sm bg-red-600 text-white flex items-center justify-center gap-2"><Share2 size={16} /> Share</button>
            <button onClick={() => out(false)} className="py-3 rounded-xl font-bold text-sm bg-slate-100 text-slate-800">Download</button>
          </div>
        )}
      </div>
    </div>
  );
}
