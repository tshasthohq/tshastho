import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { resolvePolicy, dhakaDate, dhakaMinutes, hhmmToMin, haversineM, qrTokenFor } from "@/lib/diagnostic/hr";

async function load(c: any, at?: Date) {
  const s = c.staff;
  const date = dhakaDate(at);
  const [policy, geo, roster, rec, profile] = await Promise.all([
    resolvePolicy(c.diagnostic.id, { date, branchId: s.branchId, role: s.role, staffId: s.id }),
    s.branchId ? prisma.diagnosticBranchGeo.findUnique({ where: { branchId: s.branchId } }) : null,
    prisma.diagnosticRoster.findUnique({ where: { staffId_date: { staffId: s.id, date } } }),
    prisma.diagnosticAttendance.findUnique({ where: { staffId_date: { staffId: s.id, date } } }),
    prisma.diagnosticStaffProfile.findUnique({ where: { staffId: s.id } }),
  ]);
  const shift = roster?.shiftId ? await prisma.diagnosticShift.findUnique({ where: { id: roster.shiftId } }) : null;
  return { s, date, policy, geo, roster, rec, profile, shift };
}

export async function GET() {
  const c = await diagCtx(false);
  if (c.error) return c.error;
  if (!c.staff) return NextResponse.json({ message: "Shudhu staff account-e attendance hoy" }, { status: 403 });
  const { policy, geo, roster, rec, shift, date } = await load(c);
  return NextResponse.json({
    date,
    record: rec,
    isOff: !!roster?.isOff,
    shift: shift ? { name: shift.name, startTime: shift.startTime, endTime: shift.endTime } : null,
    methods: policy.attendance.methods,
    requireSelfie: policy.attendance.requireSelfie,
    geo: geo ? { lat: geo.lat, lng: geo.lng, radiusM: geo.radiusM } : null,
  });
}

const Body = z.object({
  action: z.enum(["IN", "OUT"]),
  method: z.enum(["SELFIE_GPS", "QR", "BIOMETRIC", "MANUAL"]).optional(),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  accuracy: z.coerce.number().optional(),
  selfieUrl: z.string().max(500).optional(),
  qrToken: z.string().max(60).optional(),
  deviceId: z.string().max(100).optional(),
  mockLocation: z.boolean().optional(),
  offline: z.boolean().optional(),
  clientTime: z.coerce.number().optional(),
});

const OFFLINE_MAX_H = 24;

