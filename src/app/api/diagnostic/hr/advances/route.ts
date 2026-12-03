import { advCtx, advScope } from "@/lib/diagnostic/advAccess";
import { pinGate } from "@/lib/diagnostic/security";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { writeAudit } from "@/lib/diagnostic/audit";
import { resolvePolicy, dhakaDate } from "@/lib/diagnostic/hr";

const n = (v: any) => Number(v || 0);

export async function GET(req: Request) {
  const ac = await advCtx();
  if (ac.err) return ac.err;
  const c: any = ac.c;
  const status = new URL(req.url).searchParams.get("status") || undefined;
  const rows = await prisma.diagnosticStaffAdvance.findMany({
    where: { diagnosticId: c.diagnostic.id, ...(status ? { status } : {}) }, orderBy: { createdAt: "desc" }, take: 200,
  });
  const staff = await prisma.diagnosticStaff.findMany({ where: { id: { in: rows.map((r) => r.staffId) } } });
  const users = await prisma.user.findMany({ where: { id: { in: staff.map((s) => s.userId) } }, select: { id: true, name: true } });
  const un = new Map(users.map((u) => [u.id, u.name]));
  const sn = new Map(staff.map((s) => [s.id, un.get(s.userId) || "Staff"]));
  return NextResponse.json(rows.filter((r) => !ac.mgr || staff.find((x) => x.id === r.staffId)?.branchId === ac.mgr.branchId).map((r) => ({ ...r, staffName: sn.get(r.staffId), remaining: n(r.amount) - n(r.recovered) })));
}

const Body = z.object({
  staffId: z.string().min(1),
  kind: z.enum(["ADVANCE", "LOAN"]).default("ADVANCE"),
  amount: z.coerce.number().positive(),
  installment: z.coerce.number().positive(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  method: z.enum(["CASH", "BKASH", "BANK"]).default("CASH"),
  reason: z.string().trim().max(200).optional(),
});

export async function POST(req: Request) {
  const ac = await advCtx();
  if (ac.err) return ac.err;
  const c: any = ac.c;
  { const pg = await pinGate(c, req); if (pg) return pg; }
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ message: "Invalid data" }, { status: 400 });
  const d = p.data;
  if (d.installment > d.amount) return NextResponse.json({ message: "Installment amount-er beshi hote pare na" }, { status: 400 });
  const did = c.diagnostic.id;
  const staff = await prisma.diagnosticStaff.findFirst({ where: { id: d.staffId, diagnosticId: did } });
  if (!staff) return NextResponse.json({ message: "Staff pawa jayni" }, { status: 404 });
  if (ac.mgr && (staff.id === ac.mgr.id || !(await advScope(ac.mgr, did, staff.id))))
    return NextResponse.json({ message: "Shudhu nijer branch-er onno staff-ke advance dite paren" }, { status: 403 });
  if (ac.mgr) {
    const mpol: any = await resolvePolicy(did, { date: dhakaDate(), branchId: ac.mgr.branchId || null });
    const lim = n(mpol?.approval?.advanceMgrMax);
    if (lim > 0 && d.amount > lim)
      return NextResponse.json({ message: "Manager sorbocho " + lim + " taka porjonto advance dite pare. Eta owner-ke dite hobe" }, { status: 403 });
  }
  const user = await prisma.user.findUnique({ where: { id: staff.userId }, select: { name: true } });
  const row = await prisma.$transaction(async (tx) => {
    const exp = await tx.diagnosticExpense.create({
      data: { diagnosticId: did, date: new Date(d.date + "T12:00:00+06:00"), category: "Staff Advance", amount: d.amount, method: d.method, note: `${d.kind} - ${user?.name || "Staff"}${d.reason ? ": " + d.reason : ""}`, createdBy: c.user.id },
    });
    return tx.diagnosticStaffAdvance.create({
      data: { diagnosticId: did, staffId: d.staffId, kind: d.kind, amount: d.amount, installment: d.installment, date: d.date, method: d.method, reason: d.reason, expenseId: exp.id, createdBy: c.user.id },
    });
  });
  await writeAudit(prisma, {
    diagnosticId: did, entity: "STAFF_ADVANCE", entityId: row.id, entityLabel: `${d.kind} ${user?.name || ""} ৳${d.amount}`,
    action: "CREATE", user: c.user, reason: d.reason,
  } as any);
  return NextResponse.json(row);
}
