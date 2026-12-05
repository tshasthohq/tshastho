import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const c: any = await diagCtx(false, "orders.view");
  if (c.error) return c.error;
  const { id } = await params;
  const did = c.diagnostic.id as string;
  const patient = await prisma.diagnosticPatient.findFirst({
    where: { id, diagnosticId: did },
    select: { id: true, patientNo: true, name: true, phone: true, age: true, ageUnit: true, gender: true, address: true, createdAt: true },
  });
  if (!patient) return NextResponse.json({ message: "Patient paoa jayni" }, { status: 404 });
  const orders: any[] = await prisma.diagnosticOrder.findMany({
    where: { patientId: id, diagnosticId: did },
    orderBy: { createdAt: "desc" },
    take: 200,
    select: {
      id: true, orderNo: true, status: true, total: true, paid: true, due: true, createdAt: true,
      items: { select: { testCode: true, testName: true, status: true, verifiedAt: true } },
      payments: { select: { amount: true, method: true, isRefund: true, note: true, createdAt: true } },
    },
  });
  const ev: any[] = [];
  let billed = 0, paid = 0, due = 0;
  for (const o of orders) {
    const dead = o.status === "CANCELLED";
    if (!dead) { billed += Number(o.total); paid += Number(o.paid); due += Number(o.due); }
    ev.push({ at: o.createdAt, type: dead ? "CANCEL" : "ORDER", title: `${o.orderNo}${dead ? " (cancelled)" : ""}`, sub: o.items.map((i: any) => i.testName).join(", "), amount: Number(o.total), orderId: o.id });
    for (const p of o.payments)
      ev.push({ at: p.createdAt, type: p.isRefund ? "REFUND" : "PAYMENT", title: `${p.isRefund ? "Refund" : "Payment"} · ${p.method}`, sub: p.note || o.orderNo, amount: Number(p.amount), orderId: o.id });
    for (const i of o.items)
      if (i.verifiedAt) ev.push({ at: i.verifiedAt, type: "REPORT", title: `Report ready · ${i.testCode}`, sub: i.testName, orderId: o.id });
  }
  ev.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());
  return NextResponse.json({ success: true, patient, summary: { orders: orders.length, billed, paid, due }, events: ev });
}
