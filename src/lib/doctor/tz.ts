// Works for any IANA timezone (DST-safe). Default clinic zone: Asia/Dhaka.
export function zoneOffsetMin(zone: string, at: Date): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: zone, hour12: false, year: 'numeric', month: '2-digit',
    day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
  }).formatToParts(at);
  const g = (t: string) => Number(parts.find((x) => x.type === t)!.value);
  const asUTC = Date.UTC(g('year'), g('month') - 1, g('day'), g('hour') % 24, g('minute'), g('second'));
  return Math.round((asUTC - Math.floor(at.getTime() / 1000) * 1000) / 60000);
}

// "2026-11-28" + "09:00" in `zone`  ->  correct UTC Date
export function zonedToUtc(dateStr: string, time: string, zone = 'Asia/Dhaka'): Date {
  const [y, m, d] = dateStr.slice(0, 10).split('-').map(Number);
  const [hh, mm] = time.split(':').map(Number);
  const naive = Date.UTC(y, m - 1, d, hh, mm);
  const guess = naive - zoneOffsetMin(zone, new Date(naive)) * 60000;
  return new Date(naive - zoneOffsetMin(zone, new Date(guess)) * 60000);
}

const nextDate = (dateStr: string) => {
  const [y, m, d] = dateStr.slice(0, 10).split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10);
};

export function clinicToday(zone = 'Asia/Dhaka', now: Date = new Date()) {
  const local = new Date(now.getTime() + zoneOffsetMin(zone, now) * 60000);
  const ds = local.toISOString().slice(0, 10);
  const start = zonedToUtc(ds, '00:00', zone);
  const tomorrow = zonedToUtc(nextDate(ds), '00:00', zone);
  const monthStart = zonedToUtc(ds.slice(0, 8) + '01', '00:00', zone);
  return { start, tomorrow, monthStart };
}

// kept so existing callers do not change
export const dhakaToday = (now: Date = new Date()) => clinicToday('Asia/Dhaka', now);
export const dhakaDayStart = (dateStr: string) => zonedToUtc(dateStr, '00:00', 'Asia/Dhaka');
export const dhakaDayEnd = (dateStr: string) =>
  new Date(zonedToUtc(nextDate(dateStr), '00:00', 'Asia/Dhaka').getTime() - 1);

export const dhakaDateKey = (d: Date) =>
  new Date(d.getTime() + 6 * 3600000).toISOString().slice(0, 10);

export const dhakaHourDow = (d: Date) => {
  const l = new Date(d.getTime() + 6 * 3600000);
  return { dow: l.getUTCDay(), hour: l.getUTCHours() };
};

export const dhakaHHMM = (d: Date = new Date()) => {
  const l = new Date(d.getTime() + 6 * 3600000);
  return String(l.getUTCHours()).padStart(2, '0') + ':' + String(l.getUTCMinutes()).padStart(2, '0');
};
