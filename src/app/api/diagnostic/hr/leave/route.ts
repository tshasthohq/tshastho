import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { staffCan } from "@/lib/diagnostic/perms";
import { writeAudit } from "@/lib/diagnostic/audit";
import { resolvePolicy, weekday } from "@/lib/diagnostic/hr";

const DT = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export async function GET(req: Request) {
  const c = await diagCtx(false);
  if (c.error) return c.error;
  const u = new URL(req.url);
  const did = c.diagnostic.id;
  const status = u.searchParams.get("status") || undefined;
  const mgr = c.staff && staffCan(String(c.staff.role), c.staff.permissions, "hr.manage") ? c.staff : null;
  const staffId = c.staff && !mgr ? c.staff.id : u.searchParams.get("staffId") || undefined;
  let staffFilter: any = staffId ? { staffId } : {};
  if (mgr) {
    const bs = (await prisma.diagnosticStaff.findMany({ where: { diagnosticId: did, branchId: mgr.branchId || "__none__" }, select: { id: true } })).map((x) => x.id);
    staffFilter = { staffId: staffId ? (bs.includes(staffId) ? staffId : "__none__") : { in: bs } };
  }
  const typesP: Promise<any[]> = Promise.resolve(prisma.diagnosticLeaveType.findMany({ where: { diagnosticId: did } })) as Promise<any[]>;
  const rows = await prisma.diagnosticLeave.findMany({
    where: { diagnosticId: did, ...(status ? { status } : {}), ...staffFilter },
    orderBy: { createdAt: "desc" }, take: 200,
  });
  const sids = [...new Set(rows.map((r) => r.staffId))];
  const staff = await prisma.diagnosticStaff.findMany({ where: { id: { in: sids } } });
  const users = await prisma.user.findMany({ where: { id: { in: staff.map((s) => s.userId) } }, select: { id: true, name: true } });
  const un = new Map(users.map((x) => [x.id, x.name]));
  const sn = new Map(staff.map((s) => [s.id, un.get(s.userId) || "Staff"]));
  const types: any[] = await typesP;
  const tn = new Map(types.map((t) => [t.id, t.name]));
  let balances: any[] | undefined;
  if (staffId) {
    const year = new Date().getFullYear();
    const yr = await prisma.diagnosticLeave.findMany({
      where: { diagnosticId: did, staffId, status: { in: ["APPROVED", "PENDING"] }, fromDate: { gte: `${year}-01-01`, lte: `${year}-12-31` } },
    });
    balances = types.filter((t) => t.isActive).map((t) => {
      const used = yr.filter((l) => l.leaveTypeId === t.id && l.status === "APPROVED").reduce((a, l) => a + Number(l.days), 0);
      const pending = yr.filter((l) => l.leaveTypeId === t.id && l.status === "PENDING").reduce((a, l) => a + Number(l.days), 0);
      return { leaveTypeId: t.id, name: t.name, allowed: Number(t.daysPerYear), used, pending, isPaid: t.isPaid };
    });
  }
  return NextResponse.json({
    rows: rows.map((r) => ({ ...r, staffName: sn.get(r.staffId), typeName: tn.get(r.leaveTypeId) })),
    balances,
  });
}

const Body = z.object({
  staffId: z.string().optional(), // owner on behalf
  leaveTypeId: z.string().min(1), fromDate: DT, toDate: DT,
  halfDay: z.boolean().optional(),
  reason: z.string().trim().max(300).optional(),
});

export async function POST(req: Request) {
  const c = await diagCtx(false);
  if (c.error) return c.error;
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ message: "Invalid data" }, { status: 400 });
  const d = p.data;
  const did = c.diagnostic.id;
  const sid = c.staff ? c.staff.id : d.staffId;
  if (!sid) return NextResponse.json({ message: "staffId dorkar" }, { status: 400 });
  const staff = await prisma.diagnosticStaff.findFirst({ where: { id: sid, diagnosticId: did } });
  if (!staff) return NextResponse.json({ message: "Staff not found" }, { status: 404 });
  if (d.toDate < d.fromDate) return NextResponse.json({ message: "Shesh tarikh shurur age" }, { status: 400 });
  const lt = await prisma.diagnosticLeaveType.findFirst({ where: { id: d.leaveTypeId, diagnosticId: did, isActive: true } });
  if (!lt) return NextResponse.json({ message: "Leave type not found" }, { status: 404 });

  const policy = await resolvePolicy(did, { date: d.fromDate, branchId: staff.branchId, role: staff.role, staffId: staff.id });
  const hol = new Set((await prisma.diagnosticHoliday.findMany({ where: { diagnosticId: did, date: { gte: d.fromDate, lte: d.toDate } } })).map((h) => h.date));
  let days = 0;
  for (let t = Date.parse(d.fromDate), i = 0; t <= Date.parse(d.toDate) && i < 120; t += 86400000, i++) {
    const s = new Date(t).toISOString().slice(0, 10);
    if (policy.week.offDays.includes(weekday(s)) || hol.has(s)) continue;
    days++;
  }
  if (d.halfDay && d.fromDate === d.toDate && days === 1) days = 0.5;
  if (days <= 0) return NextResponse.json({ message: "All days in this range are off/holiday; no leave needed" }, { status: 400 });

  const clash = await prisma.diagnosticLeave.findFirst({
    where: { diagnosticId: did, staffId: sid, status: { in: ["PENDING", "APPROVED"] }, fromDate: { lte: d.toDate }, toDate: { gte: d.fromDate } },
  });
  if (clash) return NextResponse.json({ message: "Leave already exists for this period" }, { status: 409 });

  const allowed = Number(lt.daysPerYear);
  if (c.staff && lt.isPaid && allowed > 0) {
    const year = d.fromDate.slice(0, 4);
    const used = await prisma.diagnosticLeave.findMany({
      where: { diagnosticId: did, staffId: sid, leaveTypeId: lt.id, status: { in: ["APPROVED", "PENDING"] }, fromDate: { gte: `${year}-01-01`, lte: `${year}-12-31` } },
    });
    const total = used.reduce((a, l) => a + Number(l.days), 0);
    if (total + days > allowed)
      return NextResponse.json({ message: `${lt.name} balance shesh (baki ${allowed - total} din)` }, { status: 400 });
  }

  const byOwner = !c.staff;
  const row = await prisma.diagnosticLeave.create({
    data: {
      diagnosticId: did, staffId: sid, leaveTypeId: lt.id, fromDate: d.fromDate, toDate: d.toDate, days,
      reason: d.reason, status: byOwner ? "APPROVED" : "PENDING",
      decidedBy: byOwner ? c.user.id : null, decidedAt: byOwner ? new Date() : null,
    },
  });
  await writeAudit(prisma, {
    diagnosticId: did, entity: "LEAVE", entityId: row.id,
    entityLabel: `${lt.name} ${d.fromDate}..${d.toDate} (${days}d)`, action: "CREATE", user: c.user, reason: d.reason,
  } as any);
  return NextResponse.json(row);
}
