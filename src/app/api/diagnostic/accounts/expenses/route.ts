import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { writeAudit } from "@/lib/diagnostic/audit";

export const METHODS = ["CASH", "BKASH", "NAGAD", "ROCKET", "BANK", "CHEQUE", "OTHER"] as const;
const schema = z.object({
  category: z.string().trim().min(1).max(60),
  amount: z.coerce.number().positive().max(100000000),
  method: z.enum(METHODS).default("CASH"),
  note: z.string().trim().max(300).optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

export async function POST(req: Request) {
  const c = await diagCtx(true);
  if (c.error) return c.error;
  const p = schema.safeParse(await req.json().catch(() => ({})));
  if (!p.success) return NextResponse.json({ message: "Provide a valid category and amount" }, { status: 400 });
  const d = p.data;
  const e = await prisma.$transaction(async (tx) => {
    const row = await tx.diagnosticExpense.create({
      data: {
        diagnosticId: c.diagnostic.id, category: d.category, amount: d.amount, method: d.method,
        note: d.note || null, date: d.date ? new Date(`${d.date}T12:00:00+06:00`) : new Date(),
        createdBy: String((c.user as any).id ?? ""),
      },
    });
    await writeAudit(tx, {
      diagnosticId: c.diagnostic.id, entity: "EXPENSE", entityId: row.id,
      entityLabel: `${d.category} · ৳${d.amount} (${d.method})`, action: "CREATE", user: c.user,
    });
    return row;
  });
  return NextResponse.json({ success: true, expense: e }, { status: 201 });
}
