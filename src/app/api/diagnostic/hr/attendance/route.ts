import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hrCtx } from "@/lib/diagnostic/hrAccess";
import { resolvePolicy, dhakaDate, weekday } from "@/lib/diagnostic/hr";

export async function GET(req: Request) {
  const c = await hrCtx();
  if (c.error) return c.error;
  const u = new URL(req.url);
  const date = u.searchParams.get("date") || dhakaDate();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return NextResponse.json({ message: "Invalid date" }, { status: 400 });
  const branchId = c.scopeBranch || u.searchParams.get("branchId") || undefined;
  const did = c.diagnostic.id;
  const staff = await prisma.diagnosticStaff.findMany({ where: { diagnosticId: did, isActive: true, ...(branchId ? { branchId } : {}) } });
  const ids = staff.map((s) => s.id);
  const [users, recs, rosters, leaves, holiday] = await Promise.all([
    prisma.user.findMany({ where: { id: { in: staff.map((s) => s.userId) } }, select: { id: true, name: true } }),
    prisma.diagnosticAttendance.findMany({ where: { diagnosticId: did, date, staffId: { in: ids } } }),
    prisma.diagnosticRoster.findMany({ where: { diagnosticId: did, date, staffId: { in: ids } } }),
    prisma.diagnosticLeave.findMany({ where: { diagnosticId: did, status: "APPROVED", fromDate: { lte: date }, toDate: { gte: date }, staffId: { in: ids } } }),
    prisma.diagnosticHoliday.findFirst({ where: { diagnosticId: did, date } }),
  ]);
  const uname = new Map(users.map((x) => [x.id, x.name]));
  const rec = new Map(recs.map((r) => [r.staffId, r]));
  const ros = new Map(rosters.map((r) => [r.staffId, r]));
  const lv = new Set(leaves.map((l) => l.staffId));
  const pol = new Map<string, any>();
  for (const b of new Set(staff.map((s) => s.branchId || ""))) pol.set(b, await resolvePolicy(did, { date, branchId: b || null }));
  const today = dhakaDate();
  const wd = weekday(date);

  const rows = staff.map((s) => {
    const r = rec.get(s.id) || null;
    let status = r?.status || null;
    if (!r) {
      const off = ros.get(s.id)?.isOff ?? (pol.get(s.branchId || "").week.offDays.includes(wd));
      status = lv.has(s.id) ? "LEAVE" : holiday ? "HOLIDAY" : off ? "OFF" : date < today ? "ABSENT" : "NOT_IN";
    }
    return { staffId: s.id, name: uname.get(s.userId) || "Staff", role: s.role, branchId: s.branchId, status, record: r, shiftId: ros.get(s.id)?.shiftId ?? null };
  });
  const sum: Record<string, number> = {};
  for (const r of rows) sum[r.status as string] = (sum[r.status as string] || 0) + 1;
  return NextResponse.json({ date, holiday: holiday?.name || null, summary: sum, rows });
}
