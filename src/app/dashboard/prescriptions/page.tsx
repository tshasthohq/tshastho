"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { useLanguage } from "@/i18n/LanguageProvider";
import {
  FileText, Plus, X, Upload, Eye, Clock, XCircle, FileImage, ShieldCheck
} from "lucide-react";

const EMPTY_ITEM = { medicineName: "", strength: "", dosage: "", frequency: "", duration: "", quantity: "" };
const EMPTY_FORM = { imageUrl: "", doctorName: "", hospitalName: "", diagnosis: "", notes: "", items: [{ ...EMPTY_ITEM }] };

export default function MyPrescriptionsPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { t: tr } = useLanguage();
  const [prescriptions, setPrescriptions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Upload Modal State
  const [showForm, setShowForm] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const [form, setForm] = useState<any>({ ...EMPTY_FORM, items: [{ ...EMPTY_ITEM }] });

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/prescriptions", { credentials: "include" });
      const data = await res.json();
      setPrescriptions(data.prescriptions || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { if (user) load(); }, [user]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setMessage("");
    const fd = new FormData();
    fd.append("file", file);
    try {
      const res = await fetch("/api/upload", { method: "POST", body: fd, credentials: "include" });
      const data = await res.json();
      if (res.ok && data.url) {
        setForm((f: any) => ({ ...f, imageUrl: data.url }));
      } else {
        setMessage(tr("rx.upFail", "Upload failed"));
      }
    } catch {
      setMessage(tr("rx.upErr", "Upload error"));
    }
    setUploading(false);
  };

  const addItem = () => {
    setForm((f: any) => ({ ...f, items: [...f.items, { ...EMPTY_ITEM }] }));
  };

  const removeItem = (idx: number) => {
    if (form.items.length === 1) return;
    setForm((f: any) => ({ ...f, items: f.items.filter((_: any, i: number) => i !== idx) }));
  };

  const updateItem = (idx: number, field: string, value: string) => {
    setForm((f: any) => ({
      ...f,
      items: f.items.map((it: any, i: number) => i === idx ? { ...it, [field]: value } : it),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.imageUrl) { setMessage(tr("rx.needImg", "Please upload prescription image")); return; }
    setSaving(true);
    setMessage("");

    const res = await fetch("/api/prescriptions/upload", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        ...form,
        items: form.items.filter((i: any) => i.medicineName.trim()),
      }),
    });

    const data = await res.json();
    setSaving(false);

    if (res.ok) {
      setShowForm(false);
      setForm({ ...EMPTY_FORM, items: [{ ...EMPTY_ITEM }] });
      load();
    } else {
      setMessage(data.message || tr("rx.saveFail", "Failed to upload"));
    }
  };

  const getStatusBadge = (s: string) => {
    const base = "px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wide border flex items-center gap-1 w-fit";
    switch (s) {
      case "VERIFIED": return <span className={`bg-emerald-50 text-emerald-700 border-emerald-200 ${base}`}><ShieldCheck size={12} /> {tr("rx.st.VERIFIED", "Verified")}</span>;
      case "REJECTED": return <span className={`bg-red-50 text-red-700 border-red-200 ${base}`}><XCircle size={12} /> {tr("rx.st.REJECTED", "Rejected")}</span>;
      case "PENDING":
      default: return <span className={`bg-amber-50 text-amber-700 border-amber-200 ${base}`}><Clock size={12} /> {tr("rx.st.PENDING", "Under Review")}</span>;
    }
  };

  const fieldCls = "w-full px-4 py-2.5 bg-white border border-slate-300 rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none text-sm text-slate-900 placeholder:text-slate-500";
  const smallCls = "w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 placeholder:text-slate-500";

  return (
    <div className="min-h-screen text-slate-900" style={{ background: "linear-gradient(180deg,#eaf3ff 0%,#f6f9ff 60%,#ffffff 100%)" }}>
      <div className="p-4 max-w-5xl mx-auto pb-28">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 mb-5">
          <div className="min-w-0">
            <h1 className="text-xl font-black text-slate-800 flex items-center gap-2">
              <FileText className="text-blue-600 shrink-0" size={22} /> {tr("rx.title", "My Prescriptions")}
            </h1>
            <p className="text-slate-500 text-[13px] mt-1">{tr("rx.sub", "Manage your medical records")}</p>
          </div>
          <button onClick={() => setShowForm(true)} className="shrink-0 bg-gradient-to-r from-blue-600 to-sky-500 text-white px-4 py-2.5 rounded-2xl text-sm font-bold flex items-center gap-1.5 shadow-md shadow-blue-500/25 transition-all">
            <Plus size={16} /> {tr("rx.upload", "Upload")}
          </button>
        </div>

        {/* Content */}
        {loading ? (
          <div className="space-y-4">
            {[1, 2].map(i => <div key={i} className="h-32 bg-white/70 animate-pulse rounded-3xl"></div>)}
          </div>
        ) : prescriptions.length === 0 ? (
          <div className="bg-white/90 backdrop-blur p-10 text-center rounded-3xl border border-white shadow-[0_8px_30px_-10px_rgba(30,64,175,0.15)]">
            <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <FileImage className="text-slate-300" size={32} />
            </div>
            <h3 className="text-lg font-black text-slate-800 mb-1">{tr("rx.emptyTitle", "No prescriptions yet")}</h3>
            <p className="text-slate-500 text-sm mb-6">{tr("rx.emptySub", "Upload your first prescription to keep your records safe.")}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {prescriptions.map((p) => (
              <div key={p.id} className="bg-white/90 backdrop-blur p-5 rounded-3xl border border-white shadow-[0_8px_30px_-10px_rgba(30,64,175,0.15)] flex flex-col gap-4">
                <div className="flex gap-4">
                  {/* Image Thumbnail or Icon */}
                  <div className="w-16 h-20 rounded-2xl border border-slate-200 bg-slate-50 shrink-0 overflow-hidden flex items-center justify-center">
                    {p.imageUrl ? (
                      <img src={p.imageUrl} alt="Rx" className="w-full h-full object-cover" />
                    ) : (
                      <FileText className="text-blue-400" size={24} />
                    )}
                  </div>

                  <div className="flex-1 min-w-0 flex flex-col py-1">
                    <div className="mb-2">{getStatusBadge(p.status)}</div>
                    <h3 className="text-sm font-extrabold text-slate-800 line-clamp-1">
                      {p.doctorName ? tr("ap.dr", "Dr.") + " " + p.doctorName : tr("rx.digital", "Digital Prescription")}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">{tr("rx.medicines", "{n} medicines").replace("{n}", String(p.items?.length || 0))}</p>
                    <p className="text-[11px] text-slate-400 mt-auto pt-2">{new Date(p.createdAt).toLocaleDateString()}</p>
                  </div>
                </div>

                <button
                  onClick={() => router.push(`/dashboard/prescriptions/${p.id}`)}
                  className="w-full bg-slate-50 hover:bg-blue-50 border border-slate-200 hover:border-blue-200 text-slate-700 hover:text-blue-700 py-2.5 rounded-2xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Eye size={14} /> {tr("rx.view", "View Details")}
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Upload Form Modal */}
        {showForm && (
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div className="bg-white text-slate-900 rounded-t-3xl sm:rounded-3xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-2xl">
              <div className="flex justify-between items-center p-5 border-b border-slate-100 sticky top-0 bg-white/95 backdrop-blur-md z-10">
                <h2 className="font-black text-lg text-slate-800">{tr("rx.modal", "Upload Prescription")}</h2>
                <button onClick={() => setShowForm(false)} className="p-2 bg-slate-100 text-slate-500 rounded-full hover:bg-slate-200 transition-colors">
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-5 space-y-5">
                {/* Image Upload */}
                <div>
                  <label className="block text-sm font-bold text-slate-800 mb-1.5">{tr("rx.img", "Prescription Image *")}</label>
                  {form.imageUrl ? (
                    <div className="relative w-full h-48 rounded-2xl overflow-hidden border border-slate-300">
                      <img src={form.imageUrl} alt="Preview" className="w-full h-full object-cover" />
                      <button type="button" onClick={() => setForm((f: any) => ({ ...f, imageUrl: "" }))} className="absolute top-2 end-2 bg-red-500 text-white p-2 rounded-full shadow-lg hover:bg-red-600">
                        <X size={16} />
                      </button>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-slate-300 rounded-2xl cursor-pointer hover:bg-slate-50 hover:border-blue-400 transition-colors bg-slate-50/50">
                      <Upload size={24} className="text-slate-400 mb-2" />
                      <span className="text-sm font-medium text-slate-700">{uploading ? tr("rx.uploading", "Uploading...") : tr("rx.click", "Click to upload image")}</span>
                      <span className="text-xs text-slate-500 mt-1">{tr("rx.fmt", "JPG, PNG up to 5MB")}</span>
                      <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                    </label>
                  )}
                </div>

                {/* Doctor & Hospital */}
                <div className="grid grid-cols-2 gap-3">
                  <input type="text" value={form.doctorName} onChange={(e) => setForm({ ...form, doctorName: e.target.value })} placeholder={tr("rx.docName", "Doctor Name")} className={fieldCls} />
                  <input type="text" value={form.hospitalName} onChange={(e) => setForm({ ...form, hospitalName: e.target.value })} placeholder={tr("rx.hospital", "Hospital/Clinic")} className={fieldCls} />
                </div>

                {/* Diagnosis */}
                <input type="text" value={form.diagnosis} onChange={(e) => setForm({ ...form, diagnosis: e.target.value })} placeholder={tr("rx.diagnosis", "Diagnosis (Optional)")} className={fieldCls} />

                {/* Dynamic Medicines */}
                <div>
                  <div className="flex justify-between items-center mb-3">
                    <label className="text-sm font-bold text-slate-800">{tr("rx.meds", "Medicines (Optional)")}</label>
                    <button type="button" onClick={addItem} className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1">
                      <Plus size={14} /> {tr("rx.add", "Add")}
                    </button>
                  </div>
                  <div className="space-y-3">
                    {form.items.map((it: any, idx: number) => (
                      <div key={idx} className="p-3 bg-slate-50 border border-slate-200 rounded-2xl space-y-2 relative">
                        <div className="flex justify-between items-center">
                          <span className="text-xs font-bold text-slate-500">#{idx + 1}</span>
                          {form.items.length > 1 && (
                            <button type="button" onClick={() => removeItem(idx)} className="text-red-500 hover:text-red-600 p-1">
                              <X size={14} />
                            </button>
                          )}
                        </div>
                        <input type="text" value={it.medicineName} onChange={(e) => updateItem(idx, "medicineName", e.target.value)} placeholder={tr("rx.medName", "Medicine Name")} className={smallCls} />
                        <div className="grid grid-cols-2 gap-2">
                          <input type="text" value={it.strength} onChange={(e) => updateItem(idx, "strength", e.target.value)} placeholder={tr("rx.strength", "Strength (e.g. 500mg)")} className={smallCls} />
                          <input type="text" value={it.frequency} onChange={(e) => updateItem(idx, "frequency", e.target.value)} placeholder={tr("rx.freq", "Frequency (e.g. 1+0+1)")} className={smallCls} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} placeholder={tr("rx.notes", "Additional notes...")} className={fieldCls} />

                {message && <p className="text-sm text-center text-red-600 bg-red-50 p-2 rounded-xl">{message}</p>}

                <button type="submit" disabled={saving || uploading} className="w-full bg-gradient-to-r from-blue-600 to-sky-500 text-white py-3.5 rounded-2xl font-black transition-all disabled:opacity-50 shadow-lg shadow-blue-500/20">
                  {saving ? tr("rx.uploading", "Uploading...") : tr("rx.save", "Save Prescription")}
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
