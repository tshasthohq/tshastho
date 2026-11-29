import { prisma } from "@/lib/prisma";
import { resolvePolicy, daysInMonth } from "@/lib/diagnostic/hr";

const n = (v: any) => Number(v || 0);
const avg = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
const cap = (x: number) => Math.max(0, Math.min(100, x));

export async function monthKpi(diagnosticId: string, month: string, branchId?: string) {
  const dim = daysInMonth(month);
  const start = new Date(`${month}-01T00:00:00+06:00`);
  const end = new Date(`${month}-${String(dim).padStart(2, "0")}T00:00:00+06:00`);
  end.setUTCDate(end.getUTCDate() + 1);
  const rng = { gte: start, lt: end };
  const oD = { order: { diagnosticId } };

  const [pol, staff, orders, pays, audits, samples, results, verified, amends] = await Promise.all([
    resolvePolicy(diagnosticId, { date: `${month}-${String(dim).padStart(2, "0")}` }),
    prisma.diagnosticStaff.findMany({ where: { diagnosticId, ...(branchId ? { branchId } : {}) } }),
    prisma.diagnosticOrder.findMany({ where: { diagnosticId, createdAt: rng, createdById: { not: null }, status: { not: "CANCELLED" } }, select: { createdById: true, total: true } }),
    prisma.diagnosticOrderPayment.findMany({ where: { order: { diagnosticId }, createdAt: rng, receivedById: { not: null } }, select: { receivedById: true, amount: true, isRefund: true } }),
    prisma.diagnosticAuditLog.findMany({
      where: { diagnosticId, createdAt: rng, userId: { not: null }, OR: [{ entity: { startsWith: "ORDER", mode: "insensitive" }, action: "UPDATE" }, { reason: { startsWith: "Critical value informed" } }] },
      select: { userId: true, entity: true, action: true, reason: true },
    }),
    prisma.diagnosticOrderItem.findMany({ where: { ...oD, sampleCollectedAt: rng, sampleCollectedBy: { not: null } }, select: { sampleCollectedBy: true } }),
    prisma.diagnosticOrderItem.findMany({ where: { ...oD, resultEnteredAt: rng, resultEnteredBy: { not: null } }, select: { resultEnteredBy: true, resultEnteredAt: true, sampleCollectedAt: true } }),
    prisma.diagnosticOrderItem.findMany({ where: { ...oD, verifiedAt: rng, verifiedBy: { not: null } }, select: { verifiedBy: true, verifiedAt: true, resultEnteredAt: true, promisedAt: true } }),
    prisma.diagnosticReportVersion.findMany({ where: { item: oD, createdAt: rng, version: { gte: 2 }, createdBy: { not: null } }, select: { createdBy: true } }),
  ]);
  const users = await prisma.user.findMany({ where: { id: { in: staff.map((s) => s.userId) } }, select: { id: true, name: true } });
  const un = new Map(users.map((u) => [u.id, u.name || "Staff"]));
  const K = pol.kpi;

  const rows = staff.map((s) => {
    const u = s.userId;
    const myOrders = orders.filter((o) => o.createdById === u);
    const myPays = pays.filter((p) => p.receivedById === u);
    const collection = myPays.reduce((a, p) => a + (p.isRefund ? -n(p.amount) : n(p.amount)), 0);
    const edits = audits.filter((a) => a.userId === u && a.action === "UPDATE" && !String(a.reason || "").startsWith("Critical value informed")).length;
    const critical = audits.filter((a) => a.userId === u && String(a.reason || "").startsWith("Critical value informed")).length;
    const mySamples = samples.filter((i) => i.sampleCollectedBy === u).length;
    const myRes = results.filter((i) => i.resultEnteredBy === u);
    const tatEntry = avg(myRes.filter((i) => i.sampleCollectedAt && i.resultEnteredAt).map((i) => (i.resultEnteredAt!.getTime() - i.sampleCollectedAt!.getTime()) / 60000));
    const myVer = verified.filter((i) => i.verifiedBy === u);
    const tatVerify = avg(myVer.filter((i) => i.resultEnteredAt && i.verifiedAt).map((i) => (i.verifiedAt!.getTime() - i.resultEnteredAt!.getTime()) / 60000));
    const withPromise = myVer.filter((i) => i.promisedAt);
    const onTime = withPromise.length ? (withPromise.filter((i) => i.verifiedAt! <= i.promisedAt!).length / withPromise.length) * 100 : null;
    const myAmends = amends.filter((a) => a.createdBy === u).length;
    const editRate = myOrders.length ? (edits / myOrders.length) * 100 : 0;
    const amendRate = myVer.length ? (myAmends / myVer.length) * 100 : 0;

    const comp: Record<string, number> = {};
    if (myOrders.length) { comp.orders = cap((myOrders.length / K.targetOrders) * 100); comp.editQuality = editRate <= K.maxEditRatePct ? 100 : cap(100 - (editRate - K.maxEditRatePct) * 5); }
    if (mySamples) comp.samples = cap((mySamples / K.targetSamples) * 100);
    if (myRes.length) { comp.results = cap((myRes.length / K.targetResults) * 100); if (tatEntry) comp.entrySpeed = tatEntry <= K.goodTatEntryMin ? 100 : cap(100 - ((tatEntry - K.goodTatEntryMin) / K.goodTatEntryMin) * 100); }
    if (myVer.length) {
      comp.verified = cap((myVer.length / K.targetVerified) * 100);
      if (tatVerify) comp.verifySpeed = tatVerify <= K.goodTatVerifyMin ? 100 : cap(100 - ((tatVerify - K.goodTatVerifyMin) / K.goodTatVerifyMin) * 100);
      comp.amendQuality = amendRate <= K.maxAmendRatePct ? 100 : cap(100 - (amendRate - K.maxAmendRatePct) * 5);
    }
    const vals = Object.values(comp);
    return {
      staffId: s.id, userId: u, name: un.get(u) || "Staff", role: s.role, branchId: s.branchId,
      orders: myOrders.length, orderValue: Math.round(myOrders.reduce((a, o) => a + n(o.total), 0)), collection: Math.round(collection),
      edits, editRate: Math.round(editRate * 10) / 10,
      samples: mySamples, results: myRes.length, tatEntryMin: Math.round(tatEntry),
      verified: myVer.length, tatVerifyMin: Math.round(tatVerify), onTimePct: onTime == null ? null : Math.round(onTime),
      critical, amends: myAmends, amendRate: Math.round(amendRate * 10) / 10,
      score: vals.length ? Math.round(avg(vals)) : null, components: comp,
    };
  });
  const active = rows.filter((r) => r.score !== null).sort((a, b) => (b.score! - a.score!) || (b.orders + b.results + b.verified + b.samples) - (a.orders + a.results + a.verified + a.samples));
  const idle = rows.filter((r) => r.score === null).sort((a, b) => a.name.localeCompare(b.name));
  return { month, targets: K, rows: [...active, ...idle] };
}
