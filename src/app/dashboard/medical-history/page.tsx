"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useLanguage } from "@/i18n/LanguageProvider";
import {
  Heart, AlertTriangle, Pill, Users, Plus, X, Trash2, Activity,
  Calendar, ShieldAlert
} from "lucide-react";

const ALLERGY_TYPES = ["DRUG", "FOOD", "ENVIRONMENTAL", "OTHER"];
const SEVERITY = ["MILD", "MODERATE", "SEVERE", "LIFE_THREATENING"];
const CONDITION_TYPES = ["CONDITION", "SURGERY", "HOSPITALIZATION", "PROCEDURE"];

const EMPTY_ALLERGY = { allergen: "", type: "DRUG", severity: "MODERATE", reaction: "" };
const EMPTY_CONDITION = { name: "", type: "CONDITION", diagnosedDate: "", hospital: "", doctorName: "", notes: "", isChronic: false };
const EMPTY_MED = { medicineName: "", dosage: "", frequency: "", startDate: "", isOngoing: true, prescribedBy: "", notes: "" };
const EMPTY_FAMILY = { relation: "", condition: "", notes: "" };

type TabKey = "allergies" | "conditions" | "medications" | "family";

export default function MedicalHistoryPage() {
  const { user } = useAuth();
  const { t: tr } = useLanguage();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<TabKey>("allergies");
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const [allergyForm, setAllergyForm] = useState(EMPTY_ALLERGY);
  const [conditionForm, setConditionForm] = useState(EMPTY_CONDITION);
  const [medicationForm, setMedicationForm] = useState(EMPTY_MED);
  const [familyForm, setFamilyForm] = useState(EMPTY_FAMILY);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/patients/me/medical-history", { credentials: "include", cache: "no-store" });
      const d = await res.json();
      setData(d);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { if (user) load(); }, [user]);

  const handleAdd = async (kind: string, payload: any) => {
    setSaving(true);
    setMessage("");
    try {
      const res = await fetch("/api/patients/me/medical-history", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ kind, data: payload }),
      });
      const d = await res.json();
      if (res.ok) {
        setShowForm(false);
        setAllergyForm(EMPTY_ALLERGY);
        setConditionForm(EMPTY_CONDITION);
        setMedicationForm(EMPTY_MED);
        setFamilyForm(EMPTY_FAMILY);
        load();
      } else {
        setMessage(d.message || tr("mh.fail", "Failed to add record"));
      }
    } catch {
      setMessage(tr("mh.net", "Network error"));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, kind: string) => {
    if (!confirm(tr("mh.confirm", "Remove this record?"))) return;
    try {
      const res = await fetch(`/api/patients/me/medical-history?id=${id}&kind=${kind}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (res.ok) load();
    } catch (err) {
      console.error(err);
    }
  };

  const severityColor = (s: string) => {
    switch (s) {
      case "LIFE_THREATENING": return "bg-red-100 text-red-700 border-red-200";
      case "SEVERE": return "bg-orange-100 text-orange-700 border-orange-200";
      case "MODERATE": return "bg-amber-100 text-amber-700 border-amber-200";
      default: return "bg-yellow-100 text-yellow-700 border-yellow-200";
    }
  };

  const tabs = [
    { k: "allergies" as TabKey, label: tr("mh.tab.allergies", "Allergies"), icon: AlertTriangle, count: data?.allergies?.length || 0 },
    { k: "conditions" as TabKey, label: tr("mh.tab.conditions", "Conditions"), icon: Heart, count: data?.conditions?.length || 0 },
    { k: "medications" as TabKey, label: tr("mh.tab.medications", "Medications"), icon: Pill, count: data?.medications?.length || 0 },
    { k: "family" as TabKey, label: tr("mh.tab.family", "Family"), icon: Users, count: data?.familyHistory?.length || 0 },
  ];

  const bg = { background: "linear-gradient(180deg,#eaf3ff 0%,#f6f9ff 60%,#ffffff 100%)" };
  const fieldCls = "w-full px-4 py-3 bg-white border border-slate-300 rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none text-sm font-medium text-slate-900 placeholder:text-slate-400";
  const btnCls = "w-full bg-gradient-to-r from-blue-600 to-sky-500 text-white py-3.5 rounded-2xl font-black transition-all disabled:opacity-50 shadow-lg shadow-blue-500/20 mt-2";
  const cardCls = "bg-white/90 backdrop-blur p-4 rounded-3xl border border-white shadow-[0_8px_30px_-10px_rgba(30,64,175,0.15)] flex items-start justify-between gap-3";
  const delCls = "text-slate-400 hover:text-red-500 hover:bg-red-50 p-2 rounded-xl transition-colors shrink-0";
  const saveLbl = saving ? tr("mh.saving", "Saving...") : tr("mh.btn." + tab, "Add");
  const fmt = (d: string) => new Date(d).toLocaleDateString();

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center" style={bg}>
      <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
    </div>
  );

  return (
    <div className="min-h-screen text-slate-900 pb-28" style={bg}>
      <div className="max-w-3xl mx-auto p-4 sm:p-6">

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-black text-slate-800 flex items-center gap-2">
              <Activity className="text-blue-600" size={26} /> {tr("mh.title", "Medical History")}
            </h1>
            <p className="text-sm text-slate-500 mt-1">{tr("mh.sub", "Secure & verified health records")}</p>
          </div>
          <button
            onClick={() => { setMessage(""); setShowForm(true); }}
            className="bg-gradient-to-r from-blue-600 to-sky-500 text-white px-5 py-2.5 rounded-2xl text-sm font-bold flex items-center justify-center gap-2 shadow-lg shadow-blue-500/20 w-full sm:w-auto"
          >
            <Plus size={18} /> {tr("mh.add", "Add Record")}
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          {tabs.map((t) => {
            const Icon = t.icon;
            const isActive = tab === t.k;
            return (
              <button
                key={t.k}
                onClick={() => setTab(t.k)}
                className={`flex flex-col items-center justify-center p-3 rounded-2xl border transition-all ${
                  isActive
                    ? "bg-gradient-to-br from-blue-600 to-sky-500 border-blue-600 text-white shadow-lg shadow-blue-500/20"
                    : "bg-white/90 border-white text-slate-600 shadow-sm"
                }`}
              >
                <Icon size={20} className={isActive ? "mb-1.5 text-white" : "mb-1.5 text-slate-400"} />
                <span className="text-xs font-bold">{t.label}</span>
                {t.count > 0 && (
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full mt-1.5 ${isActive ? "bg-white/20 text-white" : "bg-blue-50 text-blue-600"}`}>
                    {t.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="space-y-3">

          {tab === "allergies" && (
            !data?.allergies || data.allergies.length === 0 ? <EmptyState text={tr("mh.empty.allergies", "No allergies recorded.")} /> :
            data.allergies.map((a: any) => (
              <div key={a.id} className={cardCls}>
                <div className="min-w-0">
                  <div className="flex items-center flex-wrap gap-2 mb-1">
                    <h3 className="font-bold text-slate-800 text-base" dir="auto">{a.allergen}</h3>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${severityColor(a.severity)}`}>
                      {tr("mh.sev." + a.severity, String(a.severity).replace(/_/g, " "))}
                    </span>
                  </div>
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">{tr("mh.at." + a.type, a.type)}</p>
                  {a.reaction && (
                    <div className="bg-slate-50 rounded-xl p-2.5 text-sm text-slate-700 border border-slate-100" dir="auto">
                      <span className="font-semibold text-slate-500">{tr("mh.reaction", "Reaction:")}</span> {a.reaction}
                    </div>
                  )}
                </div>
                <button onClick={() => handleDelete(a.id, "ALLERGY")} className={delCls}><Trash2 size={18} /></button>
              </div>
            ))
          )}

          {tab === "conditions" && (
            !data?.conditions || data.conditions.length === 0 ? <EmptyState text={tr("mh.empty.conditions", "No medical conditions recorded.")} /> :
            data.conditions.map((c: any) => (
              <div key={c.id} className={cardCls}>
                <div className="min-w-0">
                  <div className="flex items-center flex-wrap gap-2 mb-1">
                    <h3 className="font-bold text-slate-800 text-base" dir="auto">{c.name}</h3>
                    {c.isChronic && <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-700 border border-purple-200">{tr("mh.chronic", "Chronic")}</span>}
                  </div>
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">{tr("mh.ct." + c.type, c.type)}</p>
                  <div className="space-y-1 text-sm text-slate-600">
                    {c.diagnosedDate && <p className="flex items-center gap-1.5"><Calendar size={14} className="text-slate-400" /> {tr("mh.diagnosed", "Diagnosed:")} {fmt(c.diagnosedDate)}</p>}
                    {c.hospital && <p className="flex items-center gap-1.5" dir="auto"><Activity size={14} className="text-slate-400" /> {c.hospital}</p>}
                  </div>
                </div>
                <button onClick={() => handleDelete(c.id, "CONDITION")} className={delCls}><Trash2 size={18} /></button>
              </div>
            ))
          )}

          {tab === "medications" && (
            !data?.medications || data.medications.length === 0 ? <EmptyState text={tr("mh.empty.medications", "No current medications.")} /> :
            data.medications.map((m: any) => (
              <div key={m.id} className={cardCls}>
                <div className="min-w-0">
                  <h3 className="font-bold text-slate-800 text-base mb-1" dir="auto">
                    {m.medicineName} {m.dosage && <span className="text-sm font-medium text-slate-500">({m.dosage})</span>}
                  </h3>
                  <div className="bg-slate-50 rounded-xl p-2.5 text-sm text-slate-700 border border-slate-100 inline-block" dir="auto">
                    {m.frequency || tr("mh.asDirected", "As directed")}
                  </div>
                  <div className="mt-2 space-y-1 text-xs text-slate-500">
                    {m.startDate && <p>{tr("mh.started", "Started:")} {fmt(m.startDate)}</p>}
                    {m.prescribedBy && <p dir="auto">{tr("mh.prescribed", "Prescribed by:")} {m.prescribedBy}</p>}
                  </div>
                </div>
                <button onClick={() => handleDelete(m.id, "MEDICATION")} className={delCls}><Trash2 size={18} /></button>
              </div>
            ))
          )}

          {tab === "family" && (
            !data?.familyHistory || data.familyHistory.length === 0 ? <EmptyState text={tr("mh.empty.family", "No family history recorded.")} /> :
            data.familyHistory.map((f: any) => (
              <div key={f.id} className={cardCls}>
                <div className="min-w-0">
                  <h3 className="font-bold text-slate-800 text-base mb-1" dir="auto">
                    {f.relation} <span className="text-slate-400 font-normal text-sm mx-1">•</span> {f.condition}
                  </h3>
                  {f.notes && <p className="text-sm text-slate-600 mt-2 bg-slate-50 p-2 rounded-xl" dir="auto">{f.notes}</p>}
                </div>
                <button onClick={() => handleDelete(f.id, "FAMILY")} className={delCls}><Trash2 size={18} /></button>
              </div>
            ))
          )}

        </div>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={() => setShowForm(false)}>
          <div className="bg-white rounded-t-3xl sm:rounded-3xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center p-5 border-b border-slate-100 sticky top-0 bg-white/95 backdrop-blur-md z-10">
              <h2 className="font-black text-lg text-slate-800">{tr("mh.addTitle." + tab, "Add New")}</h2>
              <button onClick={() => setShowForm(false)} className="p-2 bg-slate-100 text-slate-500 rounded-full hover:bg-slate-200 transition-colors"><X size={18} /></button>
            </div>

            <div className="p-5 space-y-4">
              {tab === "allergies" && (
                <>
                  <input value={allergyForm.allergen} onChange={(e) => setAllergyForm({ ...allergyForm, allergen: e.target.value })} placeholder={tr("mh.ph.allergen", "Allergen name (e.g. Penicillin) *")} className={fieldCls} />
                  <div className="grid grid-cols-2 gap-3">
                    <select value={allergyForm.type} onChange={(e) => setAllergyForm({ ...allergyForm, type: e.target.value })} className={fieldCls}>
                      {ALLERGY_TYPES.map(t => <option key={t} value={t}>{tr("mh.at." + t, t)}</option>)}
                    </select>
                    <select value={allergyForm.severity} onChange={(e) => setAllergyForm({ ...allergyForm, severity: e.target.value })} className={fieldCls}>
                      {SEVERITY.map(s => <option key={s} value={s}>{tr("mh.sev." + s, s.replace("_", " "))}</option>)}
                    </select>
                  </div>
                  <textarea value={allergyForm.reaction} onChange={(e) => setAllergyForm({ ...allergyForm, reaction: e.target.value })} rows={2} placeholder={tr("mh.ph.reaction", "Reaction (rash, swelling, etc.)")} className={fieldCls + " resize-none"} />
                  <button onClick={() => handleAdd("ALLERGY", allergyForm)} disabled={saving || !allergyForm.allergen} className={btnCls}>{saveLbl}</button>
                </>
              )}

              {tab === "conditions" && (
                <>
                  <input value={conditionForm.name} onChange={(e) => setConditionForm({ ...conditionForm, name: e.target.value })} placeholder={tr("mh.ph.condName", "Condition name *")} className={fieldCls} />
                  <div className="grid grid-cols-2 gap-3">
                    <select value={conditionForm.type} onChange={(e) => setConditionForm({ ...conditionForm, type: e.target.value })} className={fieldCls}>
                      {CONDITION_TYPES.map(t => <option key={t} value={t}>{tr("mh.ct." + t, t)}</option>)}
                    </select>
                    <input type="date" value={conditionForm.diagnosedDate} onChange={(e) => setConditionForm({ ...conditionForm, diagnosedDate: e.target.value })} className={fieldCls} />
                  </div>
                  <input value={conditionForm.hospital} onChange={(e) => setConditionForm({ ...conditionForm, hospital: e.target.value })} placeholder={tr("mh.ph.hospital", "Hospital (optional)")} className={fieldCls} />
                  <label className="flex items-center gap-2 p-3 bg-slate-50 rounded-2xl border border-slate-200 cursor-pointer">
                    <input type="checkbox" checked={conditionForm.isChronic} onChange={(e) => setConditionForm({ ...conditionForm, isChronic: e.target.checked })} className="w-4 h-4 accent-blue-600" />
                    <span className="text-sm font-semibold text-slate-700">{tr("mh.chronicCheck", "This is a chronic condition")}</span>
                  </label>
                  <button onClick={() => handleAdd("CONDITION", conditionForm)} disabled={saving || !conditionForm.name} className={btnCls}>{saveLbl}</button>
                </>
              )}

              {tab === "medications" && (
                <>
                  <input value={medicationForm.medicineName} onChange={(e) => setMedicationForm({ ...medicationForm, medicineName: e.target.value })} placeholder={tr("mh.ph.medName", "Medicine name *")} className={fieldCls} />
                  <div className="grid grid-cols-2 gap-3">
                    <input value={medicationForm.dosage} onChange={(e) => setMedicationForm({ ...medicationForm, dosage: e.target.value })} placeholder={tr("mh.ph.dosage", "Dosage (500mg)")} className={fieldCls} />
                    <input value={medicationForm.frequency} onChange={(e) => setMedicationForm({ ...medicationForm, frequency: e.target.value })} placeholder={tr("mh.ph.freq", "Frequency (1+0+1)")} className={fieldCls} />
                  </div>
                  <input type="date" value={medicationForm.startDate} onChange={(e) => setMedicationForm({ ...medicationForm, startDate: e.target.value })} className={fieldCls} />
                  <label className="flex items-center gap-2 p-3 bg-slate-50 rounded-2xl border border-slate-200 cursor-pointer">
                    <input type="checkbox" checked={medicationForm.isOngoing} onChange={(e) => setMedicationForm({ ...medicationForm, isOngoing: e.target.checked })} className="w-4 h-4 accent-blue-600" />
                    <span className="text-sm font-semibold text-slate-700">{tr("mh.ongoing", "Currently taking this medication")}</span>
                  </label>
                  <button onClick={() => handleAdd("MEDICATION", medicationForm)} disabled={saving || !medicationForm.medicineName} className={btnCls}>{saveLbl}</button>
                </>
              )}

              {tab === "family" && (
                <>
                  <input value={familyForm.relation} onChange={(e) => setFamilyForm({ ...familyForm, relation: e.target.value })} placeholder={tr("mh.ph.relation", "Relation (Father, Mother, etc.) *")} className={fieldCls} />
                  <input value={familyForm.condition} onChange={(e) => setFamilyForm({ ...familyForm, condition: e.target.value })} placeholder={tr("mh.ph.famCond", "Condition (Diabetes, etc.) *")} className={fieldCls} />
                  <textarea value={familyForm.notes} onChange={(e) => setFamilyForm({ ...familyForm, notes: e.target.value })} rows={2} placeholder={tr("mh.ph.notes", "Additional notes...")} className={fieldCls + " resize-none"} />
                  <button onClick={() => handleAdd("FAMILY", familyForm)} disabled={saving || !familyForm.relation || !familyForm.condition} className={btnCls}>{saveLbl}</button>
                </>
              )}

              {message && <p className="text-sm text-center text-red-600 bg-red-50 p-3 rounded-2xl font-medium">{message}</p>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="bg-white/90 backdrop-blur border border-white rounded-3xl p-8 text-center shadow-sm">
      <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-4">
        <ShieldAlert className="text-blue-300" size={32} />
      </div>
      <p className="text-slate-500 font-medium">{text}</p>
    </div>
  );
}
