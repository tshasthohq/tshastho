'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { HOSPITAL_TYPES, HOSPITAL_TYPE_LABELS } from '@/lib/hospital-constants';
import ImageUpload from './ImageUpload';

const box = 'rounded-3xl border border-white/70 bg-white/95 backdrop-blur-xl shadow-[0_8px_30px_rgba(30,64,175,0.08)]';
const field = 'w-full rounded-2xl border border-blue-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500';
const lbl = 'mb-1 block text-xs font-semibold text-slate-600';

const EMPTY = {
  name: '', nameBn: '', type: HOSPITAL_TYPES[0] as string, about: '',
  address: '', area: '', city: '', district: '',
  phone: '', emergencyPhone: '', email: '', website: '', logo: '', coverImage: '',
  establishedYear: '', bedCount: '', openTime: '', closeTime: '',
  latitude: '', longitude: '', mapLink: '',
};
type Form = typeof EMPTY;

function parseMapLink(s: string): { lat: string; lng: string } | null {
  const pats = [
    /@(-?\d{1,3}\.\d+),(-?\d{1,3}\.\d+)/,
    /[?&](?:q|ll|query)=(-?\d{1,3}\.\d+),(-?\d{1,3}\.\d+)/,
    /!3d(-?\d{1,3}\.\d+)!4d(-?\d{1,3}\.\d+)/,
    /^\s*(-?\d{1,3}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)\s*$/,
  ];
  for (const p of pats) {
    const m = s.match(p);
    if (m) return { lat: m[1], lng: m[2] };
  }
  return null;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className={lbl}>{label}</span>
      {children}
    </label>
  );
}

