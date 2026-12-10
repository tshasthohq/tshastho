import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { writeAudit } from "@/lib/diagnostic/audit";

const Body = z.object({ action: z.enum(["VERIFY", "REJECT"]), reason: z.string().trim().max(200).optional() });
const ERR: Record<string, string> = {
  DONE: "Eta age-i process hoyeche",
  NOT_FOUND: "Order paowa jayni",
  CANCELLED: "Cancelled order-e payment hobe na",
  TOO_MUCH: "Amount ekhon due-er cheye beshi. Reject korun ba order thik korun",
};

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const c: any = await diagCtx(false, "payments.take");
  if (c.error) return c.error;
  const did = c.diagnostic.id as string;
  const { id } = await params;
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ message: "Invalid information" }, { status: 400 });
  const op = await prisma.diagnosticOnlinePayment.findFirst({ where: { id, diagnosticId: did } });
  if (!op) return NextResponse.json({ message: "Not found" }, { status: 404 });
  if (op.status !== "PENDING") return NextResponse.json({ message: ERR.DONE }, { status: 409 });

  if (p.data.action === "REJECT") {
    if (!p.data.reason || p.data.reason.length < 3) return NextResponse.json({ message: "Enter a reason" }, { status: 400 });
    const r = await prisma.diagnosticOnlinePayment.updateMany({
      where: { id, status: "PENDING" },
      data: { status: "REJECTED", rejectReason: p.data.reason, verifiedAt: new Date(), verifiedBy: c.user.id },
    });
    if (!r.count) return NextResponse.json({ message: ERR.DONE }, { status: 409 });
    await writeAudit(prisma, {
      diagnosticId: did, entity: "ORDER", entityId: op.orderId, entityLabel: "online payment " + op.trxId,
      action: "UPDATE", user: c.user, reason: p.data.reason, changes: [{ field: "Online payment", from: "PENDING", to: "REJECTED" }],
    } as any).catch(() => {});
    return NextResponse.json({ success: true });
  }

  try {
    await prisma.$transaction(async (tx) => {
      const claim = await tx.diagnosticOnlinePayment.updateMany({
        where: { id, status: "PENDING" },
        data: { status: "VERIFIED", verifiedAt: new Date(), verifiedBy: c.user.id },
      });
      if (!claim.count) throw new Error("DONE");
      const o = await tx.diagnosticOrder.findFirst({ where: { id: op.orderId, diagnosticId: did } });
      if (!o) throw new Error("NOT_FOUND");
      if (o.status === "CANCELLED") throw new Error("CANCELLED");
      const amt = Number(op.amount);
      if (amt > Number(o.due)) throw new Error("TOO_MUCH");
      const pay = await tx.diagnosticOrderPayment.create({
        data: { orderId: o.id, amount: amt, method: op.provider as any, reference: op.trxId, note: "Online payment (portal)", receivedById: c.user.id },
      });
      const paid = Number(o.paid) + amt;
      let due = Number(o.total) - paid;
      if (Math.abs(due) < 0.005) due = 0;
      await tx.diagnosticOrder.update({ where: { id: o.id }, data: { paid, due, payStatus: due === 0 ? "PAID" : "PARTIAL" } });
      await tx.diagnosticOnlinePayment.update({ where: { id }, data: { orderPaymentId: pay.id } });
      await writeAudit(tx, {
        diagnosticId: did, entity: "ORDER", entityId: o.id, entityLabel: o.orderNo, action: "UPDATE", user: c.user,
        changes: [{ field: "Online payment " + op.provider + " " + op.trxId, from: "PENDING", to: "VERIFIED " + amt }],
      } as any);
    });
  } catch (e: any) {
    if (ERR[e?.message]) return NextResponse.json({ message: ERR[e.message] }, { status: 400 });
    console.error("verify online pay:", e);
    return NextResponse.json({ message: "Verify hoyni" }, { status: 500 });
  }
  return NextResponse.json({ success: true });
}
