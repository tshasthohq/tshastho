"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Search, MessageSquare } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";

export default function PatientChatListPage() {
  const { t: tr } = useLanguage();
  const [threads, setThreads] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetch('/api/chat/threads')
      .then(res => res.json())
      .then(data => {
        if (data.success) setThreads(data.threads || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const filteredThreads = threads.filter(t =>
    t.doctor?.user?.name?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen text-slate-900" style={{ background: "linear-gradient(180deg,#eaf3ff 0%,#f6f9ff 60%,#ffffff 100%)" }}>
      <div className="p-4 md:p-6 max-w-4xl mx-auto pb-28">
        <div className="mb-5">
          <h1 className="text-xl font-black text-slate-800">{tr("ch.title", "My Messages")}</h1>
          <p className="text-slate-500 text-[13px]">{tr("ch.sub", "Chat with your doctors.")}</p>
        </div>

        <div className="relative mb-5">
          <Search className="absolute start-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input
            type="text"
            placeholder={tr("ch.search", "Search doctors...")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full ps-10 pe-4 py-3 bg-white text-slate-900 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:outline-none text-sm shadow-sm"
          />
        </div>

        {loading ? (
          <div className="text-center text-slate-500 mt-10">{tr("ch.loading", "Loading conversations...")}</div>
        ) : filteredThreads.length === 0 ? (
          <div className="bg-white/90 backdrop-blur rounded-3xl border-2 border-dashed border-slate-200 flex flex-col items-center justify-center text-center p-8 min-h-[50vh]">
            <div className="w-24 h-24 bg-blue-50 text-blue-500 rounded-full flex items-center justify-center mb-6">
              <MessageSquare size={40} />
            </div>
            <h3 className="text-slate-800 font-black text-xl mb-2">{tr("ch.emptyTitle", "No conversations yet")}</h3>
            <p className="text-slate-500 text-sm mb-6 max-w-md">
              {tr("ch.emptySub", "Your inbox is empty. Find a doctor and start a consultation.")}
            </p>
            <Link href="/doctors" className="px-6 py-3 bg-gradient-to-r from-blue-600 to-sky-500 text-white font-bold rounded-2xl shadow-md shadow-blue-500/25 transition">
              {tr("ap.find", "Find a Doctor")}
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredThreads.map((thread) => {
              const hasUnread = thread.patientUnread > 0;
              return (
                <Link href={`/chat/${thread.id}`} key={thread.id} className="block">
                  <div className="bg-white/90 backdrop-blur p-4 rounded-3xl border border-white shadow-[0_8px_30px_-10px_rgba(30,64,175,0.15)] hover:border-blue-200 transition flex items-center gap-4">
                    <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-full flex items-center justify-center text-white text-lg font-bold shrink-0">
                      {thread.doctor?.user?.name?.charAt(0).toUpperCase() || 'D'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-center mb-1 gap-2">
                        <h3 className="font-extrabold text-slate-800 truncate">{tr("ap.dr", "Dr.")} {thread.doctor?.user?.name}</h3>
                        <span className="text-[10px] text-slate-400 font-medium shrink-0">
                          {thread.lastMessageAt ? new Date(thread.lastMessageAt).toLocaleDateString([], { month: 'short', day: 'numeric' }) : ''}
                        </span>
                      </div>
                      <div className="flex justify-between items-center gap-2">
                        <p className={`text-sm truncate ${hasUnread ? 'text-slate-800 font-semibold' : 'text-slate-500'}`}>
                          {thread.lastMessage || tr("ch.started", "Started a conversation")}
                        </p>
                        {hasUnread && (
                          <span className="w-5 h-5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center shrink-0">
                            {thread.patientUnread}
                          </span>
                        )}
                      </div>
                    </div>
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
