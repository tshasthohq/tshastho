'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { HOSPITAL_TYPES, HOSPITAL_TYPE_LABELS } from '@/lib/hospital-constants';

const card =
  'rounded-3xl border border-white/70 bg-white/95 backdrop-blur-xl shadow-[0_8px_30px_rgba(30,64,175,0.08)]';
const field =
  'w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100';

type Form = {
  nameBn: string;
  type: string;
  about: string;
  logo: string;
  website: string;
  phone: string;
};

function errMsg(j: unknown, fallback: string): string {
  const e = (j as { error?: unknown } | null)?.error;
  if (typeof e === 'string') return e;
  const m = (e as { message?: unknown } | null)?.message;
  return typeof m === 'string' ? m : fallback;
}

function Label({ text, children }: { text: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-slate-600">{text}</span>
      {children}
    </label>
  );
}

export default function HospitalProfilePage() {
  const { id } = useParams<{ id: string }>();
  const [form, setForm] = useState<Form | null>(null);
  const [name, setName] = useState('');
  const [licenseNo, setLicenseNo] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [uploading, setUploading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/hospitals/${id}`);
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(errMsg(json, 'Failed to load'));
      } else {
        const h = json.hospital;
        setName(h.name);
        setLicenseNo(h.licenseNo ?? '');
        setStatus(h.status);
        setForm({
          nameBn: h.nameBn ?? '',
          type: h.type ?? 'GENERAL',
          about: h.about ?? '',
          logo: h.logo ?? '',
          website: h.website ?? '',
          phone: h.phone ?? '',
        });
      }
    } catch {
      setError('Network error');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => (f ? { ...f, [k]: e.target.value } : f));

  async function uploadLogo(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError('');
    setOk('');
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('শুধু JPG, PNG বা WebP ছবি দিন।');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('ছবি 2MB এর কম হতে হবে।');
      return;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.url) {
        setError(errMsg(json, 'Upload failed'));
      } else {
        setForm((f) => (f ? { ...f, logo: json.url } : f));
        setOk('Logo upload হয়েছে। এখন "Save profile" চাপুন।');
      }
    } catch {
      setError('Network error');
    } finally {
      setUploading(false);
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    setError('');
    setOk('');
    setSaving(true);
    try {
      const res = await fetch(`/api/hospitals/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) setError(errMsg(json, 'Save failed'));
      else setOk('Profile save হয়েছে।');
    } catch {
      setError('Network error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-6">
      <Link href="/hospital" className="text-sm text-blue-600">← Dashboard</Link>
      <h1 className="mt-2 text-2xl font-bold text-slate-900">Hospital profile</h1>
      <p className="mt-1 text-sm text-slate-600">
        এই তথ্য patient দের কাছে hospital এর public page এ দেখাবে।
      </p>

      {loading && <p className="mt-6 text-sm text-slate-500">Loading...</p>}
      {error && <p className="mt-4 rounded-2xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {ok && <p className="mt-4 rounded-2xl bg-green-50 px-3 py-2 text-sm text-green-800">{ok}</p>}

      {form && (
        <form onSubmit={save} className={`${card} mt-5 space-y-4 p-5`}>
          <div className="rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-700">
            <div className="font-semibold text-slate-900">{name}</div>
            <div className="text-xs text-slate-500">
              License: {licenseNo || '-'} · Status: {status}
            </div>
            <div className="mt-1 text-xs text-slate-500">
              নাম বা license বদলাতে হলে Tshastho support এ যোগাযোগ করুন।
            </div>
          </div>

          <Label text="হাসপাতালের নাম (বাংলা)">
            <input className={field} value={form.nameBn} onChange={set('nameBn')} maxLength={150} />
          </Label>

          <Label text="Type">
            <select className={field} value={form.type} onChange={set('type')}>
              {HOSPITAL_TYPES.map((t) => (
                <option key={t} value={t}>{HOSPITAL_TYPE_LABELS[t]}</option>
              ))}
            </select>
          </Label>

          <Label text="About (hospital সম্পর্কে)">
            <textarea className={field} rows={5} value={form.about} onChange={set('about')} maxLength={3000} />
          </Label>

          <div>
            <span className="mb-1 block text-xs font-medium text-slate-600">Logo</span>
            <div className="flex items-center gap-3">
              {form.logo && /^https?:\/\//i.test(form.logo) ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={form.logo} alt="Logo preview" className="h-16 w-16 rounded-2xl object-cover" />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-2xl font-bold text-blue-600">
                  {name.charAt(0).toUpperCase()}
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                <label className="cursor-pointer rounded-2xl border border-blue-200 px-4 py-2 text-sm font-semibold text-blue-700">
                  {uploading ? 'Uploading...' : 'Upload logo'}
                  <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={uploadLogo} disabled={uploading} />
                </label>
                {form.logo && (
                  <button
                    type="button"
                    onClick={() => setForm((f) => (f ? { ...f, logo: '' } : f))}
                    className="rounded-2xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
            <p className="mt-1 text-xs text-slate-500">JPG, PNG বা WebP, সর্বোচ্চ 2MB।</p>
            <input className={field + ' mt-3'} value={form.logo} onChange={set('logo')} maxLength={500} placeholder="অথবা logo link (https://...)" />
          </div>

          <Label text="Website (https://...)">
            <input className={field} value={form.website} onChange={set('website')} maxLength={500} placeholder="https://" />
          </Label>

          <Label text="Phone">
            <input type="tel" className={field} value={form.phone} onChange={set('phone')} maxLength={20} />
          </Label>

          <button type="submit" disabled={saving} className="w-full rounded-2xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white disabled:opacity-60">
            {saving ? 'Saving...' : 'Save profile'}
          </button>
        </form>
      )}
    </main>
  );
}
