import { prisma } from "@/lib/prisma";
import { monthSummary, policyFrom } from "@/lib/diagnostic/attendanceSummary";
import { daysInMonth } from "@/lib/diagnostic/hr";

const n = (v: any) => Number(v || 0);
const r2 = (x: number) => Math.round(x * 100) / 100;

export async function computePayroll(diagnosticId: string, month: string) {
  const dim = daysInMonth(month);
  const end = `${month}-${String(dim).padStart(2, "0")}`;
  const [{ rows }, structs, adjs, advs, policies] = await Promise.all([
    monthSummary(diagnosticId, month),
    prisma.diagnosticSalaryStructure.findMany({ where: { diagnosticId, effectiveFrom: { lte: end } }, orderBy: [{ effectiveFrom: "asc" }, { createdAt: "asc" }] }),
    prisma.diagnosticStaffAdjustment.findMany({ where: { diagnosticId, month, voidedAt: null } }),
    prisma.diagnosticStaffAdvance.findMany({ where: { diagnosticId, status: "ACTIVE", date: { lte: end } } }),
    prisma.diagnosticHrPolicy.findMany({ where: { diagnosticId, effectiveFrom: { lte: end } }, orderBy: [{ effectiveFrom: "asc" }, { createdAt: "asc" }] }),
  ]);
  const st = new Map<string, any>();
  for (const s of structs) st.set(s.staffId, s); // last (latest effective) wins

  const lines: any[] = [];
  for (const r of rows) {
    if (r.employedDays === 0) continue;
    const s = st.get(r.staffId);
    const pol = policyFrom(policies as any, { date: end, branchId: r.branchId, role: r.role, staffId: r.staffId });
    const pr = pol.payroll, ot = pol.overtime;
    const flags: string[] = [];
    const L = {
      runId: "", diagnosticId, staffId: r.staffId, branchId: r.branchId, salaryType: s?.salaryType || "NONE",
      workingDays: r.scheduledDays, presentDays: r.present, paidLeaveDays: r.paidLeave, unpaidLeaveDays: r.unpaidLeave,
      absentDays: r.absent, lateCount: r.lateCount, overtimeMin: r.overtimeMin,
      grossEarned: 0, overtimePay: 0, bonus: 0, incentive: 0, absentDeduct: 0, lateDeduct: 0, advanceDeduct: 0, otherDeduct: 0,
      netPay: 0, paidAmount: 0, adjustNote: null as string | null, snapshot: null as any,
    };
    if (!s) flags.push("NO_SALARY_STRUCTURE");
    else {
      const basisDays = pr.daysBasis === "FIXED" ? pr.fixedDays || 30 : dim;
      const gross = n(s.basic) + n(s.houseRent) + n(s.medical) + n(s.conveyance) + n(s.otherAllow);
      const otHours = r.overtimeMin / 60;
      switch (s.salaryType) {
        case "MONTHLY":
        case "HYBRID": {
          const perDay = gross / basisDays;
          L.grossEarned = gross * (r.employedDays / dim);
          if (pr.absentDeduct) L.absentDeduct = perDay * r.absent;
          L.absentDeduct += perDay * r.unpaidLeave;
          if (pr.lateDeductEvery > 0) L.lateDeduct = Math.floor(r.lateCount / pr.lateDeductEvery) * perDay;
          if (ot.enabled) L.overtimePay = (n(s.basic) / 208) * ot.multiplier * otHours;
          break;
        }
        case "DAILY":
          L.grossEarned = n(s.dailyRate) * (r.present + r.paidLeave);
          if (ot.enabled) L.overtimePay = (n(s.dailyRate) / 8) * ot.multiplier * otHours;
          break;
        case "HOURLY":
          L.grossEarned = n(s.hourlyRate) * (r.workedMin / 60);
          if (ot.enabled) L.overtimePay = n(s.hourlyRate) * Math.max(0, ot.multiplier - 1) * otHours;
          break;
        case "PER_SHIFT":
          L.grossEarned = n(s.shiftRate) * r.present;
          if (ot.enabled) L.overtimePay = (n(s.shiftRate) / 8) * ot.multiplier * otHours;
          break;
        case "COMMISSION":
          L.grossEarned = 0;
          break;
      }
    }
    for (const a of adjs.filter((x) => x.staffId === r.staffId)) {
      if (a.type === "BONUS" || a.type === "FESTIVAL") L.bonus += n(a.amount);
      else if (a.type === "INCENTIVE") L.incentive += n(a.amount);
      else if (a.type === "DEDUCTION") L.otherDeduct += n(a.amount);
    }
    const pre = L.grossEarned + L.overtimePay + L.bonus + L.incentive - L.absentDeduct - L.lateDeduct - L.otherDeduct;
    let room = Math.max(0, pre);
    const plan: { advanceId: string; amount: number }[] = [];
    for (const a of advs.filter((x) => x.staffId === r.staffId)) {
      const remaining = n(a.amount) - n(a.recovered);
      const amt = r2(Math.min(n(a.installment), remaining, room));
      if (amt > 0) { plan.push({ advanceId: a.id, amount: amt }); room -= amt; L.advanceDeduct += amt; }
    }
    L.netPay = Math.max(0, pre - L.advanceDeduct);
    for (const k of ["grossEarned", "overtimePay", "bonus", "incentive", "absentDeduct", "lateDeduct", "advanceDeduct", "otherDeduct", "netPay"] as const) (L as any)[k] = r2((L as any)[k]);
    L.snapshot = {
      flags, advancePlan: plan, employedDays: r.employedDays, daysInMonth: dim, offDayWorked: r.offDayWorked,
      structure: s ? { effectiveFrom: s.effectiveFrom, type: s.salaryType, basic: n(s.basic), houseRent: n(s.houseRent), medical: n(s.medical), conveyance: n(s.conveyance), otherAllow: n(s.otherAllow), dailyRate: n(s.dailyRate), hourlyRate: n(s.hourlyRate), shiftRate: n(s.shiftRate) } : null,
      rules: { payroll: pr, overtime: ot },
    };
    lines.push(L);
  }
  const totalGross = r2(lines.reduce((a, l) => a + l.grossEarned + l.overtimePay + l.bonus + l.incentive, 0));
  const totalDeduct = r2(lines.reduce((a, l) => a + l.absentDeduct + l.lateDeduct + l.advanceDeduct + l.otherDeduct, 0));
  const totalNet = r2(lines.reduce((a, l) => a + l.netPay, 0));
  return { lines, totalGross, totalDeduct, totalNet };
}
