"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useLanguage } from "@/i18n/LanguageProvider";
import Link from "next/link";
import { Video, Phone, MessageSquare, Calendar } from "lucide-react";

export default function PatientTelemedicinePage() {
  const { user } = useAuth();
  const { t: tr } = useLanguage();
  const [sessions, setSessions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    fetch("/api/telemedicine", { credentials: "include" })
      .then(r => r.json())
      .then(d => setSessions(d.sessions || []))
      .finally(() => setLoading(false));
  }, [user]);

  const statusColor = (s: string) => {
    switch (s) {
      case "ACTIVE": return "bg-red-50 text-red-700 border-red-200";
      case "WAITING": return "bg-amber-50 text-amber-700 border-amber-200";
      case "SCHEDULED": return "bg-blue-50 text-blue-700 border-blue-200";
      case "COMPLETED": return "bg-emerald-50 text-emerald-700 border-emerald-200";
      default: return "bg-slate-50 text-slate-700 border-slate-200";
    }
  };

  const typeIcon = (t: string) => {
    if (t === "VIDEO") return Video;
    if (t === "AUDIO") return Phone;
    return MessageSquare;
  };

  return (
    <div className="min-h-screen text-slate-900" style={{ background: "linear-gradient(180deg,#eaf3ff 0%,#f6f9ff 60%,#ffffff 100%)" }}>
      <div className="p-4 max-w-3xl mx-auto pb-28">
        <div className="flex items-center gap-2 mb-5">
          <Video className="text-blue-600" size={22} />
          <h1 className="text-xl font-black text-slate-800">{tr("tm.title", "My Consultations")}</h1>
        </div>

        {loading ? (
          <div className="text-center text-slate-500 p-8">{tr("tm.loading", "Loading...")}</div>
        ) : sessions.length === 0 ? (
          <div className="bg-white/90 backdrop-blur p-8 text-center rounded-3xl border border-white shadow-[0_8px_30px_-10px_rgba(30,64,175,0.15)]">
            <Video className="mx-auto text-slate-300 mb-2" size={40} />
            <p className="text-slate-500 text-sm mb-3">{tr("tm.empty", "No consultations yet.")}</p>
            <Link href="/doctors" className="text-blue-600 text-sm font-bold">{tr("tm.book", "Book a doctor")}</Link>
          </div>
        ) : (
          <div className="space-y-3">
            {sessions.map((s) => {
              const Icon = typeIcon(s.type);
              return (
                <Link key={s.id} href={`/telemedicine/${s.id}`}
                  className="block bg-white/90 backdrop-blur p-4 rounded-3xl border border-white shadow-[0_8px_30px_-10px_rgba(30,64,175,0.15)] hover:border-blue-200 transition">
                  <div className="flex justify-between items-start gap-3 mb-2">
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      <div className="w-11 h-11 bg-gradient-to-br from-blue-50 to-sky-100 rounded-2xl flex items-center justify-center shrink-0">
                        <Icon className="text-blue-600" size={20} />
                      </div>
                      <div className="min-w-0">
                        <div className="font-extrabold text-slate-800 truncate">
                          {tr("ap.dr", "Dr.")} {s.doctor?.user?.name}
                        </div>
                        <div className="text-xs text-slate-500">
                          {s.doctor?.specialty} • {tr("tm.type." + s.type, s.type)}
                        </div>
                      </div>
                    </div>
                    <span className={`shrink-0 px-2.5 py-1 rounded-full text-[10px] font-black border ${statusColor(s.status)}`}>
                      {tr("tm.st." + s.status, s.status)}
                    </span>
                  </div>

                  <div className="text-xs text-slate-500 flex items-center gap-1">
                    <Calendar size={12} />
                    {s.scheduledAt
                      ? new Date(s.scheduledAt).toLocaleString([], { dateStyle: "short", timeStyle: "short" })
                      : new Date(s.createdAt).toLocaleDateString()}
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
