import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { writeAudit } from "@/lib/diagnostic/audit";

const row = z.object({
  instrumentCode: z.string().trim().min(1).max(60), rowName: z.string().trim().min(1).max(120),
  testCode: z.string().trim().max(40).nullable().optional(), factor: z.coerce.number().positive().default(1), isActive: z.boolean().default(true),
});

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const c: any = await diagCtx(true);
  if (c.error) return c.error;
  const id = (await params).id;
  const a = await prisma.diagnosticAnalyzer.findFirst({ where: { id, diagnosticId: c.diagnostic.id }, select: { id: true } });
  if (!a) return NextResponse.json({ message: "Paoa jayni" }, { status: 404 });
  const rows = await prisma.diagnosticAnalyzerMap.findMany({ where: { analyzerId: id }, orderBy: { instrumentCode: "asc" } });
  return NextResponse.json({ success: true, rows: rows.map((r) => ({ instrumentCode: r.instrumentCode, rowName: r.rowName, testCode: r.testCode, factor: Number(r.factor), isActive: r.isActive })) });
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const c: any = await diagCtx(true);
  if (c.error) return c.error;
  const id = (await params).id;
  const a = await prisma.diagnosticAnalyzer.findFirst({ where: { id, diagnosticId: c.diagnostic.id } });
  if (!a) return NextResponse.json({ message: "Paoa jayni" }, { status: 404 });
  const p = z.object({ rows: z.array(row).max(400) }).safeParse(await req.json().catch(() => ({})));
  if (!p.success) return NextResponse.json({ message: p.error.issues[0]?.message || "Data thik nai" }, { status: 400 });
  const codes = p.data.rows.map((r) => r.instrumentCode.toUpperCase());
  if (new Set(codes).size !== codes.length) return NextResponse.json({ message: "Ekই code duibar" }, { status: 400 });
  await prisma.$transaction(async (tx) => {
    const ex = await tx.diagnosticAnalyzerMap.findMany({ where: { analyzerId: id } });
    for (const r of p.data.rows) {
      const instrumentCode = r.instrumentCode.toUpperCase();
      await tx.diagnosticAnalyzerMap.upsert({
        where: { analyzerId_instrumentCode: { analyzerId: id, instrumentCode } },
        update: { rowName: r.rowName, testCode: r.testCode || null, factor: r.factor, isActive: r.isActive },
        create: { diagnosticId: c.diagnostic.id, analyzerId: id, instrumentCode, rowName: r.rowName, testCode: r.testCode || null, factor: r.factor, isActive: r.isActive },
      });
    }
    await tx.diagnosticAnalyzerMap.deleteMany({ where: { analyzerId: id, instrumentCode: { notIn: codes } } });
    await writeAudit(tx, { diagnosticId: c.diagnostic.id, entity: "ANALYZER", entityId: id, entityLabel: `${a.company} ${a.model}`, action: "UPDATE", user: c.user, changes: [{ field: "mapping", from: `${ex.length} codes`, to: `${codes.length} codes` }] } as any);
  });
  return NextResponse.json({ success: true });
}
