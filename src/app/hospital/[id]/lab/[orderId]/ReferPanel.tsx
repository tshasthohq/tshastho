'use client';

import { useCallback, useEffect, useState } from 'react';

type Center = { id: string; centerName: string; city: string; area: string | null; phone: string | null; isOpen: boolean };
type Ref = {
  id: string;
  centerName: string;
  bookingNo: string | null;
  status: 'SENT' | 'REPORT_RECEIVED' | 'CANCELLED';
  testNames: string[];
  reportUrl: string | null;
  resultNote: string | null;
  bookingStatus: string | null;
  centerOrdered: boolean;
};

function errText(j: any): string {
  if (!j) return 'Failed';
  if (typeof j.error === 'string') return j.error;
  return j.error?.message || j.message || 'Failed';
}

const box = 'rounded-3xl border border-white/70 bg-white/95 backdrop-blur-xl shadow-[0_8px_30px_rgba(30,64,175,0.08)]';
const field = 'w-full rounded-2xl border border-blue-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500';
const btn = 'rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50';
const btn2 = 'rounded-2xl border border-blue-200 bg-white px-3 py-1.5 text-xs font-semibold text-blue-700 disabled:opacity-50';

export default function ReferPanel({
  hospitalId,
  orderId,
  canRefer,
  canReceive,
}: {
  hospitalId: string;
  orderId: string;
  canRefer: boolean;
  canReceive: boolean;
}) {
  const base = '/api/hospitals/' + hospitalId;
  const [refs, setRefs] = useState<Ref[]>([]);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [centers, setCenters] = useState<Center[]>([]);
  const [pick, setPick] = useState<Center | null>(null);
  const [date, setDate] = useState('');
  const [note, setNote] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [rcv, setRcv] = useState<string | null>(null);
  const [url, setUrl] = useState('');
  const [rnote, setRnote] = useState('');

  const load = useCallback(async () => {
    try {
      const r = await fetch(base + '/lab-orders/' + orderId + '/referrals');
      const j = await r.json();
      if (r.ok) setRefs(j.referrals || []);
    } catch {}
  }, [base, orderId]);

  useEffect(() => {
    load();
    setDate(new Date(Date.now() + 6 * 3600 * 1000).toISOString().slice(0, 10));
  }, [load]);

  async function search() {
    setMsg('');
    try {
      const r = await fetch(base + '/diagnostic-centers?q=' + encodeURIComponent(q));
      const j = await r.json();
      if (!r.ok) {
        setMsg(errText(j));
        return;
      }
      setCenters(j.centers || []);
      if (!(j.centers || []).length) setMsg('No center found');
    } catch {
      setMsg('Network error');
    }
  }

  async function call(url2: string, method: string, body: unknown): Promise<boolean> {
    setBusy(true);
    setMsg('');
    try {
      const r = await fetch(url2, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const j = await r.json().catch(() => null);
      if (!r.ok) {
        setMsg(errText(j));
        return false;
      }
      return true;
    } catch {
      setMsg('Network error');
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function send() {
    if (!pick) {
      setMsg('Choose a center');
      return;
    }
    const ok = await call(base + '/lab-orders/' + orderId + '/referrals', 'POST', {
      diagnosticId: pick.id,
      preferredDate: date,
      note: note || undefined,
    });
    if (ok) {
      setOpen(false);
      setPick(null);
      setNote('');
      setCenters([]);
      setQ('');
      await load();
    }
  }

  async function act(refId: string, body: Record<string, unknown>) {
    const ok = await call(base + '/lab-referrals/' + refId, 'PATCH', body);
    if (ok) {
      setRcv(null);
      setUrl('');
      setRnote('');
      await load();
    }
  }

  const badge = (s: Ref['status']) =>
    s === 'REPORT_RECEIVED' ? 'bg-emerald-100 text-emerald-700' : s === 'CANCELLED' ? 'bg-slate-100 text-slate-500' : 'bg-amber-100 text-amber-700';
  const label = (s: Ref['status']) => (s === 'REPORT_RECEIVED' ? 'Report received' : s === 'CANCELLED' ? 'Cancelled' : 'Sent');

  if (!canRefer && refs.length === 0) return null;

  return (
    <div className={box + ' mt-4 p-4'}>
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-slate-900">Diagnostic center referral</h2>
        {canRefer && (
          <button type="button" onClick={() => setOpen(!open)} className={btn2}>
            {open ? 'Close' : '+ Refer'}
          </button>
        )}
      </div>
      {msg && <p className="mt-2 text-xs text-red-600">{msg}</p>}

      {open && (
        <div className="mt-3 space-y-2">
          <div className="flex gap-2">
            <input className={field} placeholder="Center name or city" value={q} onChange={(e) => setQ(e.target.value)} />
            <button type="button" onClick={search} className={btn2}>Search</button>
          </div>
          {centers.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setPick(c)}
              className={'w-full rounded-2xl border px-3 py-2 text-left text-sm ' + (pick?.id === c.id ? 'border-blue-500 bg-blue-50' : 'border-blue-100 bg-white')}
            >
              <span className="font-semibold text-slate-900">{c.centerName}</span>
              <span className="block text-xs text-slate-500">{[c.area, c.city].filter(Boolean).join(', ')}{c.phone ? ' · ' + c.phone : ''}</span>
            </button>
          ))}
          <input type="date" className={field} value={date} onChange={(e) => setDate(e.target.value)} />
          <input className={field} placeholder="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} />
          <button type="button" disabled={busy || !pick || !date} onClick={send} className={btn}>Send referral</button>
        </div>
      )}

      <div className="mt-3 space-y-2">
        {refs.length === 0 && <p className="text-xs text-slate-500">No referrals yet.</p>}
        {refs.map((r) => (
          <div key={r.id} className="rounded-2xl border border-blue-100 bg-white p-3 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-slate-900">{r.centerName}</span>
              <span className={'rounded-full px-2 py-0.5 text-[11px] font-semibold ' + badge(r.status)}>{label(r.status)}</span>
            </div>
            <p className="mt-1 text-xs text-slate-600">Booking {r.bookingNo || '-'} · {r.testNames.join(', ')}</p>
            {r.status === 'SENT' && (
              <p className="text-xs text-slate-500">Center: {r.centerOrdered ? 'Order created' : r.bookingStatus || 'Pending'}</p>
            )}
            {r.reportUrl && /^https?:\/\//i.test(r.reportUrl) && (
              <a href={r.reportUrl} target="_blank" rel="noopener noreferrer" className="mt-1 block text-xs font-semibold text-blue-700 underline">Open report</a>
            )}
            {r.resultNote && <p className="mt-1 text-xs text-slate-700">{r.resultNote}</p>}
            {r.status === 'SENT' && (
              <div className="mt-2 flex gap-2">
                {canReceive && (
                  <button type="button" className={btn2} onClick={() => setRcv(rcv === r.id ? null : r.id)}>Add report</button>
                )}
                {canRefer && (
                  <button type="button" disabled={busy} className={btn2} onClick={() => act(r.id, { action: 'CANCEL' })}>Cancel</button>
                )}
              </div>
            )}
            {rcv === r.id && (
              <div className="mt-2 space-y-2">
                <input className={field} placeholder="Report link (https://...)" value={url} onChange={(e) => setUrl(e.target.value)} />
                <input className={field} placeholder="Result note (optional)" value={rnote} onChange={(e) => setRnote(e.target.value)} maxLength={1000} />
                <button
                  type="button"
                  disabled={busy || (!url && !rnote)}
                  className={btn}
                  onClick={() => act(r.id, { action: 'RECEIVE', reportUrl: url || undefined, resultNote: rnote || undefined })}
                >
                  Save report
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
