"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Calendar, Plus, Trash2, Save, Clock, CalendarX, X } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";

const DAYS = [
  { value: "SATURDAY", label: "Saturday" },
  { value: "SUNDAY", label: "Sunday" },
  { value: "MONDAY", label: "Monday" },
  { value: "TUESDAY", label: "Tuesday" },
  { value: "WEDNESDAY", label: "Wednesday" },
  { value: "THURSDAY", label: "Thursday" },
  { value: "FRIDAY", label: "Friday" },
];

export default function DoctorSchedulePage() {
  const { t: tr } = useLanguage();
  const { user } = useAuth();
  const [tab, setTab] = useState<"schedule" | "leaves">("schedule");
  const [schedules, setSchedules] = useState<any[]>([]);
  const [leaves, setLeaves] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [chambers, setChambers] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const [showLeaveForm, setShowLeaveForm] = useState(false);
  const [leaveForm, setLeaveForm] = useState({ startDate: "", endDate: "", reason: "" });

  const load = async () => {
    setLoading(true);
    try {
      const [s, l, c] = await Promise.all([
        fetch('/api/doctor/schedule', { credentials: 'include' }).then(r => r.json()).catch(() => ({})),
        fetch('/api/doctor/leaves', { credentials: 'include' }).then(r => r.json()).catch(() => ({})),
        fetch('/api/doctor/chambers', { credentials: 'include' }).then(r => r.json()).catch(() => ({})),
      ]);
      setSchedules(s.schedules || []);
      setLeaves(l.leaves || []);
      setChambers(c?.chambers || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };
  
  useEffect(() => { if (user) load(); }, [user]);

  const [defaultMode, setDefaultMode] = useState<"SLOT" | "SERIAL">("SLOT");
  useEffect(() => {
    fetch('/api/doctor/practice-settings', { credentials: 'include' })
      .then(r => r.json())
      .then(d => { if (d?.saved && d?.settings?.defaultBookingMode === 'SERIAL') setDefaultMode('SERIAL'); })
      .catch(() => {});
  }, []);

  const addSlot = (dayOfWeek: string) => {
    setSchedules([...schedules, {
      dayOfWeek,
      startTime: "09:00",
      endTime: "13:00",
      slotDuration: 30,
      maxPatients: 10,
      slotType: "IN_PERSON",
      chamberAddress: "",
      consultationFee: 0,
      bookingMode: defaultMode,
      maxSerials: null,
    }]);
  };

  const removeSlot = (idx: number) => {
    setSchedules(schedules.filter((_, i) => i !== idx));
  };

  const updateSlot = (idx: number, field: string, value: any) => {
    setSchedules(schedules.map((s, i) => i === idx ? { ...s, [field]: value } : s));
  };

  const saveSchedule = async () => {
        const toMin = (t: string) => { const [h, m] = String(t).split(':').map(Number); return h * 60 + m; };
    const byDay: Record<string, any[]> = {};
    const modeMap: Record<string, Set<string>> = {};
    for (const r of schedules) {
      if (!r.startTime || !r.endTime) { setMessage("❌ " + r.dayOfWeek + tr("px.887c5ca3", ": start and end time required")); return; }
      if (toMin(r.endTime) <= toMin(r.startTime)) { setMessage("❌ " + r.dayOfWeek + tr("px.6f7212fc", ": end time must be after start time")); return; }
      const mode = r.bookingMode || "SLOT";
      if (mode === "SERIAL" && !r.maxSerials) { setMessage("❌ " + r.dayOfWeek + tr("px.bb13057b", ": Max Serials is required for Serial mode")); return; }
      if (!byDay[r.dayOfWeek]) byDay[r.dayOfWeek] = [];
      byDay[r.dayOfWeek].push(r);
      const k = r.dayOfWeek + "|" + (r.chamberId || "");
      if (!modeMap[k]) modeMap[k] = new Set();
      modeMap[k].add(mode);
    }
    for (const k of Object.keys(modeMap)) {
      if (modeMap[k].size > 1) { setMessage("❌ " + k.split("|")[0] + tr("px.9696b716", ": Serial and Time Slot cannot be mixed in the same chamber on the same day")); return; }
    }
    for (const day of Object.keys(byDay)) {
      const sorted = [...byDay[day]].sort((a, b) => toMin(a.startTime) - toMin(b.startTime));
      for (let i = 1; i < sorted.length; i++) {
        if (toMin(sorted[i].startTime) < toMin(sorted[i - 1].endTime)) { setMessage("❌ " + day + tr("px.6caf6f5c", ": time ranges overlap")); return; }
      }
    }
    setSaving(true);
    setMessage("");
    try {
      const res = await fetch('/api/doctor/schedule', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ schedules }),
      });
      if (res.ok) {
        setMessage(tr("px.f66d908a", "✅ Schedule saved successfully!"));
        setTimeout(() => setMessage(""), 3000);
        load();
      } else {
        const errorData = await res.json().catch(() => ({}));
        setMessage(`❌ ${errorData.message || (typeof errorData.error === 'string' ? errorData.error : errorData.error?.message) || 'Failed to save schedule.'}`);
      }
    } catch (err) {
      setMessage(tr("px.3a21b2ae", "❌ Network error occurred."));
    } finally {
      setSaving(false);
    }
  };

  const addLeave = async () => {
    if (!leaveForm.startDate || !leaveForm.endDate) {
      setMessage(tr("px.a3ac4691", "Please enter start and end dates"));
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/doctor/leaves', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(leaveForm),
      });
      if (res.ok) {
        setShowLeaveForm(false);
        setLeaveForm({ startDate: "", endDate: "", reason: "" });
        setMessage(tr("px.12f86d6b", "✅ Leave added!"));
        setTimeout(() => setMessage(""), 3000);
        load();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const removeLeave = async (id: string) => {
    if (!confirm(tr("px.95ea895e", "Remove this leave?"))) return;
    await fetch(`/api/doctor/leaves?id=${id}`, { method: "DELETE", credentials: "include" });
    load();
  };

  const schedulesByDay = DAYS.map(d => ({
    ...d,
    slots: schedules.map((s, idx) => ({ ...s, _idx: idx })).filter(s => s.dayOfWeek === d.value)
  }));

  if (loading) return <div className="p-10 text-center text-slate-500">{tr("px.0f1d4dc1", "Loading schedule...")}</div>;

  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto min-h-[80vh] pb-24">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
          <Calendar className="text-blue-600" size={24} />
          {tr("px.30ae7de5", "Schedule & Availability")}
        </h1>
        <p className="text-slate-500 text-sm">{tr("px.d90e37bc", "Manage your weekly schedule and leave days.")}</p>
      </div>

      <div className="flex bg-slate-200 p-1 rounded-xl mb-6 w-full max-w-sm">
        <button
          onClick={() => setTab("schedule")}
          className={`flex-1 py-2.5 text-sm font-semibold rounded-lg transition ${tab === "schedule" ? "bg-white text-blue-600 shadow-sm" : "text-slate-600 hover:text-slate-800"}`}
        >
          {tr("px.20bbb34d", "Weekly Schedule")}
        </button>
        <button
          onClick={() => setTab("leaves")}
          className={`flex-1 py-2.5 text-sm font-semibold rounded-lg transition ${tab === "leaves" ? "bg-white text-blue-600 shadow-sm" : "text-slate-600 hover:text-slate-800"}`}
        >
          {tr("px.b4034bef", "Leave Days")}
        </button>
      </div>

      {message && <div className="mb-4 p-3 rounded-xl bg-blue-50 text-blue-700 text-sm font-medium text-center">{message}</div>}

      {/* SCHEDULE TAB */}
      {tab === "schedule" && (
        <div className="space-y-6">
          {schedulesByDay.map((day) => (
            <div key={day.value} className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="bg-gradient-to-r from-slate-50 to-white px-5 py-4 border-b border-slate-200 flex justify-between items-center">
                <h3 className="font-bold text-slate-800">{day.label}</h3>
                <button onClick={() => addSlot(day.value)} className="flex items-center gap-1 text-xs font-semibold text-blue-600 bg-blue-50 px-3 py-1.5 rounded-lg hover:bg-blue-100 transition">
                  <Plus size={14} />{" "}{tr("px.4fb01f1f", "Add Slot")}
                </button>
              </div>
              
              <div className="p-5 space-y-4">
                {day.slots.length === 0 ? (
                  <p className="text-sm text-slate-400 text-center italic py-2">{tr("px.69fab7bc", "No slots available on this day.")}</p>
                ) : (
                  day.slots.map((slot) => (
                    <div key={slot._idx} className="bg-slate-50/50 border border-slate-200 rounded-2xl p-5 relative shadow-sm hover:shadow-md hover:border-blue-200 transition-all duration-300">
                      <button onClick={() => removeSlot(slot._idx)} className="absolute top-3 right-3 p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition">
                        <Trash2 size={16} />
                      </button>
                      
                      <div className="flex items-center gap-2 mb-4">
                        <Clock size={16} className="text-blue-500" />
                        <span className="text-sm font-bold text-slate-800 tracking-wide">{tr("px.6930391c", "Time Slot")}</span>
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">{tr("px.952f3754", "Start")}</label>
                          <input type="time" value={slot.startTime} onChange={(e) => updateSlot(slot._idx, "startTime", e.target.value)} className="w-full p-3 bg-white border border-slate-300 rounded-xl text-sm font-semibold text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 focus:outline-none transition-all shadow-sm" />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">{tr("px.a2bb9d34", "End")}</label>
                          <input type="time" value={slot.endTime} onChange={(e) => updateSlot(slot._idx, "endTime", e.target.value)} className="w-full p-3 bg-white border border-slate-300 rounded-xl text-sm font-semibold text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 focus:outline-none transition-all shadow-sm" />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">{slot.bookingMode === "SERIAL" ? tr("px.0236fda0", "Minutes per patient") : tr("px.b9d7d9c7", "Duration (min)")}</label>
                          <input type="number" value={slot.slotDuration} onChange={(e) => updateSlot(slot._idx, "slotDuration", Number(e.target.value))} className="w-full p-3 bg-white border border-slate-300 rounded-xl text-sm font-semibold text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 focus:outline-none transition-all shadow-sm" />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">{tr("px.a6d22849", "Max Patients")}</label>
                          <input type="number" value={slot.maxPatients} onChange={(e) => updateSlot(slot._idx, "maxPatients", Number(e.target.value))} className="w-full p-3 bg-white border border-slate-300 rounded-xl text-sm font-semibold text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 focus:outline-none transition-all shadow-sm" />
                        </div>
                        <div className="md:col-span-2">
                          <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">{tr("px.3deb7456", "Type")}</label>
                          <select value={slot.slotType} onChange={(e) => updateSlot(slot._idx, "slotType", e.target.value)} className="w-full p-3 bg-white border border-slate-300 rounded-xl text-sm font-semibold text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 focus:outline-none transition-all shadow-sm">
                            <option value="IN_PERSON">{tr("px.ff27bee3", "In-Person")}</option>
                            <option value="ONLINE">{tr("px.c3e839df", "Online")}</option>
                            <option value="BOTH">{tr("px.1f469838", "Both")}</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">{tr("px.8cb9e7b4", "Fee (৳)")}</label>
                          <input type="number" value={slot.consultationFee || 0} onChange={(e) => updateSlot(slot._idx, "consultationFee", Number(e.target.value))} className="w-full p-3 bg-white border border-slate-300 rounded-xl text-sm font-semibold text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 focus:outline-none transition-all shadow-sm" />
                        </div>
                        <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">{tr("px.f7dc9cd8", "Booking Mode")}</label>
                    <select value={slot.bookingMode || "SLOT"} onChange={(e) => updateSlot(slot._idx, "bookingMode", e.target.value)} className="w-full p-3 bg-white border border-slate-300 rounded-xl text-sm font-semibold text-slate-900 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 focus:outline-none transition-all shadow-sm">
                      <option value="SLOT">{tr("px.6930391c", "Time Slot")}</option>
                      <option value="SERIAL">{tr("px.83f8c31a", "Serial")}</option>
                    </select>
                  </div>
                  {slot.bookingMode === "SERIAL" && slot.slotType !== "IN_PERSON" && (<p className="md:col-span-2 text-xs font-semibold text-amber-600">{tr("px.aa4c235c", "In Serial mode, keep Type as \"In-Person\"; otherwise patients will also see Online (Video) booking.")}</p>)}
                {slot.bookingMode === "SERIAL" && (
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">{tr("px.7ba78d36", "Max Serials")}</label>
                      <input type="number" min={1} value={slot.maxSerials ?? ""} onChange={(e) => updateSlot(slot._idx, "maxSerials", e.target.value === "" ? null : Number(e.target.value))} className="w-full p-3 bg-white border border-slate-300 rounded-xl text-sm font-semibold text-slate-900 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 focus:outline-none transition-all shadow-sm" />
                    </div>
                  )}
                  <div className="md:col-span-2">
                          <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">{tr("px.e6ab5c4f", "Chamber")}</label>
                          <select 
                            value={slot.chamberId || ""} 
                            onChange={(e) => {
                              const selectedId = e.target.value;
                              const selectedChamber = chambers.find(c => c.id === selectedId);
                              setSchedules(schedules.map((s, i) => i === slot._idx ? { 
                                ...s, 
                                chamberId: selectedId, 
                                chamberAddress: selectedChamber ? selectedChamber.name : "" 
                              } : s));
                            }} 
                            className="w-full p-3.5 bg-white border-2 border-slate-200 rounded-xl text-sm font-semibold text-slate-900 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 focus:outline-none transition-all shadow-sm"
                          >
                            <option value="">{tr("px.ade8cdd0", "-- Select Chamber --")}</option>
                            {chambers.map(c => (
                              <option key={c.id} value={c.id}>{c.name} {c.area ? `(${c.area})` : ''}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* LEAVES TAB */}
      {tab === "leaves" && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
          <div className="flex justify-between items-center mb-6">
            <h2 className="font-bold text-slate-800 text-lg">{tr("px.68e5e10d", "Upcoming Leaves")}</h2>
            <button onClick={() => setShowLeaveForm(true)} className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-xl text-sm font-semibold hover:bg-blue-700 transition shadow-sm">
              <Plus size={16} />{" "}{tr("px.dd0807ee", "Add Leave")}
            </button>
          </div>

          {leaves.length === 0 ? (
            <div className="text-center py-12">
              <CalendarX className="mx-auto text-slate-300 mb-3" size={40} />
              <p className="text-slate-500">{tr("px.b8f80814", "No leaves scheduled.")}</p>
            </div>
          ) : (
            <div className="space-y-3">
              {leaves.map((leave: any) => (
                <div key={leave.id} className="flex justify-between items-center bg-slate-50 p-4 rounded-xl border border-slate-100">
                  <div>
                    <p className="font-bold text-slate-800 text-sm">
                      {new Date(leave.startDate).toLocaleDateString()} - {new Date(leave.endDate).toLocaleDateString()}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">{leave.reason || tr("px.533af727", "No reason provided")}</p>
                  </div>
                  <button onClick={() => removeLeave(leave.id)} className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition">
                    <Trash2 size={18} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* STICKY SAVE BUTTON */}
      {tab === "schedule" && (
        <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 p-4 shadow-lg z-40">
          <div className="max-w-5xl mx-auto flex justify-end">
            <button onClick={saveSchedule} disabled={saving} className="flex items-center gap-2 bg-blue-600 text-white px-8 py-3 rounded-xl font-bold hover:bg-blue-700 transition disabled:opacity-50 shadow-md">
              <Save size={18} /> {saving ? tr("px.ae7e8875", "Saving...") : tr("px.e9bbbb24", "Save Schedule")}
            </button>
          </div>
        </div>
      )}

      {/* LEAVE MODAL */}
      {showLeaveForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-xl relative">
            <button onClick={() => setShowLeaveForm(false)} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600">
              <X size={20} />
            </button>
            <h3 className="text-xl font-bold text-slate-800 mb-4">{tr("px.dd0807ee", "Add Leave")}</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">{tr("px.9d7ab1a5", "Start Date")}</label>
                <input type="date" value={leaveForm.startDate} onChange={e => setLeaveForm({...leaveForm, startDate: e.target.value})} className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">{tr("px.84b14781", "End Date")}</label>
                <input type="date" value={leaveForm.endDate} onChange={e => setLeaveForm({...leaveForm, endDate: e.target.value})} className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">{tr("px.dbd7876f", "Reason (Optional)")}</label>
                <input value={leaveForm.reason} onChange={e => setLeaveForm({...leaveForm, reason: e.target.value})} className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none" placeholder={tr("px.d0df50cf", "e.g. Vacation")} />
              </div>
              <button onClick={addLeave} disabled={saving} className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold hover:bg-blue-700 transition disabled:opacity-50">
                {saving ? tr("px.268c06a2", "Adding...") : tr("px.dd0807ee", "Add Leave")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
