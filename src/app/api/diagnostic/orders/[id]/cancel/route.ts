import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { writeAudit } from "@/lib/diagnostic/audit";

const schema = z.object({
  reason: z.string().trim().min(3, "Enter a reason").max(200),
  method: z.enum(["CASH", "BKASH", "NAGAD", "CARD", "BANK", "OTHER"]).default("CASH"),
});

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const c: any = await diagCtx(true); // owner-only
  if (c.error) return c.error;
  const { id } = await params;
  const p = schema.safeParse(await req.json().catch(() => ({})));
  if (!p.success) return NextResponse.json({ message: p.error.issues[0]?.message || "Invalid data" }, { status: 400 });
  const d = p.data;
  try {
    await prisma.$transaction(async (tx) => {
      const o: any = await tx.diagnosticOrder.findFirst({
        where: { id, diagnosticId: c.diagnostic.id },
        include: { items: { select: { status: true } }, commissions: { select: { id: true, status: true } } },
      });
      if (!o) throw new Error("NOT_FOUND");
      if (o.status === "CANCELLED") throw new Error("ALREADY");
      if (o.items.some((i: any) => i.status === "VERIFIED" || i.status === "APPROVED")) throw new Error("REPORTED");
      const ids = o.commissions.map((x: any) => x.id);
      if (o.commissions.some((x: any) => x.status === "PAID")) throw new Error("COMM_PAID");
      if (ids.length && (await tx.diagnosticCommissionAlloc.count({ where: { commissionId: { in: ids } } })) > 0) throw new Error("COMM_PAID");

      const pays = await tx.diagnosticOrderPayment.findMany({ where: { orderId: id }, select: { amount: true, isRefund: true } });
      const paidSoFar = Math.round(pays.reduce((s: number, p: any) => s + (p.isRefund ? -Math.abs(Number(p.amount)) : Math.abs(Number(p.amount))), 0) * 100) / 100;
      const paid = Math.max(0, paidSoFar);
      if (paid > 0)
        await tx.diagnosticOrderPayment.create({
          data: { orderId: id, amount: paid, method: d.method, isRefund: true, note: "Cancel: " + d.reason, receivedById: c.user.id },
        });
      if (ids.length) await tx.diagnosticCommission.deleteMany({ where: { orderId: id } });
      await tx.diagnosticOrder.update({ where: { id }, data: { status: "CANCELLED" as any, paid: 0, due: 0, payStatus: "UNPAID" as any } });
      await writeAudit(tx, {
        diagnosticId: c.diagnostic.id, entity: "ORDER", entityId: id, entityLabel: o.orderNo, action: "CANCEL", user: c.user,
        changes: [{ field: "status", from: o.status, to: "CANCELLED" }, { field: "refunded", from: 0, to: paid }, { field: "reason", from: "", to: d.reason }],
      } as any);
    });
    return NextResponse.json({ success: true });
  } catch (e: any) {
    const map: Record<string, string> = {
      NOT_FOUND: "Order not found",
      ALREADY: "Order age-i cancelled",
      REPORTED: "Report verify hoye geche, cancel kora jabe na",
      COMM_PAID: "Ei order-er commission ager-i dewa hoyeche, age commission adjust korun",
    };
    if (map[e?.message]) return NextResponse.json({ message: map[e.message] }, { status: 400 });
    console.error("Cancel error:", e);
    return NextResponse.json({ message: "Cancel hoyni" }, { status: 500 });
  }
}
