"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Mail, Phone, MapPin, Droplet, LogOut,
  Edit3, Camera, Save, X, Shield, User as UserIcon, Gift, Copy,
  CheckCircle
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useLanguage } from "@/i18n/LanguageProvider";
import LanguageSwitcher from "@/components/LanguageSwitcher";

export default function ProfilePage() {
  const router = useRouter();
  const { user, loading: authLoading, logout } = useAuth();
  const { t: tr } = useLanguage();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Edit Mode States
  const [isEditing, setIsEditing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form State
  const [form, setForm] = useState({
    name: "",
    phone: "",
    bloodGroup: "",
    address: "",
    avatarUrl: ""
  });

  const fetchProfile = async () => {
    try {
      const res = await fetch("/api/user/profile", { credentials: "include" });
      const data = await res.json();
      if (data.user) {
        setProfile(data.user);
        setForm({
          name: data.user.name || "",
          phone: data.user.phone || "",
          bloodGroup: data.user.patientProfile?.bloodGroup || "",
          address: data.user.patientProfile?.address || data.user.address || "",
          avatarUrl: data.user.avatarUrl || ""
        });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authLoading) return;
    if (!user) { router.push("/login"); return; }
    fetchProfile();
  }, [user, authLoading, router]);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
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
        setForm(prev => ({ ...prev, avatarUrl: data.url }));
      } else {
        setMessage(tr("pf.upFail", "Image upload failed"));
      }
    } catch {
      setMessage(tr("pf.upErr", "Error uploading image"));
    }
    setUploading(false);
  };

  const handleCopyCode = () => {
    if (profile?.myReferralCode) {
      navigator.clipboard.writeText(profile.myReferralCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage("");
    try {
      const res = await fetch("/api/user/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(form)
      });

      if (res.ok) {
        await fetchProfile(); // Refresh data
        setIsEditing(false);
        setMessage("✅ " + tr("pf.okMsg", "Profile updated successfully!"));
        setTimeout(() => setMessage(""), 3000);
      } else {
        const data = await res.json();
        setMessage(data.message || tr("pf.failMsg", "Failed to update profile"));
      }
    } catch {
      setMessage(tr("pf.netErr", "Network error. Please try again."));
    }
    setSaving(false);
  };

  const bg = { background: "linear-gradient(180deg,#eaf3ff 0%,#f6f9ff 60%,#ffffff 100%)" };
  const fieldCls = "w-full px-4 py-2.5 bg-white border border-slate-300 rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none text-sm font-bold text-slate-900 placeholder:text-slate-400";
  const labelCls = "block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5";

  if (loading || authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={bg}>
        <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!profile) return (
    <div className="min-h-screen flex items-center justify-center p-4" style={bg}>
      <div className="bg-white p-8 rounded-3xl shadow-sm border border-red-100 text-center max-w-sm">
        <h2 className="text-lg font-black text-red-600 mb-2">{tr("pf.failTitle", "Failed to load profile")}</h2>
        <p className="text-sm text-slate-500 mb-4">{tr("pf.failSub", "Your session may have expired. Please log out and log in again.")}</p>
        <button onClick={() => { logout(); }} className="bg-gradient-to-r from-blue-600 to-sky-500 text-white w-full py-3 rounded-2xl font-bold">{tr("pf.logout", "Log Out")}</button>
      </div>
    </div>
  );

  const infoRow = (icon: React.ReactNode, tone: string, label: string, value: string, last = false) => (
    <div className={`flex items-center gap-4 ${last ? "" : "pb-4 border-b border-slate-100"}`}>
      <div className={`w-10 h-10 ${tone} rounded-full flex items-center justify-center shrink-0`}>{icon}</div>
      <div className="min-w-0">
        <p className="text-xs text-slate-400 font-medium">{label}</p>
        <p className="text-sm font-bold text-slate-800 break-words">{value}</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen text-slate-900 pb-28" style={bg}>
      {/* Header & Avatar */}
      <div className="relative">
        <div className="h-40 bg-gradient-to-r from-blue-600 to-cyan-500 rounded-b-3xl shadow-lg"></div>

        <div className="absolute top-4 start-4 z-10"><LanguageSwitcher /></div>
        <div className="absolute top-4 end-4 flex gap-2">
          {!isEditing ? (
            <button onClick={() => setIsEditing(true)} className="bg-white/20 backdrop-blur-md text-white px-4 py-2 rounded-2xl text-sm font-bold flex items-center gap-1.5 border border-white/30 hover:bg-white/30 transition">
              <Edit3 size={16} /> {tr("pf.edit", "Edit")}
            </button>
          ) : (
            <button onClick={() => setIsEditing(false)} className="bg-white/20 backdrop-blur-md text-white px-4 py-2 rounded-2xl text-sm font-bold flex items-center gap-1.5 border border-white/30 hover:bg-white/30 transition">
              <X size={16} /> {tr("ap.cancel", "Cancel")}
            </button>
          )}
        </div>

        <div className="absolute -bottom-12 left-1/2 -translate-x-1/2">
          <div className="relative w-28 h-28">
            <div className="w-full h-full rounded-full border-4 border-white bg-white shadow-xl overflow-hidden flex items-center justify-center text-blue-600 text-4xl font-bold">
              {form.avatarUrl ? (
                <img src={form.avatarUrl} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                profile.name?.charAt(0).toUpperCase() || <UserIcon size={40} />
              )}
            </div>
            {isEditing && (
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="absolute bottom-0 end-0 bg-blue-600 text-white p-2.5 rounded-full shadow-lg hover:bg-blue-700 transition disabled:opacity-50"
              >
                {uploading ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : <Camera size={16} />}
              </button>
            )}
            <input type="file" accept="image/*" ref={fileInputRef} onChange={handleAvatarUpload} className="hidden" />
          </div>
        </div>
      </div>

      {/* Profile Info Container */}
      <div className="mt-16 px-4 max-w-lg mx-auto">
        <div className="text-center mb-6">
          <h1 className="text-2xl font-black text-slate-800">{profile.name || tr("pf.patient", "Patient")}</h1>
          <p className="text-sm text-slate-500 font-medium flex items-center justify-center gap-1 mt-1">
            <Shield size={14} className="text-emerald-500" />
            {tr("pf.pid", "Patient ID: {id}").replace("{id}", "TSH-" + (profile.id?.slice(0, 6).toUpperCase() || ""))}
          </p>
        </div>

        {message && (
          <div className={`text-sm text-center p-3 rounded-2xl mb-4 font-semibold ${message.includes("✅") ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-600"}`}>
            {message}
          </div>
        )}

        <div className="bg-white/90 backdrop-blur rounded-3xl p-6 shadow-[0_8px_30px_-10px_rgba(30,64,175,0.15)] border border-white space-y-5">
          {!isEditing ? (
            <>
              {infoRow(<Mail size={18} />, "bg-blue-50 text-blue-600", tr("pf.email", "Email Address"), profile.email)}
              {infoRow(<Phone size={18} />, "bg-blue-50 text-blue-600", tr("pf.phone", "Phone Number"), profile.phone || tr("pf.notSet", "Not set"))}
              {infoRow(<Droplet size={18} />, "bg-red-50 text-red-500", tr("pf.blood", "Blood Group"), profile.patientProfile?.bloodGroup || tr("pf.notSet", "Not set"))}
              {infoRow(<MapPin size={18} />, "bg-blue-50 text-blue-600", tr("pf.address", "Address"), profile.patientProfile?.address || profile.address || tr("pf.notSet", "Not set"), true)}
            </>
          ) : (
            <div className="space-y-4">
              <div>
                <label className={labelCls}>{tr("pf.fullName", "Full Name")}</label>
                <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={fieldCls} />
              </div>
              <div>
                <label className={labelCls}>{tr("pf.phone", "Phone Number")}</label>
                <input type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={fieldCls} />
              </div>
              <div>
                <label className={labelCls}>{tr("pf.blood", "Blood Group")}</label>
                <input type="text" value={form.bloodGroup} onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })} placeholder={tr("pf.bloodPh", "e.g. O+, A-")} className={fieldCls} />
              </div>
              <div>
                <label className={labelCls}>{tr("pf.fullAddress", "Full Address")}</label>
                <textarea value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} rows={2} className={fieldCls + " font-medium resize-none"} />
              </div>
              <button onClick={handleSave} disabled={saving} className="w-full mt-2 bg-gradient-to-r from-blue-600 to-sky-500 text-white py-3.5 rounded-2xl font-black transition-all flex items-center justify-center gap-2 shadow-lg shadow-blue-500/20 disabled:opacity-50">
                {saving ? tr("pf.saving", "Saving...") : <><Save size={18} /> {tr("pf.save", "Save Changes")}</>}
              </button>
            </div>
          )}
        </div>

        {/* Referral / Invite & Earn Section */}
        {!isEditing && profile?.myReferralCode && (
          <div className="mt-6 bg-gradient-to-r from-blue-600 to-emerald-500 rounded-3xl p-6 shadow-lg text-white relative overflow-hidden">
            <div className="absolute top-0 end-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -me-10 -mt-10"></div>
            <div className="relative z-10">
              <h3 className="font-black text-lg mb-1 flex items-center gap-2"><Gift size={20} /> {tr("pf.invite", "Invite & Earn")}</h3>
              <p className="text-white/80 text-sm mb-4">{tr("pf.inviteSub", "Share your code. Get ৳50 when they join!")}</p>

              <div className="flex items-center gap-2 bg-white/20 p-2 rounded-2xl border border-white/30 backdrop-blur-sm">
                <span className="font-mono text-xl font-bold tracking-widest ps-2 flex-1" dir="ltr">{profile.myReferralCode}</span>
                <button
                  onClick={handleCopyCode}
                  className="bg-white text-blue-600 px-4 py-2 rounded-xl text-sm font-bold shadow-sm hover:bg-slate-50 transition-colors flex items-center gap-1.5"
                >
                  {copied ? <CheckCircle size={16} /> : <Copy size={16} />}
                  {copied ? tr("pf.copied", "Copied") : tr("pf.copy", "Copy")}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Logout */}
        {!isEditing && (
          <div className="mt-6">
            <button onClick={logout} className="w-full flex items-center justify-center gap-2 px-4 py-3.5 bg-red-50 text-red-600 rounded-2xl font-bold hover:bg-red-100 transition">
              <LogOut size={20} /> {tr("pf.logout", "Log Out")}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
