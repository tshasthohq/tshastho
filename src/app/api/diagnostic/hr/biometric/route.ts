import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { writeAudit } from "@/lib/diagnostic/audit";
import { resolvePolicy, dhakaDate, hhmmToMin } from "@/lib/diagnostic/hr";

const err = (m: string, s = 400) => NextResponse.json({ message: m }, { status: s });
const at = (date: string, min: number) => {
  const base = new Date(`${date}T00:00:00+06:00`).getTime();
  return new Date(base + min * 60000);
};

export async function GET() {
  const c = await diagCtx(true);
  if (c.error) return c.error;
  const did = c.diagnostic.id;
  const [staff, maps] = await Promise.all([
    prisma.diagnosticStaff.findMany({ where: { diagnosticId: did, isActive: true }, select: { id: true, userId: true, role: true, branchId: true } }),
    prisma.diagnosticBiometricMap.findMany({ where: { diagnosticId: did } }),
  ]);
  const us = await prisma.user.findMany({ where: { id: { in: staff.map((s) => s.userId) } }, select: { id: true, name: true } });
  const un = new Map(us.map((u) => [u.id, u.name]));
  const mp = new Map(maps.map((m) => [m.staffId, m.deviceUserId]));
  return NextResponse.json({ staff: staff.map((s) => ({ id: s.id, name: un.get(s.userId) || "Staff", role: s.role, branchId: s.branchId, deviceUserId: mp.get(s.id) || "" })) });
}

export async function PUT(req: Request) {
  const c = await diagCtx(true);
  if (c.error) return c.error;
  const p = z.object({ staffId: z.string(), deviceUserId: z.string().trim().max(40) }).safeParse(await req.json().catch(() => null));
  if (!p.success) return err("Data thik nai");
  const did = c.diagnostic.id, { staffId, deviceUserId } = p.data;
  const staff = await prisma.diagnosticStaff.findFirst({ where: { id: staffId, diagnosticId: did }, select: { id: true } });
  if (!staff) return err("Staff pawa jayni", 404);
  if (deviceUserId) {
    const clash = await prisma.diagnosticBiometricMap.findFirst({ where: { diagnosticId: did, deviceUserId, staffId: { not: staffId } }, select: { id: true } });
    if (clash) return err("Ei machine ID onno staff-er sathe linked", 409);
  }
  await prisma.$transaction([
    prisma.diagnosticBiometricMap.deleteMany({ where: { diagnosticId: did, staffId } }),
    ...(deviceUserId ? [prisma.diagnosticBiometricMap.create({ data: { diagnosticId: did, staffId, deviceUserId } })] : []),
  ]);
  await writeAudit(prisma, { diagnosticId: did, entity: "BIOMETRIC_MAP", entityId: staffId, entityLabel: deviceUserId || "(cleared)", action: "UPDATE", user: c.user } as any);
  return NextResponse.json({ ok: true });
}

const Import = z.object({
  rows: z.array(z.object({ deviceUserId: z.string().max(40), at: z.string().regex(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/) })).max(20000),
  overwrite: z.boolean().default(false), dryRun: z.boolean().default(true),
});

