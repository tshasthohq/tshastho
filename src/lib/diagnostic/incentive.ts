import { prisma } from "@/lib/prisma";
import { monthKpi } from "@/lib/diagnostic/kpi";
import { daysInMonth } from "@/lib/diagnostic/hr";

const n = (v: any) => Number(v || 0);
const r2 = (x: number) => Math.round(x * 100) / 100;

function metricValue(r: any, m: string): number | null {
  switch (m) {
    case "ORDERS": return r.orders;
    case "ORDER_VALUE": return r.orderValue;
    case "COLLECTION": return r.collection;
    case "SAMPLES": return r.samples;
    case "RESULTS": return r.results;
    case "VERIFIED": return r.verified;
    case "CRITICAL": return r.critical;
    case "SCORE": return r.score;
  }
  return null;
}

export async function computeIncentives(diagnosticId: string, month: string) {
  const end = `${month}-${String(daysInMonth(month)).padStart(2, "0")}`;
  const [kpi, rules] = await Promise.all([
    monthKpi(diagnosticId, month),
    prisma.diagnosticIncentiveRule.findMany({ where: { diagnosticId, isActive: true, effectiveFrom: { lte: end } } }),
  ]);
  const items: { staffId: string; name: string; role: string; ruleId: string; ruleName: string; metric: string; value: number; amount: number }[] = [];
  for (const row of kpi.rows) {
    for (const rule of rules) {
      if (rule.scopeStaffId && rule.scopeStaffId !== row.staffId) continue;
      if (rule.scopeRole && rule.scopeRole !== row.role) continue;
      if (rule.minScore != null && (row.score == null || row.score < rule.minScore)) continue;
      const v = metricValue(row, rule.metric);
      if (v == null || v <= 0) continue;
      const amt = n(rule.amount), th = n(rule.threshold);
      let pay = 0;
      if (rule.mode === "PER_UNIT") pay = Math.max(0, v - th) * amt;
      else if (rule.mode === "PERCENT") pay = (Math.max(0, v - th) * amt) / 100;
      else if (rule.mode === "FLAT_IF") pay = v >= th ? amt : 0;
      else if (rule.mode === "SLAB") {
        const slabs = ((rule.slabs as any[]) || []).map((s) => ({ min: n(s.min), amount: n(s.amount) })).sort((a, b) => a.min - b.min);
        for (const s of slabs) if (v >= s.min) pay = s.amount;
      }
      if (rule.capAmount != null) pay = Math.min(pay, n(rule.capAmount));
      pay = r2(pay);
      if (pay > 0) items.push({ staffId: row.staffId, name: row.name, role: row.role, ruleId: rule.id, ruleName: rule.name, metric: rule.metric, value: v, amount: pay });
    }
  }
  const byStaff = new Map<string, number>();
  for (const i of items) byStaff.set(i.staffId, r2((byStaff.get(i.staffId) || 0) + i.amount));
  return { items, byStaff: [...byStaff.entries()].map(([staffId, total]) => ({ staffId, total, name: items.find((i) => i.staffId === staffId)!.name })), total: r2(items.reduce((a, i) => a + i.amount, 0)) };
}