export async function POST(req: Request) {
  const c = await diagCtx(false);
  if (c.error) return c.error;
  if (!c.staff) return NextResponse.json({ message: "Shudhu staff account-e attendance hoy" }, { status: 403 });
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ message: "Invalid data" }, { status: 400 });
  const b = p.data;
  let at: Date | undefined;
  if (b.offline && b.clientTime) {
    const ct = new Date(b.clientTime);
    const t = ct.getTime();
    if (isNaN(t) || t > Date.now() + 120000)
      return NextResponse.json({ message: "Phone time is invalid (future). Please correct the time." }, { status: 400 });
    if (Date.now() - t > OFFLINE_MAX_H * 3600000)
      return NextResponse.json({ message: "Offline punch is older than 24 hours. Inform the owner." }, { status: 400 });
    if (!b.deviceId)
      return NextResponse.json({ message: "Device ID is required for offline punch" }, { status: 400 });
    at = ct;
  }
  const { s, date, policy, geo, roster, rec, profile, shift } = await load(c, at);
  const A = policy.attendance;

  if (profile && ["RESIGNED", "TERMINATED"].includes(profile.employmentStatus))
    return NextResponse.json({ message: "Your employment has ended; attendance cannot be recorded" }, { status: 403 });

  const method = b.method || A.methods[0] || "SELFIE_GPS";
  if (!A.methods.includes(method))
    return NextResponse.json({ message: "This method is currently disabled. The owner has set a different method." }, { status: 400 });

  const flags: string[] = [];
  if (at) flags.push("OFFLINE_SYNC");
  let distance: number | null = null;

  if (method === "SELFIE_GPS") {
    if (b.lat == null || b.lng == null) return NextResponse.json({ message: "GPS location is required. Turn on location." }, { status: 400 });
    if (A.requireSelfie && !b.selfieUrl) return NextResponse.json({ message: "Selfie dorkar" }, { status: 400 });
    if (b.mockLocation) {
      return NextResponse.json({ message: "Fake location detected. Turn on real GPS." }, { status: 403 });
    }
    if (b.accuracy && b.accuracy > 150) flags.push("LOW_ACCURACY");
    if (geo) {
      distance = haversineM(b.lat, b.lng, geo.lat, geo.lng);
      if (distance > geo.radiusM) {
        if (A.blockOutsideFence)
          return NextResponse.json({ message: `Apni branch theke ${distance}m dure (shima ${geo.radiusM}m). Branch-er bhitore giye check-in korun.`, distance }, { status: 403 });
        flags.push("OUTSIDE_FENCE");
      }
    } else flags.push("NO_GEOFENCE");
  } else if (method === "QR") {
    if (!geo?.qrSecret || !b.qrToken || b.qrToken !== qrTokenFor(geo.qrSecret, date))
      return NextResponse.json({ message: "QR is invalid or expired. Scan today's branch QR." }, { status: 403 });
  } else {
    return NextResponse.json({ message: "Ei method-e staff nije punch korte pare na" }, { status: 400 });
  }

  if (A.deviceLock && b.deviceId) {
    const clash = await prisma.diagnosticAttendance.findFirst({
      where: { diagnosticId: c.diagnostic.id, date, deviceId: b.deviceId, staffId: { not: s.id } },
    });
    if (clash) return NextResponse.json({ message: "Ei phone diye onno kew ajke attendance diyeche" }, { status: 403 });
  }

  const now = at || new Date();
  const nowMin = dhakaMinutes(now);

  if (b.action === "IN") {
    if (rec?.checkIn) return NextResponse.json({ message: "Already checked in today" }, { status: 409 });
    let lateMin = 0;
    let status = "PRESENT";
    if (shift) {
      lateMin = Math.max(0, nowMin - hhmmToMin(shift.startTime) - (shift.graceMin ?? A.graceMin));
      if (lateMin > 0) status = lateMin > A.halfDayAfterMin ? "HALF" : "LATE";
    }
    const data = {
      diagnosticId: c.diagnostic.id, staffId: s.id, branchId: s.branchId, date, shiftId: shift?.id ?? null,
      checkIn: now, method, inLat: b.lat, inLng: b.lng, inSelfie: b.selfieUrl, inDistanceM: distance,
      deviceId: b.deviceId, flags: flags.length ? flags : undefined, status, lateMin,
    };
    const row = rec
      ? await prisma.diagnosticAttendance.update({ where: { id: rec.id }, data })
      : await prisma.diagnosticAttendance.create({ data });
    return NextResponse.json({ ok: true, record: row, message: lateMin ? `Check-in hoyeche (${lateMin} min late)` : "Check-in hoyeche" });
  }

  // OUT: today's open record, or yesterday's (night shift)
  let open = rec && rec.checkIn && !rec.checkOut ? rec : null;
  if (!open) {
    const y = dhakaDate(new Date(now.getTime() - 86400000));
    const yr = await prisma.diagnosticAttendance.findUnique({ where: { staffId_date: { staffId: s.id, date: y } } });
    if (yr && yr.checkIn && !yr.checkOut) open = yr;
  }
  if (!open) return NextResponse.json({ message: "No open check-in found" }, { status: 400 });

  const sh = open.shiftId ? await prisma.diagnosticShift.findUnique({ where: { id: open.shiftId } }) : shift;
  const workedMin = Math.max(0, Math.round((now.getTime() - open.checkIn!.getTime()) / 60000));
  let earlyMin = 0, overtimeMin = 0;
  if (sh) {
    const st = hhmmToMin(sh.startTime);
    let en = hhmmToMin(sh.endTime);
    if (en <= st) en += 1440;
    const outAbs = nowMin < st && en > 1440 ? nowMin + 1440 : nowMin;
    if (en - outAbs > A.earlyLeaveMin) earlyMin = en - outAbs;
    if (policy.overtime.enabled) overtimeMin = Math.max(0, outAbs - en - policy.overtime.afterMin);
  }
  const prevFlags = Array.isArray(open.flags) ? (open.flags as string[]) : [];
  const row = await prisma.diagnosticAttendance.update({
    where: { id: open.id },
    data: {
      checkOut: now, outLat: b.lat, outLng: b.lng, outSelfie: b.selfieUrl, outDistanceM: distance,
      workedMin, earlyMin, overtimeMin, flags: [...prevFlags, ...flags.map((f) => "OUT_" + f)],
    },
  });
  return NextResponse.json({ ok: true, record: row, message: "Checked out" });
}
