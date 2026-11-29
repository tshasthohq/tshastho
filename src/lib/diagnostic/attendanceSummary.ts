import { prisma } from "@/lib/prisma";
import { DEFAULT_POLICY, deepMerge, dhakaDate, daysInMonth, weekday, type HrPolicy } from "@/lib/diagnostic/hr";

type PRow = { scope: string; scopeId: string | null; effectiveFrom: string; config: any };

// pure policy resolver over preloaded rows (rows sorted by effectiveFrom asc)
export function policyFrom(rows: PRow[], o: { date: string; branchId?: string | null; role?: string | null; staffId?: string | null }): HrPolicy {
  const layer = (scope: string, id: string | null) => {
    let c: any = {};
    for (const r of rows) if (r.effectiveFrom <= o.date && r.scope === scope && (r.scopeId ?? null) === id) c = deepMerge(c, r.config);
    return c;
  };
  let p: any = deepMerge(DEFAULT_POLICY, layer("COMPANY", null));
  if (o.branchId) p = deepMerge(p, layer("BRANCH", o.branchId));
  if (o.role) p = deepMerge(p, layer("ROLE", o.role));
  if (o.staffId) p = deepMerge(p, layer("STAFF", o.staffId));
  return p;
}

export type StaffMonth = {
  staffId: string; name: string; role: string; branchId: string | null; isActive: boolean;
  daysInMonth: number; scheduledDays: number; employedDays: number;
  present: number; late: number; absent: number; paidLeave: number; unpaidLeave: number;
  off: number; holiday: number; offDayWorked: number;
  lateCount: number; overtimeMin: number; workedMin: number;
  days: string[]; // P L H A V U O D(holiday) "" per day
};

export async function monthSummary(diagnosticId: string, month: string, opts: { branchId?: string; staffId?: string } = {}) {
  const dim = daysInMonth(month);
  const from = month + "-01";
  const to = `${month}-${String(dim).padStart(2, "0")}`;
  const today = dhakaDate();
  const staff = await prisma.diagnosticStaff.findMany({
    where: { diagnosticId, ...(opts.branchId ? { branchId: opts.branchId } : {}), ...(opts.staffId ? { id: opts.staffId } : {}) },
  });
  const ids = staff.map((s) => s.id);
  const [users, profiles, recs, rosters, leaves, types, holidays, policies] = await Promise.all([
    prisma.user.findMany({ where: { id: { in: staff.map((s) => s.userId) } }, select: { id: true, name: true } }),
    prisma.diagnosticStaffProfile.findMany({ where: { staffId: { in: ids } } }),
    prisma.diagnosticAttendance.findMany({ where: { diagnosticId, staffId: { in: ids }, date: { gte: from, lte: to } } }),
    prisma.diagnosticRoster.findMany({ where: { diagnosticId, staffId: { in: ids }, date: { gte: from, lte: to } } }),
    prisma.diagnosticLeave.findMany({ where: { diagnosticId, staffId: { in: ids }, status: "APPROVED", fromDate: { lte: to }, toDate: { gte: from } } }),
    prisma.diagnosticLeaveType.findMany({ where: { diagnosticId } }),
    prisma.diagnosticHoliday.findMany({ where: { diagnosticId, date: { gte: from, lte: to } } }),
    prisma.diagnosticHrPolicy.findMany({ where: { diagnosticId, effectiveFrom: { lte: to } }, orderBy: [{ effectiveFrom: "asc" }, { createdAt: "asc" }] }),
  ]);
  const uname = new Map(users.map((u) => [u.id, u.name || "Staff"]));
  const prof = new Map(profiles.map((p) => [p.staffId, p]));
  const paid = new Map(types.map((t) => [t.id, t.isPaid]));
  const hol = new Set(holidays.map((h) => h.date));
  const rec = new Map(recs.map((r) => [r.staffId + "|" + r.date, r]));
  const ros = new Map(rosters.map((r) => [r.staffId + "|" + r.date, r]));
  const lvBy = new Map<string, typeof leaves>();
  for (const l of leaves) lvBy.set(l.staffId, [...(lvBy.get(l.staffId) || []), l]);

  const rows: StaffMonth[] = [];
  for (const s of staff) {
    const p = prof.get(s.id);
    const r: StaffMonth = {
      staffId: s.id, name: uname.get(s.userId) || "Staff", role: s.role, branchId: s.branchId, isActive: s.isActive,
      daysInMonth: dim, scheduledDays: 0, employedDays: 0, present: 0, late: 0, absent: 0, paidLeave: 0, unpaidLeave: 0,
      off: 0, holiday: 0, offDayWorked: 0, lateCount: 0, overtimeMin: 0, workedMin: 0, days: [],
    };
    let any = false;
    for (let i = 1; i <= dim; i++) {
      const date = `${month}-${String(i).padStart(2, "0")}`;
      if ((p?.joinDate && date < p.joinDate) || (p?.exitDate && date > p.exitDate)) { r.days.push(""); continue; }
      r.employedDays++;
      const pol = policyFrom(policies as any, { date, branchId: s.branchId, role: s.role, staffId: s.id });
      const isHol = hol.has(date);
      const rosterRow = ros.get(s.id + "|" + date);
      const isOff = rosterRow ? rosterRow.isOff : pol.week.offDays.includes(weekday(date));
      if (!isHol && !isOff) r.scheduledDays++;
      const a = rec.get(s.id + "|" + date);
      const lv = (lvBy.get(s.id) || []).find((l) => l.fromDate <= date && l.toDate >= date);
      let code = "";
      if (a && ["PRESENT", "LATE", "HALF"].includes(a.status)) {
        any = true;
        if (a.status === "HALF") { r.present += 0.5; r.absent += 0.5; code = "H"; }
        else { r.present += 1; code = a.status === "LATE" ? "L" : "P"; }
        if (a.status === "LATE") { r.late++; }
        if (a.lateMin > 0) r.lateCount++;
        r.overtimeMin += a.overtimeMin; r.workedMin += a.workedMin;
        if (isHol || isOff) r.offDayWorked++;
      } else if (a && a.status === "ABSENT") { any = true; r.absent++; code = "A"; }
      else if (a && a.status === "LEAVE") { any = true; r.paidLeave++; code = "V"; }
      else if (lv) {
        any = true;
        const d = Number(lv.days) < 1 && lv.fromDate === lv.toDate ? Number(lv.days) : 1;
        if (paid.get(lv.leaveTypeId) === false) { r.unpaidLeave += d; code = "U"; } else { r.paidLeave += d; code = "V"; }
        if (d < 1) r.absent += 1 - d;
      } else if (isHol || (a && a.status === "HOLIDAY")) { r.holiday++; code = "D"; }
      else if (isOff || (a && a.status === "OFF")) { r.off++; code = "O"; }
      else if (date < today) { r.absent++; code = "A"; }
      r.days.push(code);
    }
    if (!s.isActive && !any) continue;
    rows.push(r);
  }
  rows.sort((a, b) => a.name.localeCompare(b.name));
  return { month, rows };
}
