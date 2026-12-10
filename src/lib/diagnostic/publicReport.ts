import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { readOrderToken } from "@/lib/diagnostic/verify";

// Patient link auth: signed token + due-lock (owner override allowed via delivery log)
export async function publicCtx(id: string, pt: string): Promise<any> {
  const t = readOrderToken(pt);
  if (!t || t.id !== id) {
    return { error: NextResponse.json({ message: "Ei link valid na" }, { status: 403 }) };
  }
  const o = await prisma.diagnosticOrder.findUnique({ where: { id }, select: { diagnosticId: true, due: true } });
  if (!o) return { error: NextResponse.json({ message: "Report not found" }, { status: 404 }) };
  if (Number(o.due) > 0) {
    const ov = await prisma.diagnosticReportDelivery.findFirst({ where: { orderId: id, overrideDue: true } });
    if (!ov) {
      return {
        error: NextResponse.json(
          { locked: true, due: Number(o.due), message: "Report available once the due amount is cleared" },
          { status: 402 },
        ),
      };
    }
  }
  const diagnostic = await prisma.diagnostic.findUnique({ where: { id: o.diagnosticId } });
  return { diagnostic, user: { role: "PUBLIC" } };
}
