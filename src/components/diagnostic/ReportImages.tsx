"use client";
import { useEffect, useRef, useState } from "react";

type Img = { id: string; url: string | null; caption: string | null };

async function shrink(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const cv = document.createElement("canvas");
  cv.width = Math.round(bmp.width * k);
  cv.height = Math.round(bmp.height * k);
  cv.getContext("2d")!.drawImage(bmp, 0, 0, cv.width, cv.height);
  return new Promise((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error("resize"))), "image/jpeg", 0.85));
}

export default function ReportImages({ itemId }: { itemId: string }) {
  const [imgs, setImgs] = useState<Img[]>([]);
  const [cap, setCap] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  async function load() {
    const r = await fetch(`/api/diagnostic/lab/images?itemId=${itemId}`);
    const j = await r.json().catch(() => ({}));
    setImgs(j.rows || []);
  }
  useEffect(() => { load(); }, [itemId]); // eslint-disable-line

  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    setBusy(true); setMsg("");
    try {
      const blob = await shrink(f);
      const fd = new FormData();
      fd.append("itemId", itemId); fd.append("caption", cap); fd.append("file", blob, "img.jpg");
      const r = await fetch("/api/diagnostic/lab/images", { method: "POST", body: fd });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) setMsg("❌ " + (j.message || "Error")); else { setCap(""); load(); }
    } catch { setMsg("❌ Image process hoyni"); }
    setBusy(false);
    if (fileRef.current) fileRef.current.value = "";
  }
  async function saveCap(id: string, caption: string) {
    await fetch(`/api/diagnostic/lab/images?id=${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ caption }) });
  }
  async function del(id: string) {
    if (!confirm("Delete this image?")) return;
    await fetch(`/api/diagnostic/lab/images?id=${id}`, { method: "DELETE" });
    load();
  }

  return (
    <div className="mt-2 rounded-2xl border border-slate-200 bg-white p-2">
      <div className="mb-1 text-xs font-semibold text-slate-600">📎 Key images ({imgs.length}/8)</div>
      {imgs.length > 0 && (
        <div className="mb-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {imgs.map((m) => (
            <div key={m.id} className="rounded-xl border border-slate-100 p-1">
              {m.url ? <img src={m.url} alt="" className="h-28 w-full rounded-lg object-cover" /> : <div className="flex h-28 items-center justify-center text-xs text-slate-400">no preview</div>}
              <div className="mt-1 flex items-center gap-1">
                <input defaultValue={m.caption || ""} placeholder="Caption" onBlur={(e) => saveCap(m.id, e.target.value)} className="min-w-0 flex-1 rounded border px-1.5 py-0.5 text-[11px]" />
                <button type="button" onClick={() => del(m.id)} className="text-rose-600">✕</button>
              </div>
            </div>
          ))}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <input value={cap} onChange={(e) => setCap(e.target.value)} placeholder="Caption (optional)" className="min-w-0 flex-1 rounded-lg border px-2 py-1 text-xs" />
        <label className={"cursor-pointer rounded-full bg-gradient-to-r from-blue-600 to-teal-500 px-3 py-1 text-xs font-medium text-white " + (busy ? "opacity-50" : "")}>
          {busy ? "Uploading..." : "Add image / camera"}
          <input ref={fileRef} type="file" accept="image/*" onChange={pick} disabled={busy} className="hidden" />
        </label>
      </div>
      {msg && <div className="mt-1 text-xs">{msg}</div>}
    </div>
  );
}
