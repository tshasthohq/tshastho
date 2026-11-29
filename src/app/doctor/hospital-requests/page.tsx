'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useLanguage } from "@/i18n/LanguageProvider";

type Item = {
  id: string;
  department: string | null;
  designation: string | null;
  hospital: { name: string; nameBn: string | null };
  branch: { name: string; city: string | null; address: string };
};

const card = 'rounded-2xl border border-slate-200 bg-white p-4 shadow-sm';

function errMsg(j: unknown, fallback: string): string {
  const e = (j as { error?: unknown } | null)?.error;
  if (typeof e === 'string') return e;
  const m = (e as { message?: unknown } | null)?.message;
  return typeof m === 'string' ? m : fallback;
}

function HospitalCard({ it, children }: { it: Item; children: React.ReactNode }) {
  return (
    <div className={card}>
      <h3 className="font-semibold text-slate-900">{it.hospital.name}</h3>
      {it.hospital.nameBn && <p className="text-sm text-slate-500">{it.hospital.nameBn}</p>}
      <p className="mt-1 text-sm text-slate-600">
        {it.branch.name}
        {it.branch.city ? `, ${it.branch.city}` : ''}
      </p>
      {(it.designation || it.department) && (
        <p className="text-sm text-slate-600">
          {[it.designation, it.department].filter(Boolean).join(' · ')}
        </p>
      )}
      <div className="mt-3 flex gap-2">{children}</div>
    </div>
  );
}

export default function DoctorHospitalRequestsPage() {
  const { t: tr } = useLanguage();
  const [requests, setRequests] = useState<Item[]>([]);
  const [active, setActive] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/doctor/hospital-requests');
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(errMsg(json, 'Failed to load'));
      } else {
        setRequests(json.requests ?? []);
        setActive(json.active ?? []);
      }
    } catch {
      setError(tr("px.6cc153f0", "Network error"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function act(id: string, action: 'ACCEPT' | 'DECLINE' | 'LEAVE') {
    if (action === 'LEAVE' && !window.confirm(tr("px.3e152a65", "Leave this hospital?"))) return;
    const res = await fetch(`/api/doctor/hospital-requests/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(errMsg(json, 'Action failed'));
    } else {
      setError('');
      load();
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-6">
      <Link href="/doctor" className="text-sm text-blue-600">{tr("px.79e4071a", "← Dashboard")}</Link>
      <h1 className="mt-2 text-2xl font-bold text-slate-900">{tr("px.6a976ffb", "Hospital requests")}</h1>
      <p className="mt-1 text-sm text-slate-600">
        {tr("px.9f562bc5", "Hospital will show here when it wants to add you to their team. Your name won't appear on the hospital page until you accept.")}
      </p>

      {error && <p className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {loading && <p className="mt-6 text-sm text-slate-500">{tr("px.b04ba49f", "Loading...")}</p>}

      <h2 className="mt-6 text-sm font-semibold text-slate-700">{tr("px.972fcc6d", "Pending (")}{requests.length})</h2>
      <div className="mt-2 space-y-3">
        {!loading && requests.length === 0 && (
          <p className="text-sm text-slate-500">{tr("px.2c3dfe08", "No pending requests.")}</p>
        )}
        {requests.map((it) => (
          <HospitalCard key={it.id} it={it}>
            <button onClick={() => act(it.id, 'ACCEPT')} className="rounded-xl bg-green-600 px-4 py-2 text-sm font-semibold text-white">
              {tr("px.bb54db51", "Accept")}
            </button>
            <button onClick={() => act(it.id, 'DECLINE')} className="rounded-xl border border-red-200 px-4 py-2 text-sm font-semibold text-red-600">
              {tr("px.b59cf9ed", "Decline")}
            </button>
          </HospitalCard>
        ))}
      </div>

      <h2 className="mt-6 text-sm font-semibold text-slate-700">{tr("px.a31c54d6", "My hospitals (")}{active.length})</h2>
      <div className="mt-2 space-y-3">
        {!loading && active.length === 0 && (
          <p className="text-sm text-slate-500">{tr("px.f0f106dc", "You aren't added to any hospital yet.")}</p>
        )}
        {active.map((it) => (
          <HospitalCard key={it.id} it={it}>
            <button onClick={() => act(it.id, 'LEAVE')} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700">
              {tr("px.7e3520a9", "Leave")}
            </button>
          </HospitalCard>
        ))}
      </div>
    </div>
  );
}
