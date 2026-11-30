import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { dhakaDate, daysInMonth } from "@/lib/diagnostic/hr";
import { monthSummary } from "@/lib/diagnostic/attendanceSummary";

const n = (v: any) => Number(v || 0);
const prevMonth = (m: string) => { const [y, mo] = m.split("-").map(Number); const d = new Date(Date.UTC(y, mo - 2, 1)); return d.toISOString().slice(0, 7); };

export async function GET() {
  const c = await diagCtx(true);
  if (c.error) return c.error;
  const did = c.diagnostic.id;
  const today = dhakaDate();
  const month = today.slice(0, 7);
  const day = Number(today.slice(8));
  const limit30 = dhakaDate(new Date(Date.now() + 30 * 86400000));
  const mStart = new Date(`${month}-01T00:00:00+06:00`);
  const mEnd = new Date(`${month}-${String(daysInMonth(month)).padStart(2, "0")}T00:00:00+06:00`); mEnd.setUTCDate(mEnd.getUTCDate() + 1);

  const [cur, prev, pendingLeaves, lockedRuns, curRun, advances, pays, licCount, docCount, probCount, profiles, activeStaff, structs] = await Promise.all([
    monthSummary(did, month),
    day < 7 ? monthSummary(did, prevMonth(month)) : null,
    prisma.diagnosticLeave.count({ where: { diagnosticId: did, status: "PENDING" } }),
    prisma.diagnosticPayrollRun.findMany({ where: { diagnosticId: did, status: "LOCKED" }, select: { id: true } }),
    prisma.diagnosticPayrollRun.findUnique({ where: { diagnosticId_month: { diagnosticId: did, month } } }),
    prisma.diagnosticStaffAdvance.findMany({ where: { diagnosticId: did, status: "ACTIVE" }, select: { amount: true, recovered: true } }),
    prisma.diagnosticOrderPayment.findMany({ where: { order: { diagnosticId: did }, createdAt: { gte: mStart, lt: mEnd } }, select: { amount: true, isRefund: true } }),
    prisma.diagnosticStaffProfile.count({ where: { diagnosticId: did, licenseExpiry: { not: null, lte: limit30 }, employmentStatus: { in: ["ACTIVE", "PROBATION"] } } }),
    prisma.diagnosticStaffDocument.count({ where: { diagnosticId: did, voidedAt: null, expiryDate: { not: null, lte: limit30 } } }),
    prisma.diagnosticStaffProfile.count({ where: { diagnosticId: did, employmentStatus: "PROBATION", probationEnd: { not: null, lte: limit30, gte: today } } }),
    prisma.diagnosticStaffProfile.findMany({ where: { diagnosticId: did, employmentStatus: { in: ["ACTIVE", "PROBATION"] } }, select: { staffId: true, dob: true, joinDate: true } }),
    prisma.diagnosticStaff.findMany({ where: { diagnosticId: did, isActive: true } }),
    prisma.diagnosticSalaryStructure.findMany({ where: { diagnosticId: did, effectiveFrom: { lte: today } }, orderBy: [{ effectiveFrom: "asc" }, { createdAt: "asc" }] }),
  ]);

  // today's status counts
  const code = (r: any, d: number) => r.days[d - 1] as string;
  const todayCnt: Record<string, number> = { present: 0, late: 0, half: 0, absent: 0, leave: 0, off: 0, notIn: 0 };
  for (const r of cur.rows) {
    if (!r.isActive) continue;
    const k = code(r, day);
    if (k === "P") todayCnt.present++; else if (k === "L") todayCnt.late++; else if (k === "H") todayCnt.half++;
    else if (k === "A") todayCnt.absent++; else if (k === "V" || k === "U") todayCnt.leave++;
    else if (k === "O" || k === "D") todayCnt.off++; else if (k === "") todayCnt.notIn++;
  }
  // last 7 days trend
  const trend: { date: string; present: number; absent: number; leave: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const date = dhakaDate(new Date(Date.now() - i * 86400000));
    const m = date.slice(0, 7), d = Number(date.slice(8));
    const src = m === month ? cur : prev;
    let p = 0, a = 0, l = 0;
    for (const r of src?.rows || []) {
      const k = r.days[d - 1];
      if (k === "P" || k === "L" || k === "H") p++; else if (k === "A") a++; else if (k === "V" || k === "U") l++;
    }
    trend.push({ date, present: p, absent: a, leave: l });
  }

  // payroll due (locked runs)
  const lines = await prisma.diagnosticPayrollLine.findMany({ where: { diagnosticId: did, runId: { in: lockedRuns.map((r) => r.id) } }, select: { netPay: true, paidAmount: true } });
  const payrollDue = lines.reduce((a, l) => a + Math.max(0, n(l.netPay) - n(l.paidAmount)), 0);
  const advanceOutstanding = advances.reduce((a, x) => a + (n(x.amount) - n(x.recovered)), 0);
  const revenue = pays.reduce((a, p) => a + (p.isRefund ? -n(p.amount) : n(p.amount)), 0);

  let staffCost = curRun ? n(curRun.totalNet) : 0, costIsEstimate = false;
  if (!curRun) {
    costIsEstimate = true;
    const last = new Map<string, any>();
    for (const s of structs) last.set(s.staffId, s);
    for (const s of activeStaff) {
      const x = last.get(s.id);
      if (x && (x.salaryType === "MONTHLY" || x.salaryType === "HYBRID")) staffCost += n(x.basic) + n(x.houseRent) + n(x.medical) + n(x.conveyance) + n(x.otherAllow);
    }
  }

  // birthdays + anniversaries next 14 days
  const mds = new Map<string, string>();
  for (let i = 0; i < 14; i++) { const d = dhakaDate(new Date(Date.now() + i * 86400000)); mds.set(d.slice(5), d); }
  const un = new Map(cur.rows.map((r) => [r.staffId, r.name]));
  const events: { name: string; type: string; date: string; years?: number }[] = [];
  for (const p of profiles) {
    const name = un.get(p.staffId); if (!name) continue;
    if (p.dob && mds.has(p.dob.slice(5))) events.push({ name, type: "BIRTHDAY", date: mds.get(p.dob.slice(5))! });
    if (p.joinDate && mds.has(p.joinDate.slice(5)) && p.joinDate.slice(0, 4) < today.slice(0, 4))
      events.push({ name, type: "ANNIVERSARY", date: mds.get(p.joinDate.slice(5))!, years: Number(today.slice(0, 4)) - Number(p.joinDate.slice(0, 4)) });
  }
  events.sort((a, b) => a.date.localeCompare(b.date));

  return NextResponse.json({
    today, totalStaff: activeStaff.length, todayCnt, trend, pendingLeaves,
    payroll: { month, status: curRun?.status || null, due: Math.round(payrollDue), advanceOutstanding: Math.round(advanceOutstanding) },
    cost: { staffCost: Math.round(staffCost), revenue: Math.round(revenue), estimate: costIsEstimate, pct: revenue > 0 ? Math.round((staffCost / revenue) * 1000) / 10 : null },
    alerts: { license: licCount, documents: docCount, probation: probCount },
    events,
  });
}
