import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { writeAudit } from "@/lib/diagnostic/audit";
import { cashFlow, r2 } from "@/lib/diagnostic/accounts";

const schema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  actual: z.coerce.number().min(0).max(1000000000),
  note: z.string().trim().max(300).optional(),
});

export async function POST(req: Request) {
  const c = await diagCtx(true);
  if (c.error) return c.error;
  const p = schema.safeParse(await req.json().catch(() => ({})));
  if (!p.success) return NextResponse.json({ message: "Date ar actual cash din" }, { status: 400 });
  const d = p.data;
  const did = c.diagnostic.id;
  const uid = String((c.user as any).id ?? "");

  const out = await prisma.$transaction(async (tx) => {
    const cf = await cashFlow(tx, did, new Date(`${d.date}T00:00:00+06:00`), new Date(`${d.date}T23:59:59.999+06:00`));
    const diff = r2(d.actual - cf.expected);
    const old = await tx.diagnosticCashClosing.findUnique({ where: { diagnosticId_date: { diagnosticId: did, date: d.date } } });
    if (old && !(d.note && d.note.length >= 3)) return { err: "Age-i close kora; edit-er karon (note) likhun", code: 400 };
    const row = await tx.diagnosticCashClosing.upsert({
      where: { diagnosticId_date: { diagnosticId: did, date: d.date } },
      create: { diagnosticId: did, date: d.date, expected: cf.expected, actual: d.actual, difference: diff, note: d.note || null, closedBy: uid },
      update: { expected: cf.expected, actual: d.actual, difference: diff, note: d.note || null, updatedBy: uid },
    });
    await writeAudit(tx, {
      diagnosticId: did, entity: "CASH_CLOSING", entityId: row.id,
      entityLabel: `${d.date} · expected ৳${cf.expected}, actual ৳${d.actual}, diff ৳${diff}`,
      action: old ? "UPDATE" : "CREATE", user: c.user, ...(old ? { reason: d.note } : {}),
    });
    return { row };
  });
  if ("err" in out) return NextResponse.json({ message: out.err }, { status: out.code });
  return NextResponse.json({ success: true });
}
