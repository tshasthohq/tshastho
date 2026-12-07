"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Droplet, Loader2, Share2 } from "lucide-react";
import { QRCodeCanvas } from "qrcode.react";
import BackHeader from "@/components/BackHeader";
import { useAuth } from "@/hooks/useAuth";
import { badgeFor } from "@/lib/blood-milestones";

const gl = (g: string) => (g || "").replace("_POS", "+").replace("_NEG", "-");

export default function DonorCardPage() {
  const { user } = useAuth();
  const [donor, setDonor] = useState<any>(null);
  const [failed, setFailed] = useState(false);
  const [origin, setOrigin] = useState("");
  const qrRef = useRef<HTMLDivElement>(null);
  const [gPhone, setGPhone] = useState("");
  const [gAddr, setGAddr] = useState("");
  const [gBusy, setGBusy] = useState(false);
  const [gMsg, setGMsg] = useState("");

  useEffect(() => {
    setOrigin(window.location.origin);
    fetch("/api/blood/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("load"))))
      .then((d) => (d?.donor ? setDonor({ ...d.donor, helped: Number(d.helped) || 0, lifeSaver: Number(d.lifeSaver) || 0 }) : setFailed(true)))
      .catch(() => setFailed(true));
  }, []);

  if (failed)
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl p-8 shadow-xl max-w-sm w-full text-center">
          <p className="text-sm text-slate-600">Please register as a donor to get your card.</p>
          <Link href="/blood-bank/donate" className="block bg-red-600 text-white font-bold py-3 rounded-xl mt-5">Become a donor</Link>
        </div>
      </div>
    );
  if (!donor)
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="animate-spin text-red-600" />
      </div>
    );

  const name = (((user as any)?.name as string | undefined) || "").trim() || "Blood Donor";
  const total = Number(donor.totalDonations) || 0;
  const b = badgeFor(total);
  const group = gl(donor.bloodGroup);
  const place = [donor.upazila, donor.district].filter(Boolean).join(", ");
  const link = `${origin}/blood-bank/donate?src=card&ref=${donor.id}`;

  async function shareImage() {
    const W = 1080, H = 680;
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    const g = c.getContext("2d");
    if (!g) return;
    const grad = g.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, "#8E1010"); grad.addColorStop(0.55, "#C62828"); grad.addColorStop(1, "#E53935");
    g.fillStyle = grad;
    g.beginPath();
    if ((g as any).roundRect) (g as any).roundRect(0, 0, W, H, 48); else g.rect(0, 0, W, H);
    g.fill();
    g.fillStyle = "rgba(255,255,255,0.07)";
    g.beginPath(); g.arc(W - 40, 40, 300, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#ffffff"; g.textAlign = "left";
    g.font = "bold 34px sans-serif"; g.fillText("TSHASTHO  BLOOD DONOR", 60, 90);
    g.font = "bold 200px sans-serif"; g.fillText(group, 60, 330);
    let size = 64;
    g.font = `bold ${size}px sans-serif`;
    while (g.measureText(name).width > 600 && size > 28) { size -= 4; g.font = `bold ${size}px sans-serif`; }
    g.fillText(name, 60, 450);
    g.font = "32px sans-serif"; g.globalAlpha = 0.95;
    if (place) g.fillText(place, 60, 506);
    g.fillText(`${total} donation${total === 1 ? "" : "s"}${b.current ? "  •  " + b.current.label : ""}`, 60, 560);
    g.globalAlpha = 1;
    g.font = "24px sans-serif"; g.fillText("Scan to become a donor", 60, 620);
    const qc = qrRef.current?.querySelector("canvas");
    g.fillStyle = "#ffffff";
    g.beginPath();
    if ((g as any).roundRect) (g as any).roundRect(W - 380, 190, 320, 320, 28); else g.rect(W - 380, 190, 320, 320);
    g.fill();
    if (qc) g.drawImage(qc, W - 360, 210, 280, 280);
    const blob: Blob | null = await new Promise((r) => c.toBlob((x) => r(x), "image/png"));
    if (!blob) return;
    const file = new File([blob], "tshastho-donor-card.png", { type: "image/png" });
    const nav = navigator as any;
    try {
      if (nav.canShare && nav.canShare({ files: [file] })) {
        await nav.share({ files: [file], text: `I am a blood donor on Tshastho. Join me: ${link}` });
        return;
      }
    } catch { return; }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "tshastho-donor-card.png";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  const verified = Number(donor.verifiedDonations) || 0;
  const GOAL = 5;
  const pct = Math.min(100, Math.round((verified / GOAL) * 100));

  async function claimGift() {
    setGBusy(true); setGMsg("");
    try {
      const r = await fetch("/api/blood/me/gift", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: gPhone, address: gAddr }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { setGMsg(d?.error || "Could not claim gift"); return; }
      setDonor((x: any) => ({ ...x, giftClaimedAt: new Date().toISOString() }));
    } catch { setGMsg("Network error, try again"); }
    finally { setGBusy(false); }
  }

  async function toggleWall(show: boolean) {
    setDonor((x: any) => ({ ...x, showOnWall: show }));
    try {
      const r = await fetch("/api/blood/me/wall", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ show }) });
      if (!r.ok) setDonor((x: any) => ({ ...x, showOnWall: !show }));
    } catch { setDonor((x: any) => ({ ...x, showOnWall: !show })); }
  }

  async function shareLink() {
    const text = `I am a ${group} blood donor on Tshastho. Join me: ${link}`;
    try {
      if (navigator.share) await navigator.share({ text });
      else await navigator.clipboard.writeText(text);
    } catch { /* cancelled */ }
  }

  return (
    <div className="min-h-screen bg-slate-50 p-4 pb-24">
      <BackHeader title="Donor Card" className="-mx-4 -mt-4 mb-4" />
      <div className="max-w-md mx-auto rounded-3xl p-6 text-white shadow-2xl relative overflow-hidden" style={{ background: "linear-gradient(135deg,#8E1010,#C62828 55%,#E53935)" }}>
        <div className="absolute -right-10 -top-10 w-48 h-48 rounded-full bg-white/10" />
        <div className="flex items-center gap-2 relative">
          <Droplet size={20} />
          <p className="text-[11px] font-bold tracking-widest uppercase">Tshastho Blood Donor</p>
        </div>
        <div className="flex items-end justify-between mt-5 relative">
          <div className="min-w-0">
            <p className="text-6xl font-extrabold leading-none">{group}</p>
            <p className="text-lg font-bold mt-4 break-words">{name}</p>
            {place && <p className="text-xs opacity-90 mt-1">{place}</p>}
            <p className="text-xs opacity-95 mt-3">
              {total} donation{total === 1 ? "" : "s"}{b.current ? ` • 🏅 ${b.current.label}` : ""}
            </p>
          </div>
          <div className="bg-white rounded-2xl p-2 shrink-0 ml-3" ref={qrRef}>
            <QRCodeCanvas value={link} size={300} style={{ width: 96, height: 96 }} />
          </div>
        </div>
        {donor.verified && <p className="text-[10px] mt-4 opacity-90 relative">✔ Verified donor</p>}
      </div>
      <p className="max-w-md mx-auto text-[11px] text-slate-500 mt-3 text-center">Your phone number is not shown on this card.</p>
      {(donor.helped > 0 || donor.lifeSaver > 0) && (
        <div className="max-w-md mx-auto bg-white rounded-2xl border border-rose-100 p-4 mt-4 text-sm text-slate-700 space-y-1">
          {donor.helped > 0 && <p>❤️ You stepped up for <b>{donor.helped}</b> request{donor.helped === 1 ? "" : "s"} that were fulfilled.</p>}
          {donor.lifeSaver > 0 && <p>🦸 <b>Life Saver</b>: you helped in {donor.lifeSaver} critical (SOS) request{donor.lifeSaver === 1 ? "" : "s"}.</p>}
        </div>
      )}
      <div className="max-w-md mx-auto grid grid-cols-2 gap-3 mt-4">
        <button onClick={shareImage} className="py-3 rounded-xl font-bold text-sm bg-red-600 text-white flex items-center justify-center gap-2"><Share2 size={16} /> Share card</button>
        <button onClick={shareLink} className="py-3 rounded-xl font-bold text-sm bg-slate-100 text-slate-800 flex items-center justify-center gap-2"><Share2 size={16} /> Share link</button>
      </div>

      <div className="max-w-md mx-auto grid grid-cols-2 gap-3 mt-4">
        <Link href="/blood-bank/frame" className="py-3 rounded-xl font-bold text-sm bg-white border border-red-200 text-red-700 text-center">Profile frame</Link>
        <Link href="/blood-bank/heroes" className="py-3 rounded-xl font-bold text-sm bg-white border border-amber-200 text-amber-800 text-center">Hall of Heroes</Link>
      </div>
      <label className="max-w-md mx-auto flex items-start gap-3 bg-white rounded-2xl border border-slate-100 p-4 mt-4 text-sm text-slate-700">
        <input type="checkbox" className="mt-1" checked={!!donor.showOnWall} onChange={(e) => toggleWall(e.target.checked)} />
        <span>Show me on the <Link href="/blood-bank/heroes" className="font-bold text-red-700 underline">Hall of Heroes</Link> (first name, blood group and district only)</span>
      </label>
      <div className="max-w-md mx-auto bg-white rounded-3xl border border-amber-200 p-5 mt-5 shadow-sm">
        <p className="font-extrabold text-slate-900">🎁 Bronze Hero reward</p>
        <p className="text-xs text-slate-600 mt-1">Complete {GOAL} verified donations to get the Bronze Hero badge and a mystery gift (a pen, keyring, t-shirt, badge or pin).</p>
        <div className="h-3 bg-amber-100 rounded-full mt-4 overflow-hidden"><div className="h-full bg-amber-500 rounded-full" style={{ width: pct + "%" }} /></div>
        <p className="text-xs font-bold text-amber-800 mt-2">{Math.min(verified, GOAL)} / {GOAL} verified donations</p>
        <p className="text-[11px] text-slate-500 mt-1">Verified means recorded by a blood bank or a donation camp.</p>
        {verified >= GOAL && !donor.giftClaimedAt && (
          <div className="mt-4 space-y-2">
            <input value={gPhone} onChange={(e) => setGPhone(e.target.value)} inputMode="tel" placeholder="Mobile number" maxLength={20} className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm" />
            <textarea value={gAddr} onChange={(e) => setGAddr(e.target.value)} placeholder="Full delivery address" maxLength={300} rows={3} className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm" />
            {gMsg && <p className="text-xs text-red-600 font-semibold">{gMsg}</p>}
            <button onClick={claimGift} disabled={gBusy} className="w-full py-3 rounded-xl font-bold text-sm bg-amber-500 text-white disabled:opacity-60">{gBusy ? "Please wait..." : "Claim my gift"}</button>
          </div>
        )}
        {donor.giftClaimedAt && !donor.giftSentAt && <p className="mt-4 text-sm font-bold text-green-700">Gift claimed. We will contact you for delivery.</p>}
        {donor.giftSentAt && <p className="mt-4 text-sm font-bold text-green-700">Your gift has been sent. Thank you, hero!</p>}
      </div>
    </div>
  );
}