export async function POST(req: Request) {
  const c = await diagCtx(true);
  if (c.error) return c.error;
  const p = Import.safeParse(await req.json().catch(() => null));
  if (!p.success) return err("Data thik nai (max 20000 row)");
  const d = p.data, did = c.diagnostic.id, today = dhakaDate();

  const devIds = Array.from(new Set(d.rows.map((r) => r.deviceUserId)));
  const maps = await prisma.diagnosticBiometricMap.findMany({ where: { diagnosticId: did, deviceUserId: { in: devIds } } });
  const byDev = new Map(maps.map((m) => [m.deviceUserId, m.staffId]));
  const unmatched = new Set<string>();
  const groups = new Map<string, { staffId: string; date: string; times: number[] }>();
  let futureSkipped = 0;
  for (const r of d.rows) {
    const staffId = byDev.get(r.deviceUserId);
    if (!staffId) { unmatched.add(r.deviceUserId); continue; }
    const [date, hm] = r.at.split(" ");
    if (date > today) { futureSkipped++; continue; }
    const [h, m] = hm.split(":").map(Number);
    const key = staffId + "|" + date;
    const g = groups.get(key) || { staffId, date, times: [] };
    g.times.push(h * 60 + m); groups.set(key, g);
  }
  // Night shift: early-morning punches belong to the previous day's overnight shift
  {
    const prevOf = (dt: string) => dhakaDate(new Date(new Date(`${dt}T12:00:00+06:00`).getTime() - 86400000));
    const gArr = Array.from(groups.values());
    const sidsN = Array.from(new Set(gArr.map((g) => g.staffId)));
    const datesN = Array.from(new Set(gArr.flatMap((g) => [g.date, prevOf(g.date)])));
    const rosN = await prisma.diagnosticRoster.findMany({
      where: { diagnosticId: did, staffId: { in: sidsN }, date: { in: datesN }, shiftId: { not: null } },
      select: { staffId: true, date: true, shiftId: true },
    });
    const shN = await prisma.diagnosticShift.findMany({
      where: { diagnosticId: did, id: { in: Array.from(new Set(rosN.map((r) => r.shiftId as string))) } },
    });
    const shById = new Map(shN.map((x) => [x.id, x]));
    const rosBy = new Map(rosN.map((r) => [r.staffId + "|" + r.date, shById.get(r.shiftId as string)]));
    for (const g of gArr) {
      const pd = prevOf(g.date);
      const ps: any = rosBy.get(g.staffId + "|" + pd);
      if (!ps) continue;
      const stP = hhmmToMin(ps.startTime), enP = hhmmToMin(ps.endTime);
      if (enP > stP) continue; // previous day's shift is not overnight
      const cutoff = enP + 120;
      const cs: any = rosBy.get(g.staffId + "|" + g.date);
      const curStart = cs ? hhmmToMin(cs.startTime) : 1440;
      const early = g.times.filter((t) => t <= cutoff && t < curStart - 60);
      if (!early.length) continue;
      g.times = g.times.filter((t) => !early.includes(t));
      const pk = g.staffId + "|" + pd;
      const pg = groups.get(pk) || { staffId: g.staffId, date: pd, times: [] as number[] };
      pg.times.push(...early.map((t) => t + 1440));
      groups.set(pk, pg);
      if (!g.times.length) groups.delete(g.staffId + "|" + g.date);
    }
  }
  const gl = Array.from(groups.values());
  const sids = Array.from(new Set(gl.map((g) => g.staffId)));
  const dates = Array.from(new Set(gl.map((g) => g.date)));
  const [staffRows, existing, rosters] = await Promise.all([
    prisma.diagnosticStaff.findMany({ where: { diagnosticId: did, id: { in: sids } }, select: { id: true, branchId: true, isActive: true, userId: true } }),
    prisma.diagnosticAttendance.findMany({ where: { diagnosticId: did, staffId: { in: sids }, date: { in: dates } }, select: { staffId: true, date: true } }),
    prisma.diagnosticRoster.findMany({ where: { diagnosticId: did, staffId: { in: sids }, date: { in: dates } } }),
  ]);
  const shifts = await prisma.diagnosticShift.findMany({ where: { diagnosticId: did, id: { in: Array.from(new Set(rosters.map((r) => r.shiftId).filter(Boolean) as string[])) } } });
  const sMap = new Map(staffRows.map((s) => [s.id, s]));
  const exSet = new Set(existing.map((e) => e.staffId + "|" + e.date));
  const rMap = new Map(rosters.map((r) => [r.staffId + "|" + r.date, r]));
  const shMap = new Map(shifts.map((s) => [s.id, s]));
  const polCache = new Map<string, any>();
  const us = await prisma.user.findMany({ where: { id: { in: staffRows.map((s) => s.userId) } }, select: { id: true, name: true } });
  const un = new Map(us.map((u) => [u.id, u.name]));

  let create = 0, update = 0, skipped = 0, inactive = 0;
  const ops: any[] = [], sample: any[] = [];
  for (const g of gl) {
    const s = sMap.get(g.staffId);
    if (!s || !s.isActive) { inactive++; continue; }
    const key = g.staffId + "|" + g.date, ex = exSet.has(key);
    if (ex && !d.overwrite) { skipped++; continue; }
    const pk = (s.branchId || "") + "|" + g.date;
    if (!polCache.has(pk)) polCache.set(pk, await resolvePolicy(did, { date: g.date, branchId: s.branchId || null }));
    const pol: any = polCache.get(pk), A = pol.attendance;
    const first = Math.min(...g.times), last = Math.max(...g.times), hasOut = last - first >= 10;
    const ro = rMap.get(key), shift: any = ro?.shiftId ? shMap.get(ro.shiftId) : null;
    let lateMin = 0, earlyMin = 0, overtimeMin = 0, status = "PRESENT";
    if (shift) {
      const st = hhmmToMin(shift.startTime); let en = hhmmToMin(shift.endTime); if (en <= st) en += 1440;
      lateMin = Math.max(0, first - st - (shift.graceMin ?? A.graceMin));
      if (lateMin > 0) status = lateMin > A.halfDayAfterMin ? "HALF" : "LATE";
      if (hasOut) {
        if (en - last > A.earlyLeaveMin) earlyMin = en - last;
        if (pol.overtime?.enabled) overtimeMin = Math.max(0, last - en - pol.overtime.afterMin);
      }
    }
    const base = { shiftId: shift?.id ?? null, checkIn: at(g.date, first), checkOut: hasOut ? at(g.date, last) : null, method: "BIOMETRIC", status, lateMin, earlyMin, workedMin: hasOut ? last - first : 0, overtimeMin, isManual: false, note: "Biometric import", editedBy: c.user.id };
    if (ex) update++; else create++;
    if (sample.length < 15) sample.push({ name: un.get(s.userId) || "Staff", date: g.date, in: first, out: hasOut ? last : null, status, lateMin });
    ops.push(prisma.diagnosticAttendance.upsert({ where: { staffId_date: { staffId: g.staffId, date: g.date } }, create: { diagnosticId: did, staffId: g.staffId, branchId: s.branchId, date: g.date, ...base } as any, update: base as any }));
  }
  if (!d.dryRun) {
    for (let i = 0; i < ops.length; i += 100) await prisma.$transaction(ops.slice(i, i + 100));
    await writeAudit(prisma, { diagnosticId: did, entity: "ATTENDANCE_IMPORT", entityId: today, entityLabel: `Biometric import: ${create} new, ${update} updated, ${skipped} skipped`, action: "CREATE", user: c.user } as any);
  }
  return NextResponse.json({ dryRun: d.dryRun, groups: gl.length, create, update, skipped, inactive, futureSkipped, unmatched: Array.from(unmatched).slice(0, 50), unmatchedCount: unmatched.size, sample });
}
