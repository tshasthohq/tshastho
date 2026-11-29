"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useLanguage } from "@/i18n/LanguageProvider";
import { Shield, Plus, X, Trash2, User, Clock } from "lucide-react";

export default function ConsentsPage() {
  const { user } = useAuth();
  const { t: tr } = useLanguage();
  const [consents, setConsents] = useState<any[]>([]);
  const [doctors, setDoctors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [form, setForm] = useState({
    doctorId: "",
    scope: "FULL_HISTORY",
    expiresAt: "",
  });

  const load = async () => {
    setLoading(true);
    const [cRes, dRes] = await Promise.all([
      fetch("/api/patients/me/consents", { credentials: "include" }).then(r => r.json()),
      fetch("/api/doctors?limit=100", { credentials: "include" }).then(r => r.json()).catch(() => ({})),
    ]);
    setConsents(cRes.consents || []);
    setDoctors(dRes.doctors || []);
    setLoading(false);
  };

  useEffect(() => { if (user) load(); }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.doctorId) { setMessage(tr("cs.selectPh", "Select a doctor")); return; }
    setSaving(true);
    setMessage("");
    const res = await fetch("/api/patients/me/consents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        doctorId: form.doctorId,
        scope: form.scope,
        expiresAt: form.expiresAt || undefined,
      }),
    });
    const data = await res.json();
    setSaving(false);
    if (res.ok) {
      setShowForm(false);
      setForm({ doctorId: "", scope: "FULL_HISTORY", expiresAt: "" });
      load();
    } else {
      setMessage(data.message || tr("ap.failed", "Action failed"));
    }
  };

  const handleRevoke = async (id: string) => {
    if (!confirm(tr("cs.confirmRevoke", "Revoke this doctor's access?"))) return;
    const res = await fetch(`/api/patients/me/consents?id=${id}`, {
      method: "DELETE", credentials: "include",
    });
    if (res.ok) load();
  };

  const statusColor = (s: string) => {
    switch (s) {
      case "ACTIVE": return "bg-emerald-50 text-emerald-700 border-emerald-200";
      case "REVOKED": return "bg-red-50 text-red-700 border-red-200";
      case "EXPIRED": return "bg-slate-50 text-slate-700 border-slate-200";
      default: return "bg-amber-50 text-amber-700 border-amber-200";
    }
  };

  const scopeLabel = (s: string) => tr("cs.sc." + s, s);

  const fieldCls = "w-full px-3 py-2.5 bg-white text-slate-900 border border-slate-200 rounded-2xl text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none";
  const labelCls = "text-xs font-bold text-slate-600 mb-1 block";

  return (
    <div className="min-h-screen text-slate-900" style={{ background: "linear-gradient(180deg,#eaf3ff 0%,#f6f9ff 60%,#ffffff 100%)" }}>
      <div className="p-4 max-w-3xl mx-auto pb-28">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2 min-w-0">
            <Shield className="text-blue-600 shrink-0" size={22} />
            <h1 className="text-xl font-black text-slate-800">{tr("cs.title", "Doctor Access")}</h1>
          </div>
          <button
            onClick={() => setShowForm(true)}
            className="shrink-0 flex items-center gap-1.5 bg-gradient-to-r from-blue-600 to-sky-500 text-white px-4 py-2.5 rounded-2xl text-sm font-bold shadow-md shadow-blue-500/25"
          >
            <Plus size={16} /> {tr("cs.grant", "Grant")}
          </button>
        </div>

        <div className="bg-blue-50/80 border border-blue-100 rounded-3xl p-4 mb-5">
          <h3 className="text-xs font-black text-blue-800 mb-1">🔐 {tr("cs.privacyTitle", "Privacy Protection")}</h3>
          <p className="text-xs text-blue-700 leading-relaxed">
            {tr("cs.privacyText", "Only doctors you explicitly grant access can view your medical history. You can revoke access anytime.")}
          </p>
        </div>

        {loading ? (
          <div className="text-center text-slate-500 p-8">{tr("tm.loading", "Loading...")}</div>
        ) : consents.length === 0 ? (
          <div className="bg-white/90 backdrop-blur p-8 text-center rounded-3xl border border-white shadow-sm">
            <Shield className="mx-auto text-slate-300 mb-2" size={40} />
            <p className="text-slate-500 text-sm">{tr("cs.none", "No doctors have access to your history.")}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {consents.map((c) => (
              <div key={c.id} className="bg-white/90 backdrop-blur p-4 rounded-3xl border border-white shadow-[0_8px_30px_-10px_rgba(30,64,175,0.15)]">
                <div className="flex justify-between items-start gap-3 mb-3">
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    <div className="w-11 h-11 bg-gradient-to-br from-blue-50 to-sky-100 rounded-2xl flex items-center justify-center shrink-0">
                      <User className="text-blue-600" size={18} />
                    </div>
                    <div className="min-w-0">
                      <div className="font-extrabold text-slate-800 truncate">
                        {tr("ap.dr", "Dr.")} {c.doctor?.user?.name}
                      </div>
                      <div className="text-xs text-blue-600 font-semibold">{c.doctor?.specialty}</div>
                    </div>
                  </div>
                  <span className={`shrink-0 px-2.5 py-1 rounded-full text-[10px] font-black border ${statusColor(c.status)}`}>
                    {tr("cs.st." + c.status, c.status)}
                  </span>
                </div>

                <div className="bg-slate-50 p-3 rounded-2xl mb-3 text-xs">
                  <div className="text-slate-500">{tr("cs.scope", "Scope")}</div>
                  <div className="font-bold text-slate-800">{scopeLabel(c.scope)}</div>
                </div>

                <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                  <div className="flex items-center gap-1">
                    <Clock size={12} />
                    {c.expiresAt
                      ? tr("cs.expires", "Expires {d}").replace("{d}", new Date(c.expiresAt).toLocaleDateString())
                      : tr("cs.never", "Never expires")}
                  </div>
                  {c.status === "ACTIVE" && (
                    <button
                      onClick={() => handleRevoke(c.id)}
                      className="flex items-center gap-1 text-red-600 font-bold bg-red-50 px-3 py-1.5 rounded-xl"
                    >
                      <Trash2 size={12} /> {tr("cs.revoke", "Revoke")}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {showForm && (
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div className="bg-white text-slate-900 rounded-t-3xl sm:rounded-3xl w-full max-w-md max-h-[90vh] overflow-y-auto shadow-2xl">
              <div className="flex justify-between items-center p-5 border-b border-slate-100">
                <h2 className="font-black text-lg text-slate-800">{tr("cs.modalTitle", "Grant Doctor Access")}</h2>
                <button onClick={() => setShowForm(false)} className="p-2 bg-slate-100 text-slate-500 rounded-full">
                  <X size={18} />
                </button>
              </div>
              <form onSubmit={handleSubmit} className="p-5 space-y-4">
                <div>
                  <label className={labelCls}>{tr("cs.selectDoc", "Select Doctor *")}</label>
                  <select required value={form.doctorId}
                    onChange={(e) => setForm({ ...form, doctorId: e.target.value })}
                    className={fieldCls}>
                    <option value="">{tr("cs.selectPh", "Select a doctor")}</option>
                    {doctors.map((d) => (
                      <option key={d.id} value={d.id}>
                        {tr("ap.dr", "Dr.")} {d.user?.name} {d.specialty ? `— ${d.specialty}` : ""}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelCls}>{tr("cs.accessScope", "Access Scope *")}</label>
                  <select value={form.scope}
                    onChange={(e) => setForm({ ...form, scope: e.target.value })}
                    className={fieldCls}>
                    <option value="FULL_HISTORY">{scopeLabel("FULL_HISTORY")}</option>
                    <option value="PRESCRIPTIONS_ONLY">{scopeLabel("PRESCRIPTIONS_ONLY")}</option>
                    <option value="SPECIFIC_REPORTS">{scopeLabel("SPECIFIC_REPORTS")}</option>
                    <option value="CURRENT_VISIT">{scopeLabel("CURRENT_VISIT")}</option>
                  </select>
                </div>

                <div>
                  <label className={labelCls}>{tr("cs.expiresOn", "Expires On (optional)")}</label>
                  <input type="date" value={form.expiresAt}
                    onChange={(e) => setForm({ ...form, expiresAt: e.target.value })}
                    className={fieldCls} />
                  <p className="text-[11px] text-slate-500 mt-1">
                    {tr("cs.leaveEmpty", "Leave empty for permanent access")}
                  </p>
                </div>

                {message && <p className="text-sm text-red-600 font-semibold">{message}</p>}

                <button type="submit" disabled={saving}
                  className="w-full bg-gradient-to-r from-blue-600 to-sky-500 text-white py-3.5 rounded-2xl font-black shadow-lg shadow-blue-500/20 disabled:opacity-50">
                  {saving ? tr("cs.granting", "Granting...") : tr("cs.grantBtn", "Grant Access")}
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