export default function ListingForm({ id }: { id?: string }) {
  const [f, setF] = useState<Form>(EMPTY);
  const [is24x7, setIs24x7] = useState(false);
  const [hasEmergency, setHasEmergency] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [done, setDone] = useState<{ slug: string } | null>(null);
  const [slug, setSlug] = useState('');
  const [loading, setLoading] = useState(!!id);

  useEffect(() => {
    if (!id) return;
    let off = false;
    (async () => {
      try {
        const r = await fetch('/api/admin/hospitals/' + id + '/listing');
        const j = await r.json().catch(() => null);
        if (off) return;
        if (!r.ok || !j?.listing) {
          setMsg(j?.error || 'Could not load listing');
          return;
        }
        const l = j.listing;
        const sn = (v: unknown) => (v == null ? '' : String(v));
        setF({
          ...EMPTY,
          name: sn(l.name), nameBn: sn(l.nameBn), type: sn(l.type), about: sn(l.about),
          address: sn(l.address), area: sn(l.area), city: sn(l.city), district: sn(l.district),
          phone: sn(l.phone), emergencyPhone: sn(l.emergencyPhone), email: sn(l.email),
          website: sn(l.website), logo: sn(l.logo), coverImage: sn(l.coverImage),
          establishedYear: sn(l.establishedYear), bedCount: sn(l.bedCount),
          openTime: sn(l.openTime), closeTime: sn(l.closeTime),
          latitude: sn(l.latitude), longitude: sn(l.longitude), mapLink: '',
        });
        setIs24x7(!!l.is24x7);
        setHasEmergency(!!l.hasEmergency);
        setSlug(sn(l.slug));
      } catch {
        if (!off) setMsg('Network error');
      } finally {
        if (!off) setLoading(false);
      }
    })();
    return () => {
      off = true;
    };
  }, [id]);

  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setF((p) => ({ ...p, [k]: e.target.value }));

  function applyLink(v: string) {
    const r = parseMapLink(v);
    setF((p) => ({ ...p, mapLink: v, ...(r ? { latitude: r.lat, longitude: r.lng } : {}) }));
  }

  const lat = Number(f.latitude);
  const lng = Number(f.longitude);
  const hasPin =
    f.latitude.trim() !== '' && f.longitude.trim() !== '' &&
    isFinite(lat) && isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
  const embed = hasPin
    ? 'https://www.openstreetmap.org/export/embed.html?bbox=' +
      [lng - 0.006, lat - 0.004, lng + 0.006, lat + 0.004].join('%2C') +
      '&layer=mapnik&marker=' + lat + '%2C' + lng
    : '';

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg('');
    setDone(null);
    setBusy(true);
    try {
      let r: Response;
      if (id) {
        const num = (v: string) => {
          const n = Number(v);
          return v.trim() === '' || !isFinite(n) ? null : n;
        };
        const body = {
          name: f.name.trim(), nameBn: f.nameBn.trim(), type: f.type, about: f.about.trim(),
          phone: f.phone.trim(), emergencyPhone: f.emergencyPhone.trim(), email: f.email.trim(),
          website: f.website.trim(), logo: f.logo.trim(), coverImage: f.coverImage.trim(),
          address: f.address.trim(), area: f.area.trim(), city: f.city.trim(), district: f.district.trim(),
          latitude: num(f.latitude), longitude: num(f.longitude), is24x7, hasEmergency,
          bedCount: num(f.bedCount), openTime: f.openTime.trim(), closeTime: f.closeTime.trim(),
          establishedYear: num(f.establishedYear),
        };
        r = await fetch('/api/admin/hospitals/' + id + '/listing', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
      } else {
        const body: Record<string, unknown> = { is24x7, hasEmergency };
        (Object.keys(f) as (keyof Form)[]).forEach((k) => {
          if (k === 'mapLink') return;
          const v = f[k].trim();
          if (v !== '') body[k] = v;
        });
        r = await fetch('/api/admin/hospitals', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
      }
      const j = await r.json().catch(() => null);
      if (!r.ok) {
        setMsg(j?.error || 'Failed to save');
        return;
      }
      if (id) {
        setDone({ slug: j.slug || slug });
      } else {
        setDone({ slug: j.hospital.slug });
        setF(EMPTY);
        setIs24x7(false);
        setHasEmergency(false);
      }
    } catch {
      setMsg('Network error');
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-6">
        <p className="text-sm text-slate-500">Loading…</p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-6 pb-20">
      <div className="mb-2 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">{id ? 'Edit hospital listing' : 'Add hospital listing'}</h1>
        <Link href="/admin/hospitals" className="text-sm font-semibold text-blue-700">← Back</Link>
      </div>
      <p className="mb-4 text-sm text-slate-600">
        Adds an approved, information-only hospital (no owner account). It appears in public search with reviews, map and a call button.
      </p>
      {done && (
        <div className="mb-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
          {id ? 'Listing saved.' : 'Listing created.'} <Link className="font-semibold underline" href={'/hospitals/' + done.slug}>View public page</Link>
        </div>
      )}
      {msg && <div className="mb-4 rounded-2xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{msg}</div>}

      <form onSubmit={submit} className="space-y-4">
        <section className={box + ' space-y-3 p-4'}>
          <h2 className="text-sm font-bold text-slate-900">Identity</h2>
          <Field label="Hospital name *"><input required className={field} value={f.name} onChange={set('name')} maxLength={150} /></Field>
          <Field label="Name in Bangla"><input className={field} value={f.nameBn} onChange={set('nameBn')} maxLength={150} /></Field>
          <Field label="Type *">
            <select className={field} value={f.type} onChange={set('type')}>
              {HOSPITAL_TYPES.map((t) => (
                <option key={t} value={t}>{HOSPITAL_TYPE_LABELS[t] ?? t}</option>
              ))}
            </select>
          </Field>
          <Field label="About"><textarea className={field} rows={4} value={f.about} onChange={set('about')} maxLength={2000} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Established year"><input inputMode="numeric" className={field} value={f.establishedYear} onChange={set('establishedYear')} /></Field>
            <Field label="Bed count"><input inputMode="numeric" className={field} value={f.bedCount} onChange={set('bedCount')} /></Field>
          </div>
          <ImageUpload label="Logo" value={f.logo} onChange={(v) => set('logo')({ target: { value: v } } as unknown as React.ChangeEvent<HTMLInputElement>)} />
          <ImageUpload label="Cover image" value={f.coverImage} onChange={(v) => set('coverImage')({ target: { value: v } } as unknown as React.ChangeEvent<HTMLInputElement>)} />
        </section>

        <section className={box + ' space-y-3 p-4'}>
          <h2 className="text-sm font-bold text-slate-900">Contact</h2>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Phone"><input inputMode="tel" className={field} value={f.phone} onChange={set('phone')} /></Field>
            <Field label="Emergency phone"><input inputMode="tel" className={field} value={f.emergencyPhone} onChange={set('emergencyPhone')} /></Field>
          </div>
          <Field label="Email"><input type="email" className={field} value={f.email} onChange={set('email')} /></Field>
          <Field label="Website (https://…)"><input className={field} value={f.website} onChange={set('website')} /></Field>
        </section>

        <section className={box + ' space-y-3 p-4'}>
          <h2 className="text-sm font-bold text-slate-900">Location</h2>
          <Field label="Address *"><input required className={field} value={f.address} onChange={set('address')} maxLength={300} /></Field>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Area"><input className={field} value={f.area} onChange={set('area')} /></Field>
            <Field label="City *"><input required className={field} value={f.city} onChange={set('city')} /></Field>
            <Field label="District"><input className={field} value={f.district} onChange={set('district')} /></Field>
          </div>
          <Field label="Paste a Google Maps link (pin is picked automatically)">
            <input className={field} placeholder="https://www.google.com/maps/place/…/@23.78,90.41,17z" value={f.mapLink} onChange={(e) => applyLink(e.target.value)} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Latitude"><input inputMode="decimal" className={field} value={f.latitude} onChange={set('latitude')} /></Field>
            <Field label="Longitude"><input inputMode="decimal" className={field} value={f.longitude} onChange={set('longitude')} /></Field>
          </div>
          {embed ? (
            <iframe title="Map preview" src={embed} className="h-56 w-full rounded-2xl border border-blue-100" loading="lazy" />
          ) : (
            <p className="text-xs text-slate-500">Map preview appears once a pin is set. Short links (maps.app.goo.gl) cannot be read — open the link, then copy the full address-bar URL.</p>
          )}
        </section>

        <section className={box + ' space-y-3 p-4'}>
          <h2 className="text-sm font-bold text-slate-900">Hours and services</h2>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Opens (e.g. 08:00)"><input className={field} value={f.openTime} onChange={set('openTime')} maxLength={10} /></Field>
            <Field label="Closes (e.g. 22:00)"><input className={field} value={f.closeTime} onChange={set('closeTime')} maxLength={10} /></Field>
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={is24x7} onChange={(e) => setIs24x7(e.target.checked)} /> Open 24 hours, 7 days
          </label>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={hasEmergency} onChange={(e) => setHasEmergency(e.target.checked)} /> Has emergency service
          </label>
        </section>

        <button type="submit" disabled={busy} className="w-full rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">
          {busy ? 'Saving…' : id ? 'Save changes' : 'Create listing'}
        </button>
      </form>
    </main>
  );
}
