'use client';
import { useCallback, useEffect, useState } from 'react';
import AddDoctorButton from '@/components/admin/AddDoctorButton';
import EditDoctorButton from '@/components/admin/EditDoctorButton';
import OutreachPanel from '@/components/admin/OutreachPanel';
import Link from 'next/link';
import { doctorTitleName, doctorDegreesLine } from '@/lib/doctor-name';

type Doc = {
  id: string; licenseNumber: string; fullName: string | null; degrees: string | null; designation?: string | null;
  specialty: string; district: string | null; claimStatus: string; source: string | null;
  user: { name: string; email: string; phone: string | null } | null;
  claims?: any[];
};

const TABS = ['PENDING', 'UNCLAIMED', 'CLAIMED', 'REJECTED'] as const;
const COLOR: Record<string, string> = {
  PENDING: 'bg-amber-100 text-amber-700', UNCLAIMED: 'bg-slate-100 text-slate-600',
  CLAIMED: 'bg-emerald-100 text-emerald-700', REJECTED: 'bg-red-100 text-red-700',
};

const normName = (v?: string | null) =>
  (v || '').toLowerCase().replace(/\b(dr|prof|md)\b/g, '').replace(/[^a-z\u0980-\u09ff ]/g, ' ').split(/\s+/).filter(Boolean);
function namesMatch(a?: string | null, b?: string | null) {
  const x = normName(a), y = normName(b);
  if (!x.length || !y.length) return false;
  const [s, l] = x.length <= y.length ? [x, y] : [y, x];
  return s.every((t) => l.includes(t));
}
const last10 = (v?: string | null) => (v || '').replace(/\D/g, '').slice(-10);
function phonesMatch(a?: string | null, b?: string | null) {
  const x = last10(a), y = last10(b);
  return x.length >= 10 && x === y;
}

