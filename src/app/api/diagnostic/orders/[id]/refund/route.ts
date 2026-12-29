import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { writeAudit } from "@/lib/diagnostic/audit";

const schema = z.object({
  amount: z.coerce.number().positive(),
  method: z.enum(["CASH", "BKASH", "NAGAD", "CARD", "BANK", "OTHER"]).default("CASH"),
  reason: z.string().trim().min(3, "Enter a reason").max(200),
});
const r2 = (x: number) => Math.round(x * 100) / 100;

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const c: any = await diagCtx(true); // owner-only
  if (c.error) return c.error;
  const { id } = await params;
  const p = schema.safeParse(await req.json().catch(() => ({})));
  if (!p.success) return NextResponse.json({ message: p.error.issues[0]?.message || "Invalid data" }, { status: 400 });
  const d = p.data;
  try {
    await prisma.$transaction(async (tx) => {
      const o = await tx.diagnosticOrder.findFirst({ where: { id, diagnosticId: c.diagnostic.id } });
      if (!o) throw new Error("NOT_FOUND");
      const pays = await tx.diagnosticOrderPayment.findMany({ where: { orderId: id }, select: { amount: true, isRefund: true } });
      const paidSoFar = Math.round(pays.reduce((s: number, p: any) => s + (p.isRefund ? -Math.abs(Number(p.amount)) : Math.abs(Number(p.amount))), 0) * 100) / 100;
      const paid = Math.max(0, paidSoFar);
      if (d.amount > paid) throw new Error("TOO_MUCH");
      const newPaid = r2(paid - d.amount);
      const cancelled = o.status === "CANCELLED";
      const newDue = cancelled ? 0 : Math.max(0, r2(Number(o.total) - newPaid));
      const payStatus = cancelled ? o.payStatus : newDue <= 0 ? "PAID" : newPaid > 0 ? "PARTIAL" : "UNPAID";
      await tx.diagnosticOrderPayment.create({
        data: { orderId: id, amount: d.amount, method: d.method, isRefund: true, note: d.reason, receivedById: c.user.id },
      });
      await tx.diagnosticOrder.update({ where: { id }, data: { paid: newPaid, due: newDue, payStatus: payStatus as any } });
      await writeAudit(tx, {
        diagnosticId: c.diagnostic.id, entity: "ORDER", entityId: id, entityLabel: o.orderNo, action: "REFUND", user: c.user,
        changes: [{ field: "refund", from: paid, to: newPaid }, { field: "reason", from: "", to: d.reason }],
      } as any);
    });
    return NextResponse.json({ success: true });
  } catch (e: any) {
    const map: Record<string, string> = { NOT_FOUND: "Order not found", TOO_MUCH: "Refund amount joma-ta-ka er beshi hote pare na" };
    if (map[e?.message]) return NextResponse.json({ message: map[e.message] }, { status: 400 });
    console.error("Refund error:", e);
    return NextResponse.json({ message: "Refund save hoyni" }, { status: 500 });
  }
}
