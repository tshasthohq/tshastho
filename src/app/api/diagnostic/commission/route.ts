import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { writeAudit } from "@/lib/diagnostic/audit";
import { computePaid } from "@/lib/diagnostic/commissionPaid";

const n = (x: unknown) => Number(x ?? 0);
const r2 = (x: number) => Math.round(x * 100) / 100;
const dead = (s: unknown) => ["CANCELLED", "VOID", "VOIDED"].includes(String(s));

async function balanceOf(db: any, diagnosticId: string, referrerId: string) {
  const [coms, pays] = await Promise.all([
    db.diagnosticCommission.findMany({
      where: { diagnosticId, referrerId },
      select: { amount: true, order: { select: { status: true } } },
    }),
    db.diagnosticCommissionPayout.findMany({
      where: { diagnosticId, referrerId, voidedAt: null },
      select: { amount: true },
    }),
  ]);
  const earned = r2(coms.filter((x: any) => !dead(x.order?.status)).reduce((s: number, x: any) => s + n(x.amount), 0));
  const paid = r2(pays.reduce((s: number, x: any) => s + n(x.amount), 0));
  return { earned, paid, balance: r2(earned - paid) };
}

export async function GET(req: Request) {
  const c = await diagCtx(true);
  if (c.error) return c.error;
  const did = c.diagnostic.id;
  const sp = new URL(req.url).searchParams;
  const referrerId = sp.get("referrerId");

  if (referrerId) {
    const ref = await prisma.diagnosticReferrer.findFirst({ where: { id: referrerId, diagnosticId: did } });
    if (!ref) return NextResponse.json({ message: "Referrer not found" }, { status: 404 });
    const [coms, pays] = await Promise.all([
      prisma.diagnosticCommission.findMany({ where: { diagnosticId: did, referrerId }, include: { order: true } }),
      prisma.diagnosticCommissionPayout.findMany({ where: { diagnosticId: did, referrerId }, orderBy: { paidAt: "desc" } }),
    ]);
    const dt = (x: any) => new Date(x.order?.createdAt ?? x.createdAt).getTime();
    const live = coms.filter((x) => !dead((x.order as any)?.status)).sort((a, b) => dt(a) - dt(b));
    const earned = r2(live.reduce((s, x) => s + n(x.amount), 0));
    const paid = r2(pays.filter((p) => !p.voidedAt).reduce((s, p) => s + n(p.amount), 0));
    const allocs = await prisma.diagnosticCommissionAlloc.findMany({ where: { diagnosticId: did, referrerId } });
    const fifo = computePaid(
      live.map((x: any) => ({ id: x.id, amount: n(x.amount), t: dt(x) })),
      pays.filter((p: any) => !p.voidedAt).map((p: any) => ({ id: p.id, amount: n(p.amount) })),
      allocs.map((a: any) => ({ payoutId: a.payoutId, commissionId: a.commissionId, amount: n(a.amount) })),
    );
    const commissions = coms
      .map((x) => {
        const o: any = x.order;
        const cancelled = dead(o?.status);
        const pd = fifo.get(x.id) ?? 0;
        const amt = n(x.amount);
        return {
          id: x.id,
          orderNo: String(o?.orderNo ?? o?.invoiceNo ?? o?.number ?? x.orderId.slice(-6)),
          patient: String(o?.patientName ?? ""),
          date: new Date(o?.createdAt ?? x.createdAt).toISOString(),
          base: n(x.base),
          amount: amt,
          paid: pd,
          cancelled,
          status: cancelled ? "CANCELLED" : pd >= amt ? "PAID" : pd > 0 ? "PARTIAL" : "DUE",
        };
      })
      .sort((a, b) => +new Date(b.date) - +new Date(a.date));
    return NextResponse.json({
      success: true,
      referrer: { id: ref.id, name: ref.name, type: ref.type, phone: ref.phone },
      earned, paid, balance: r2(earned - paid), commissions,
      payouts: pays.map((p) => ({
        id: p.id, amount: n(p.amount), method: p.method, reference: p.reference, note: p.note,
        paidAt: p.paidAt.toISOString(), voidedAt: p.voidedAt?.toISOString() ?? null, voidReason: p.voidReason,
      })),
    });
  }

  const role = sp.get("role");
  const [refs, coms, pays] = await Promise.all([
    prisma.diagnosticReferrer.findMany({
      where: { diagnosticId: did, ...(role ? { type: role as any } : {}) },
      orderBy: { name: "asc" },
    }),
    prisma.diagnosticCommission.findMany({
      where: { diagnosticId: did },
      select: { referrerId: true, amount: true, order: { select: { status: true } } },
    }),
    prisma.diagnosticCommissionPayout.findMany({
      where: { diagnosticId: did, voidedAt: null },
      select: { referrerId: true, amount: true },
    }),
  ]);
  const E = new Map<string, number>(), C = new Map<string, number>(), P = new Map<string, number>();
  for (const x of coms) {
    if (dead((x.order as any)?.status)) continue;
    E.set(x.referrerId, (E.get(x.referrerId) ?? 0) + n(x.amount));
    C.set(x.referrerId, (C.get(x.referrerId) ?? 0) + 1);
  }
  for (const p of pays) P.set(p.referrerId, (P.get(p.referrerId) ?? 0) + n(p.amount));
  const rows = refs
    .map((r) => {
      const earned = r2(E.get(r.id) ?? 0), paid = r2(P.get(r.id) ?? 0);
      return { id: r.id, name: r.name, type: r.type, phone: r.phone, isActive: r.isActive, earned, paid, balance: r2(earned - paid), orders: C.get(r.id) ?? 0 };
    })
    .filter((r) => r.isActive || r.earned > 0 || r.paid > 0);
  return NextResponse.json({ success: true, rows });
}

