'use client';

import { useEffect, useRef, useState } from 'react';
import { card, errMsg, field } from './TeamShared';

export type PendingOtp = {
  url: string;
  method: 'POST' | 'PATCH' | 'DELETE';
  body: unknown;
  done: string;
  action: string;
  targetId: string;
};

const WHAT: Record<string, string> = {
  MEMBER_CHANGE: 'Owner এর access বদলাতে',
  MEMBER_REMOVE: 'Owner কে সরাতে',
  OWNER_INVITE: 'নতুন Owner invite করতে',
};

export function OtpDialog({
  hospitalId,
  pending,
  error,
  busy,
  onSubmit,
  onCancel,
}: {
  hospitalId: string;
  pending: PendingOtp;
  error: string;
  busy: boolean;
  onSubmit: (code: string) => void;
  onCancel: () => void;
}) {
  const [code, setCode] = useState('');
  const [info, setInfo] = useState('');
  const [reqError, setReqError] = useState('');
  const [sending, setSending] = useState(false);
  const started = useRef(false);

  async function send() {
    setReqError('');
    setInfo('');
    setSending(true);
    try {
      const res = await fetch(`/api/hospitals/${hospitalId}/action-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: pending.action, targetId: pending.targetId }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) setReqError(errMsg(json, 'Could not send the code'));
      else setInfo(`Code পাঠানো হয়েছে: ${json.sentTo} (${json.minutes} মিনিট valid)`);
    } catch {
      setReqError('Network error');
    } finally {
      setSending(false);
    }
  }

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    send();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <div className={`${card} w-full max-w-sm p-5`}>
        <h2 className="text-lg font-bold text-slate-900">Confirm with a code</h2>
        <p className="mt-1 text-sm text-slate-600">
          {WHAT[pending.action] ?? 'এই কাজ করতে'} আপনার email এ পাঠানো ৬ সংখ্যার code দিন।
        </p>

        {sending && <p className="mt-3 text-sm text-slate-500">Code পাঠানো হচ্ছে...</p>}
        {info && <p className="mt-3 rounded-2xl bg-green-50 px-3 py-2 text-sm text-green-800">{info}</p>}
        {reqError && <p className="mt-3 rounded-2xl bg-red-50 px-3 py-2 text-sm text-red-700">{reqError}</p>}
        {error && <p className="mt-3 rounded-2xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit(code);
          }}
          className="mt-4 space-y-3"
        >
          <input
            autoFocus
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            className={`${field} text-center text-lg tracking-widest`}
            placeholder="------"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
          />
          <button
            type="submit"
            disabled={busy || code.length !== 6}
            className="w-full rounded-2xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white disabled:opacity-60"
          >
            {busy ? 'Confirming...' : 'Confirm'}
          </button>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={send}
              disabled={sending}
              className="flex-1 rounded-2xl border border-blue-200 px-4 py-2.5 text-sm font-semibold text-blue-700 disabled:opacity-60"
            >
              Resend code
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 rounded-2xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
