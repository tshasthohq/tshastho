import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";

export async function GET(req: Request) {
  const c: any = await diagCtx(false, "payments.take");
  if (c.error) return c.error;
  const did = c.diagnostic.id as string;
  const status = new URL(req.url).searchParams.get("status") || "PENDING";
  const rows = await prisma.diagnosticOnlinePayment.findMany({
    where: { diagnosticId: did, ...(status === "ALL" ? {} : { status }) },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  const orders = await prisma.diagnosticOrder.findMany({
    where: { id: { in: rows.map((r) => r.orderId) } },
    select: { id: true, orderNo: true, total: true, paid: true, due: true, branchId: true, patient: { select: { name: true, phone: true } } },
  });
  const om = new Map(orders.map((o) => [o.id, o]));
  const bid = c.staff?.branchId || null;
  const out = rows
    .map((r) => ({ r, o: om.get(r.orderId) }))
    .filter((x) => !bid || !x.o?.branchId || x.o.branchId === bid)
    .map(({ r, o }) => ({
      id: r.id, provider: r.provider, amount: Number(r.amount), trxId: r.trxId, senderNo: r.senderNo, status: r.status,
      rejectReason: r.rejectReason, createdAt: r.createdAt, verifiedAt: r.verifiedAt,
      orderNo: o?.orderNo || "-", due: Number(o?.due || 0), total: Number(o?.total || 0),
      patientName: o?.patient?.name || "-", patientPhone: o?.patient?.phone || r.patientPhone,
    }));
  return NextResponse.json({ rows: out });
}
