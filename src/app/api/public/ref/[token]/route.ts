import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { computePaid } from "@/lib/diagnostic/commissionPaid";

export const dynamic = "force-dynamic";
const n = (x: unknown) => Number(x ?? 0);
const r2 = (x: number) => Math.round(x * 100) / 100;
const dead = (s: unknown) => ["CANCELLED", "VOID", "VOIDED"].includes(String(s));
const HDR = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" };

export async function GET(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[A-Za-z0-9_-]{20,40}$/.test(token)) return NextResponse.json({ message: "Link thik nai" }, { status: 404, headers: HDR });
  const ref: any = await prisma.diagnosticReferrer.findUnique({ where: { portalToken: token }, include: { diagnostic: true } });
  if (!ref || !ref.isActive) return NextResponse.json({ message: "Link bondho ba thik nai" }, { status: 404, headers: HDR });
  const did = ref.diagnosticId as string;
  const days = Math.min(730, Math.max(7, Number(new URL(req.url).searchParams.get("days")) || 90));
  const since = Date.now() - days * 86400000;

  const [coms, pays, allocs]: any[] = await Promise.all([
    prisma.diagnosticCommission.findMany({
      where: { diagnosticId: did, referrerId: ref.id },
      include: { order: { select: { orderNo: true, createdAt: true, status: true, due: true, patient: { select: { name: true } }, items: { select: { testName: true, status: true } } } } },
    }),
    prisma.diagnosticCommissionPayout.findMany({ where: { diagnosticId: did, referrerId: ref.id, voidedAt: null }, orderBy: { paidAt: "desc" } }),
    prisma.diagnosticCommissionAlloc.findMany({ where: { diagnosticId: did, referrerId: ref.id } }),
  ]);
  const t = (x: any) => new Date(x.order?.createdAt ?? x.createdAt).getTime();
  const live = coms.filter((x: any) => !dead(x.order?.status)).sort((a: any, b: any) => t(a) - t(b));
  const fifo: any = computePaid(
    live.map((x: any) => ({ id: x.id, amount: n(x.amount), t: t(x) })),
    pays.map((p: any) => ({ id: p.id, amount: n(p.amount) })),
    allocs.map((a: any) => ({ payoutId: a.payoutId, commissionId: a.commissionId, amount: n(a.amount) })),
  );
  const earned = r2(live.reduce((s: number, x: any) => s + n(x.amount), 0));
  const paid = r2(pays.reduce((s: number, p: any) => s + n(p.amount), 0));

  const rows = live
    .filter((x: any) => t(x) >= since)
    .reverse()
    .slice(0, 200)
    .map((x: any) => {
      const items = x.order?.items || [];
      const done = items.filter((i: any) => i.status === "VERIFIED" || i.status === "APPROVED").length;
      const pd = r2(Math.min(n(x.amount), n(fifo.get(x.id))));
      return {
        id: x.id, date: x.order?.createdAt, orderNo: x.order?.orderNo, patient: x.order?.patient?.name || "",
        tests: items.map((i: any) => i.testName).join(", "),
        report: items.length && done === items.length ? "READY" : done > 0 ? "PARTIAL" : "PENDING",
        role: x.role, amount: n(x.amount), paid: pd, hold: n(x.order?.due) > 0,
      };
    });
  return NextResponse.json({
    success: true,
    referrer: { name: ref.name, type: ref.type, specialty: ref.specialty },
    center: ref.diagnostic?.name || "",
    days,
    totals: { orders: rows.length, earned, paid, balance: r2(earned - paid) },
    rows,
    payouts: pays.slice(0, 10).map((p: any) => ({ amount: n(p.amount), paidAt: p.paidAt })),
  }, { headers: HDR });
}
