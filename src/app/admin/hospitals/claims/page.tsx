'use client';

import { useCallback, useEffect, useState } from 'react';

type Claim = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  designation: string;
  message: string | null;
  proofUrl: string | null;
  status: string;
  reviewNote: string | null;
  createdAt: string;
  hospital: { id: string; name: string; slug: string; isListing: boolean };
  user: { id: string; name: string; email: string; phone: string | null; role: string };
};

const TABS = ['PENDING', 'APPROVED', 'REJECTED'];

export default function AdminClaimsPage() {
  const [tab, setTab] = useState('PENDING');
  const [rows, setRows] = useState<Claim[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setMsg('');
    try {
      const res = await fetch(`/api/admin/hospital-claims?status=${tab}`);
      const json = await res.json();
      if (!res.ok) setMsg(json.error || 'Failed to load');
      else setRows(json.claims || []);
    } catch {
      setMsg('Network error');
    } finally {
      setLoading(false);
    }
  }, [tab]);

  useEffect(() => {
    load();
  }, [load]);

  async function act(id: string, action: 'APPROVE' | 'REJECT') {
    let note = '';
    if (action === 'REJECT') {
      note = window.prompt('Reason for rejecting (required):') || '';
      if (note.trim().length < 3) return;
    } else if (!window.confirm('Approve this claim? The user becomes the hospital owner.')) {
      return;
    }
    setBusy(id);
    setMsg('');
    try {
      const res = await fetch(`/api/admin/hospital-claims/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, note }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) setMsg(json.error?.message || json.error || 'Action failed');
      else await load();
    } catch {
      setMsg('Network error');
    } finally {
      setBusy('');
    }
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-900">Ownership claims</h1>
        <a href="/admin/hospitals" className="text-sm font-medium text-blue-600 underline">
          Back to hospitals
        </a>
      </div>

      <div className="mt-4 flex gap-2 overflow-x-auto">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-medium ${
              tab === t ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {msg && <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{msg}</p>}
      {loading && <p className="mt-6 text-sm text-slate-500">Loading...</p>}
      {!loading && rows.length === 0 && !msg && (
        <p className="mt-6 text-sm text-slate-500">No {tab.toLowerCase()} claims.</p>
      )}

      <div className="mt-4 space-y-3">
        {rows.map((c) => (
          <div
            key={c.id}
            className="rounded-3xl border border-white/70 bg-white/95 p-4 shadow-[0_8px_30px_rgba(30,64,175,0.08)] backdrop-blur-xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-semibold text-slate-900">{c.hospital.name}</h2>
                <a
                  href={`/hospitals/${c.hospital.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-blue-600 underline"
                >
                  View public page
                </a>
              </div>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-600">{c.status}</span>
            </div>

            <dl className="mt-3 grid grid-cols-1 gap-1 text-sm text-slate-700 sm:grid-cols-2">
              <div>Claimant: <b>{c.name}</b> ({c.designation})</div>
              <div>Phone: {c.phone}</div>
              <div>Email: {c.email || c.user.email}</div>
              <div>Account: {c.user.name} · {c.user.role}</div>
              <div>Submitted: {new Date(c.createdAt).toLocaleString()}</div>
              {c.reviewNote && <div className="text-slate-600">Note: {c.reviewNote}</div>}
            </dl>

            {c.message && <p className="mt-2 rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-700">{c.message}</p>}
            {c.proofUrl && (
              <a href={c.proofUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-sm text-blue-600 underline">
                View proof document
              </a>
            )}

            {c.status === 'PENDING' && (
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  disabled={busy === c.id}
                  onClick={() => act(c.id, 'APPROVE')}
                  className="rounded-xl bg-green-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                >
                  Approve
                </button>
                <button
                  disabled={busy === c.id}
                  onClick={() => act(c.id, 'REJECT')}
                  className="rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                >
                  Reject
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </main>
  );
}
