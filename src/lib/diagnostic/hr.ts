import { prisma } from "@/lib/prisma";

export const DEFAULT_POLICY = {
  attendance: {
    methods: ["SELFIE_GPS"] as string[], // SELFIE_GPS | QR | MANUAL | BIOMETRIC
    requireSelfie: true,
    geofenceM: 100,
    graceMin: 10,
    halfDayAfterMin: 240,
    earlyLeaveMin: 15,
    blockOutsideFence: true,
    deviceLock: false,
  },
  week: { offDays: [5] as number[] }, // 0=Sun ... 5=Fri
  overtime: { enabled: true, afterMin: 0, multiplier: 2 },
  payroll: {
    daysBasis: "CALENDAR" as "CALENDAR" | "FIXED",
    fixedDays: 30,
    lateDeductEvery: 3, // 3 late = 1 day cut (0 = off)
    absentDeduct: true,
  },
  approval: {
    manualAttendance: "OWNER",
    leave: "OWNER",
    advance: "OWNER",
    advanceMgrMax: 0,
  },
  pf: { enabled: false, onGross: false, employeePct: 10, employerPct: 10 },
  tax: { enabled: false, exemptMonthly: 0, flatPct: 0, slabs: [] as any[] },
  gratuity: { enabled: false, afterYears: 5, daysPerYear: 30 },
  kpi: {
    staffCanView: true,
    targetOrders: 300,
    targetSamples: 300,
    targetResults: 300,
    targetVerified: 300,
    goodTatEntryMin: 180,
    goodTatVerifyMin: 240,
    maxEditRatePct: 10,
    maxAmendRatePct: 5,
  },
};
export type HrPolicy = typeof DEFAULT_POLICY;

function isObj(v: any) {
  return v && typeof v === "object" && !Array.isArray(v);
}
export function deepMerge(a: any, b: any): any {
  if (!isObj(a) || !isObj(b)) return b === undefined ? a : b;
  const out: any = { ...a };
  for (const k of Object.keys(b)) out[k] = isObj(a[k]) && isObj(b[k]) ? deepMerge(a[k], b[k]) : b[k];
  return out;
}

// company < branch < role < staff, each layer = latest version with effectiveFrom <= date
export async function resolvePolicy(
  diagnosticId: string,
  o: { date: string; branchId?: string | null; role?: string | null; staffId?: string | null }
): Promise<HrPolicy> {
  const rows = await prisma.diagnosticHrPolicy.findMany({
    where: { diagnosticId, effectiveFrom: { lte: o.date } },
    orderBy: [{ effectiveFrom: "asc" }, { createdAt: "asc" }],
  });
  const pick = (scope: string, scopeId: string | null) => {
    let cfg: any = {};
    for (const r of rows) if (r.scope === scope && (r.scopeId ?? null) === scopeId) cfg = deepMerge(cfg, r.config);
    return cfg;
  };
  let p: any = DEFAULT_POLICY;
  p = deepMerge(p, pick("COMPANY", null));
  if (o.branchId) p = deepMerge(p, pick("BRANCH", o.branchId));
  if (o.role) p = deepMerge(p, pick("ROLE", o.role));
  if (o.staffId) p = deepMerge(p, pick("STAFF", o.staffId));
  return p as HrPolicy;
}

export function dhakaDate(d = new Date()) {
  return new Date(d.getTime() + 6 * 3600 * 1000).toISOString().slice(0, 10);
}
export function dhakaMinutes(d: Date) {
  const x = new Date(d.getTime() + 6 * 3600 * 1000);
  return x.getUTCHours() * 60 + x.getUTCMinutes();
}
export function hhmmToMin(s: string) {
  const [h, m] = s.split(":").map(Number);
  return h * 60 + (m || 0);
}
export function weekday(date: string) {
  return new Date(date + "T00:00:00Z").getUTCDay();
}
export function daysInMonth(month: string) {
  const [y, m] = month.split("-").map(Number);
  return new Date(y, m, 0).getDate();
}
export function monthRange(month: string) {
  return { from: month + "-01", to: month + "-" + String(daysInMonth(month)).padStart(2, "0") };
}
export function haversineM(lat1: number, lng1: number, lat2: number, lng2: number) {
  const R = 6371000, rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad, dLng = (lng2 - lng1) * rad;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(a)));
}

import { createHmac } from "crypto";
// Daily rotating QR token for a branch (changes every day, cannot be reused)
export function qrTokenFor(secret: string, date: string) {
  return createHmac("sha256", secret).update("qr:" + date).digest("hex").slice(0, 12);
}