const schema = z.object({
  referrerId: z.string().min(1),
  amount: z.coerce.number().positive().max(100000000),
  method: z.enum(["CASH", "BKASH", "NAGAD", "ROCKET", "BANK", "CHEQUE", "OTHER"]).default("CASH"),
  reference: z.string().trim().max(100).optional(),
  note: z.string().trim().max(300).optional(),
  paidAt: z.string().optional(),
  allowOverpay: z.boolean().optional(),
  allowHeld: z.boolean().optional(),
  allocations: z.array(z.object({ commissionId: z.string().min(1), amount: z.coerce.number().positive() })).max(500).optional(),
});

export async function POST(req: Request) {
  const c = await diagCtx(true);
  if (c.error) return c.error;
  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ message: "Provide a valid amount and method" }, { status: 400 });
  const d = parsed.data;
  const did = c.diagnostic.id;
  const when = d.paidAt && !isNaN(Date.parse(d.paidAt)) ? new Date(d.paidAt) : new Date();

  const out = await prisma.$transaction(async (tx) => {
    const ref = await tx.diagnosticReferrer.findFirst({ where: { id: d.referrerId, diagnosticId: did } });
    if (!ref) return { err: "Referrer not found", code: 404 };
    const b = await balanceOf(tx, did, ref.id);
    if (d.amount > b.balance && !d.allowOverpay) {
      return { err: `Balance ৳${b.balance} er beshi dewa jabe na`, code: 409 };
    }
    const allocIn = (d.allocations ?? []).filter((a: any) => a.amount > 0);
    if (allocIn.length) {
      const sum = r2(allocIn.reduce((s: number, a: any) => s + a.amount, 0));
      if (sum !== r2(d.amount)) return { err: `Order-wise total (৳${sum}) ar amount (৳${r2(d.amount)}) mile na`, code: 400 };
      const [cs, ps, al] = await Promise.all([
        tx.diagnosticCommission.findMany({ where: { diagnosticId: did, referrerId: ref.id }, include: { order: { select: { status: true, createdAt: true, due: true } } } }),
        tx.diagnosticCommissionPayout.findMany({ where: { diagnosticId: did, referrerId: ref.id, voidedAt: null }, select: { id: true, amount: true } }),
        tx.diagnosticCommissionAlloc.findMany({ where: { diagnosticId: did, referrerId: ref.id } }),
      ]);
      const liveC = cs.filter((x: any) => !dead(x.order?.status)).map((x: any) => ({ id: x.id as string, amount: n(x.amount), t: +new Date(x.order?.createdAt ?? x.createdAt), due: n(x.order?.due) }));
      const cur = computePaid(liveC, ps.map((p: any) => ({ id: p.id, amount: n(p.amount) })), al.map((a: any) => ({ payoutId: a.payoutId, commissionId: a.commissionId, amount: n(a.amount) })));
      const seen = new Set<string>();
      for (const a of allocIn) {
        const cm = liveC.find((x) => x.id === a.commissionId);
        if (!cm || seen.has(a.commissionId)) return { err: "Order commission paoa jayni ba duplicate", code: 400 };
        if (cm.due > 0 && !d.allowHeld) return { err: `Order-e patient-er ৳${cm.due} baki, commission hold. Confirm kore abar dao`, code: 423 };
        seen.add(a.commissionId);
        const due = r2(cm.amount - (cur.get(cm.id) ?? 0));
        if (a.amount > due + 0.001) return { err: `Ekta order-er commission due ৳${due}, tar beshi deya jabe na`, code: 409 };
      }
    }
    const payout = await tx.diagnosticCommissionPayout.create({
      data: {
        diagnosticId: did, referrerId: ref.id, amount: d.amount, method: d.method,
        reference: d.reference || null, note: d.note || null, paidAt: when,
        createdBy: String((c.user as any).id ?? ""),
      },
    });
    await writeAudit(tx, {
      diagnosticId: did, entity: "COMMISSION_PAYOUT", entityId: payout.id,
      entityLabel: `${ref.type}: ${ref.name} · ৳${d.amount} (${d.method})`, action: "CREATE", user: c.user,
    });
    if (allocIn.length) await tx.diagnosticCommissionAlloc.createMany({ data: allocIn.map((a: any) => ({ diagnosticId: did, referrerId: ref.id, payoutId: payout.id, commissionId: a.commissionId, amount: a.amount })) });
    return { payout };
  });
  if ("err" in out) return NextResponse.json({ message: out.err }, { status: out.code });
  return NextResponse.json({ success: true, payout: out.payout }, { status: 201 });
}
