import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { writeAudit } from "@/lib/diagnostic/audit";

const r2 = (x: number) => Math.round(x * 100) / 100;
const schema = z.object({
  amount: z.coerce.number().positive(),
  method: z.enum(["CASH", "BKASH", "NAGAD", "CARD", "BANK", "OTHER"]).default("BANK"),
  reference: z.string().trim().max(80).optional(),
  note: z.string().trim().max(200).optional(),
});

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const c: any = await diagCtx(false, ["payments.take"]);
  if (c.error) return c.error;
  const { id } = await params;
  const p = schema.safeParse(await req.json().catch(() => ({})));
  if (!p.success) return NextResponse.json({ message: "Enter a valid amount" }, { status: 400 });
  const d = p.data;
  const did = c.diagnostic.id as string;
  try {
    await prisma.$transaction(async (tx) => {
      const inv = await tx.diagnosticCorporateInvoice.findFirst({ where: { id, diagnosticId: did } });
      if (!inv) throw new Error("NOT_FOUND");
      if (inv.status === "VOID") throw new Error("VOID");
      const total = Number(inv.total), paid = Number(inv.paid), subtotal = Number(inv.subtotal);
      const remain = r2(total - paid);
      if (d.amount > remain + 0.005) throw new Error("TOO_MUCH");
      const orders = await tx.diagnosticOrder.findMany({ where: { id: { in: inv.orderIds }, diagnosticId: did, status: { not: "CANCELLED" }, due: { gt: 0 } }, orderBy: { createdAt: "asc" } });
      const sumDue = r2(orders.reduce((s, o) => s + Number(o.due), 0));
      const isFinal = d.amount >= remain - 0.005;
      let left = isFinal ? sumDue : Math.min(total > 0 ? r2((d.amount * subtotal) / total) : d.amount, sumDue);
      const ref = inv.invoiceNo + (d.reference ? " / " + d.reference : "");
      for (const o of orders) {
        if (left <= 0.004) break;
        const take = r2(Math.min(left, Number(o.due)));
        const newPaid = r2(Number(o.paid) + take), newDue = r2(Number(o.due) - take);
        await tx.diagnosticOrderPayment.create({ data: { orderId: o.id, amount: take, method: d.method, reference: ref, note: "Corporate invoice payment", receivedById: c.user.id } });
        await tx.diagnosticOrder.update({ where: { id: o.id }, data: { paid: newPaid, due: newDue, payStatus: (newDue <= 0 ? "PAID" : "PARTIAL") as any } });
        left = r2(left - take);
      }
      const newPaidTotal = r2(paid + d.amount);
      await tx.diagnosticCorporatePayment.create({ data: { diagnosticId: did, invoiceId: id, amount: d.amount, method: d.method, reference: d.reference || null, note: d.note || null, receivedBy: String(c.user?.id ?? "") } });
      await tx.diagnosticCorporateInvoice.update({ where: { id }, data: { paid: newPaidTotal, status: newPaidTotal >= total - 0.005 ? "PAID" : "PARTIAL" } });
      await writeAudit(tx, { diagnosticId: did, entity: "CORP_INVOICE", entityId: id, entityLabel: inv.invoiceNo, action: "PAYMENT", user: c.user, changes: [{ field: "paid", from: String(paid), to: String(newPaidTotal) }] } as any);
    });
    return NextResponse.json({ success: true });
  } catch (e: any) {
    const map: Record<string, string> = { NOT_FOUND: "Invoice not found", VOID: "Void invoice-e payment hobe na", TOO_MUCH: "Amount baki-r cheye beshi" };
    if (map[e?.message]) return NextResponse.json({ message: map[e.message] }, { status: 400 });
    console.error("Corp pay error:", e);
    return NextResponse.json({ message: "Payment save hoyni" }, { status: 500 });
  }
}
