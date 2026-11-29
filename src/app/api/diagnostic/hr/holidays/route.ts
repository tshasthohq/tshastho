import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { writeAudit } from "@/lib/diagnostic/audit";

export async function GET(req: Request) {
  const c = await diagCtx(false);
  if (c.error) return c.error;
  const year = new URL(req.url).searchParams.get("year") || String(new Date().getFullYear());
  const rows = await prisma.diagnosticHoliday.findMany({
    where: { diagnosticId: c.diagnostic.id, date: { gte: `${year}-01-01`, lte: `${year}-12-31` } }, orderBy: { date: "asc" },
  });
  return NextResponse.json(rows);
}

const Body = z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), name: z.string().trim().min(1).max(80) });

export async function POST(req: Request) {
  const c = await diagCtx(true);
  if (c.error) return c.error;
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ message: "Invalid data" }, { status: 400 });
  const row = await prisma.diagnosticHoliday.upsert({
    where: { diagnosticId_date: { diagnosticId: c.diagnostic.id, date: p.data.date } },
    create: { diagnosticId: c.diagnostic.id, ...p.data }, update: { name: p.data.name },
  });
  await writeAudit(prisma, { diagnosticId: c.diagnostic.id, entity: "HOLIDAY", entityId: row.id, entityLabel: `${row.date} ${row.name}`, action: "CREATE", user: c.user } as any);
  return NextResponse.json(row);
}

export async function DELETE(req: Request) {
  const c = await diagCtx(true);
  if (c.error) return c.error;
  const id = new URL(req.url).searchParams.get("id");
  const h = id ? await prisma.diagnosticHoliday.findFirst({ where: { id, diagnosticId: c.diagnostic.id } }) : null;
  if (!h) return NextResponse.json({ message: "Pawa jayni" }, { status: 404 });
  await prisma.diagnosticHoliday.delete({ where: { id: h.id } });
  await writeAudit(prisma, { diagnosticId: c.diagnostic.id, entity: "HOLIDAY", entityId: h.id, entityLabel: `${h.date} ${h.name}`, action: "VOID", user: c.user } as any);
  return NextResponse.json({ ok: true });
}