export default function AdminDoctorsPage() {
  const [tab, setTab] = useState<string>('PENDING');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [docs, setDocs] = useState<Doc[]>([]);
  const [pages, setPages] = useState(1);
  const [summary, setSummary] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/doctors?status=${tab}&q=${encodeURIComponent(q)}&page=${page}`);
      const d = await res.json();
      if (d.success) { setDocs(d.doctors); setPages(d.pages || 1); setSummary(d.summary || {}); }
      else setMsg(d.message || 'Failed to load');
    } catch { setMsg('Network error'); }
    setLoading(false);
  }, [tab, q, page]);

  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);

  const act = async (id: string, action: 'APPROVE' | 'REJECT' | 'REOPEN', extra: any = {}) => {
    let reason: string | undefined;
    if (action === 'REJECT') {
      const r = window.prompt('Reason for rejection (shown to the user):');
      if (r === null) return;
      reason = r;
    }
    const res = await fetch(`/api/admin/doctors/${id}/claim`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, reason, ...extra }),
    });
    const d = await res.json();
    setMsg(d.message || (d.success ? 'Done' : 'Failed'));
    load();
  };

  const upload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setMsg('Importing...');
    const fd = new FormData();
    fd.append('file', f);
    const res = await fetch('/api/admin/doctors/import', { method: 'POST', body: fd });
    const d = await res.json();
    setMsg(d.success ? `Imported: ${d.created} new, ${d.updated} updated, ${d.skipped} skipped` : d.message || 'Import failed');
    e.target.value = '';
    load();
  };

  return (
    <div className="max-w-5xl mx-auto p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">Doctor Directory & Claims</h1>
          <Link href="/admin/doctor-directory" className="mt-1 inline-block rounded-full bg-teal-600 px-4 py-1.5 text-sm font-bold text-white">
            Diagnostic New Doctor Verification
          </Link>
        </div>
        <label className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold cursor-pointer">
          Import CSV
          <AddDoctorButton onDone={() => { load(); }} />
        <OutreachPanel />
        <input type="file" accept=".csv,text/csv" className="hidden" onChange={upload} />
        </label>
      </div>

      {msg && <div className="p-3 rounded-lg bg-blue-50 text-blue-700 text-sm">{msg}</div>}

      <div className="flex gap-2 overflow-x-auto">
        {TABS.map((t) => (
          <button key={t} onClick={() => { setTab(t); setPage(1); }}
            className={`px-3 py-1.5 rounded-full text-sm whitespace-nowrap font-medium ${tab === t ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600'}`}>
            {t} ({summary[t] ?? 0})
          </button>
        ))}
      </div>

      <input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }}
        placeholder="Search BMDC no, name, specialty, district..."
        className="w-full border rounded-lg px-3 py-2 text-sm" />

      <div className="space-y-3">
        {loading && <p className="text-sm text-slate-600">Loading...</p>}
        {!loading && docs.length === 0 && <p className="text-sm text-slate-600">No doctors found.</p>}
        {docs.map((d) => (
          <div key={d.id} className="border rounded-xl p-4 bg-white">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-semibold">{doctorTitleName(d)}</p>
                <p className="text-xs text-slate-600 font-mono">{d.licenseNumber}</p>
                <p className="text-sm text-slate-600 mt-1">{[doctorDegreesLine(d), d.specialty, d.district].filter(Boolean).join(' · ')}</p>
              </div>
              <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${COLOR[d.claimStatus]}`}>{d.claimStatus}</span>
            <EditDoctorButton doctorId={d.id} />
            </div>
            {d.claimStatus === 'UNCLAIMED' && d.claims?.some((c: any) => c.status === 'REJECTED') && (
              <div className="mt-3 p-3 rounded-lg bg-red-50 text-sm space-y-2">
                <p className="text-xs font-semibold text-red-700">Previously rejected claims</p>
                {d.claims.filter((c: any) => c.status === 'REJECTED').map((c: any) => (
                  <div key={c.id} className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-slate-700">{c.user?.name} · {c.user?.email}{c.reason ? ` · "${c.reason}"` : ''}</span>
                    <button onClick={() => act(d.id, 'REOPEN', { claimId: c.id })} className="px-3 py-1 bg-slate-800 text-white rounded-lg text-xs font-semibold">Reopen</button>
                  </div>
                ))}
              </div>
            )}
            {d.claimStatus === 'PENDING' && d.user && (
              <div className="mt-3 p-3 rounded-lg bg-amber-50 text-sm">
                <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-slate-600 font-semibold">Directory record</p>
                <p className="font-medium">{doctorTitleName(d)}</p>
                <p className="text-slate-600 text-xs">{[doctorDegreesLine(d), d.specialty].filter(Boolean).join(' · ')}</p>
                <p className="text-slate-600 text-xs">{[(d as any).chamberAddress, d.district].filter(Boolean).join(', ')}</p>
                {(d as any).bookingPhone && <p className="text-slate-600 text-xs">{(d as any).bookingPhone}</p>}
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-slate-600 font-semibold">Claimant</p>
                <p className="font-medium">{d.user.name}</p>
                <p className="text-slate-600 text-xs break-all">{d.user.email}</p>
                {d.user.phone && <p className="text-slate-600 text-xs">{d.user.phone}</p>}
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5 mt-2">
              {d.fullName && (namesMatch(d.fullName, d.user.name)
                ? <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">✓ Name matches</span>
                : <span className="text-[11px] font-semibold text-red-700 bg-red-100 px-2 py-0.5 rounded-full">⚠ Name differs</span>)}
              {(d as any).bookingPhone && d.user.phone && (phonesMatch((d as any).bookingPhone, d.user.phone)
                ? <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">✓ Phone matches</span>
                : <span className="text-[11px] font-semibold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full">Phone differs</span>)}
            </div>
            <p className="text-xs text-amber-700 mt-2">Verify this person against the BMDC register before approving.</p>
            {(() => {
              const pc = d.claims?.find((c: any) => c.status === 'PENDING');
              return pc?.proofPath ? (
                <a href={`/api/admin/doc-file?path=${encodeURIComponent(pc.proofPath)}`} target="_blank" rel="noopener noreferrer" className="inline-block mt-2 px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold">View proof document</a>
              ) : (
                <p className="text-xs text-red-700 mt-2 font-semibold">No proof document uploaded</p>
              );
            })()}
                <div className="flex gap-2 mt-3">
                  <button onClick={() => act(d.id, 'APPROVE')} className="px-4 py-1.5 bg-emerald-600 text-white rounded-lg text-sm font-semibold">Approve</button>
                  <button onClick={() => act(d.id, 'REJECT')} className="px-4 py-1.5 bg-red-600 text-white rounded-lg text-sm font-semibold">Reject</button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {pages > 1 && (
        <div className="flex items-center justify-center gap-3 text-sm">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="px-3 py-1 border rounded disabled:opacity-40">Prev</button>
          <span>{page} / {pages}</span>
          <button disabled={page >= pages} onClick={() => setPage(page + 1)} className="px-3 py-1 border rounded disabled:opacity-40">Next</button>
        </div>
      )}
    </div>
  );
}
