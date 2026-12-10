import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { writeAudit } from "@/lib/diagnostic/audit";

const schema = z.object({
  action: z.enum(["EDIT", "VOID"]),
  reason: z.string().trim().min(3).max(300),
  category: z.string().trim().min(1).max(60).optional(),
  amount: z.coerce.number().positive().max(100000000).optional(),
  method: z.enum(["CASH", "BKASH", "NAGAD", "ROCKET", "BANK", "CHEQUE", "OTHER"]).optional(),
  note: z.string().trim().max(300).optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const c = await diagCtx(true);
  if (c.error) return c.error;
  const { id } = await params;
  const p = schema.safeParse(await req.json().catch(() => ({})));
  if (!p.success) return NextResponse.json({ message: "Enter a reason (min 3 characters) and valid fields" }, { status: 400 });
  const d = p.data;

  const out = await prisma.$transaction(async (tx) => {
    const old = await tx.diagnosticExpense.findFirst({ where: { id, diagnosticId: c.diagnostic.id } });
    if (!old) return { err: "Expense paoa jayni", code: 404 };
    if (old.voidedAt) return { err: "Void kora expense edit kora jay na", code: 400 };
    if (d.action === "VOID") {
      await tx.diagnosticExpense.update({
        where: { id }, data: { voidedAt: new Date(), voidedBy: String((c.user as any).id ?? ""), voidReason: d.reason },
      });
      await writeAudit(tx, {
        diagnosticId: c.diagnostic.id, entity: "EXPENSE", entityId: id,
        entityLabel: `${old.category} · ৳${Number(old.amount)} VOID`, action: "VOID", user: c.user, reason: d.reason,
      });
    } else {
      const row = await tx.diagnosticExpense.update({
        where: { id },
        data: {
          ...(d.category ? { category: d.category } : {}),
          ...(d.amount ? { amount: d.amount } : {}),
          ...(d.method ? { method: d.method } : {}),
          ...(d.note !== undefined ? { note: d.note || null } : {}),
          ...(d.date ? { date: new Date(`${d.date}T12:00:00+06:00`) } : {}),
        },
      });
      await writeAudit(tx, {
        diagnosticId: c.diagnostic.id, entity: "EXPENSE", entityId: id,
        entityLabel: `${row.category} · ৳${Number(row.amount)} (was ${old.category} · ৳${Number(old.amount)})`,
        action: "UPDATE", user: c.user, reason: d.reason,
      });
    }
    return { ok: true };
  });
  if ("err" in out) return NextResponse.json({ message: out.err }, { status: out.code });
  return NextResponse.json({ success: true });
}
