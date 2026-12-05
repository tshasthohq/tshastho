import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { writeAudit } from "@/lib/diagnostic/audit";
import { TPL_SEED } from "@/lib/diagnostic/templateSeed";

const sec = z.object({
  key: z.string().min(1).max(40),
  title: z.string().min(1).max(80),
  normal: z.string().max(2000),
  options: z.array(z.object({ label: z.string().min(1).max(60), text: z.string().min(1).max(2000) })).max(15),
  sex: z.enum(["M", "F"]).optional(),
});
const schema = z.object({
  modality: z.enum(["USG", "ECHO", "CT", "MRI", "XRAY", "MAMMO", "OTHER"]),
  name: z.string().trim().min(1).max(80),
  testIds: z.array(z.string()).max(100).default([]),
  sections: z.array(sec).min(1).max(60),
  isActive: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
});
const me = (c: any) => String(c.user?.id ?? "");

export async function GET(req: Request) {
  const c: any = await diagCtx(false);
  if (c.error) return c.error;
  const all = new URL(req.url).searchParams.get("all") === "1" && !c.staff;
  const rows = await prisma.diagnosticReportTemplate.findMany({
    where: { diagnosticId: c.diagnostic.id, ...(all ? {} : { isActive: true }) },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });
  return NextResponse.json({ success: true, rows: rows.map((r) => ({ id: r.id, modality: r.modality, name: r.name, testIds: r.testIds, sections: r.sections, isActive: r.isActive })) });
}

export async function POST(req: Request) {
  const c: any = await diagCtx(true);
  if (c.error) return c.error;
  const did = c.diagnostic.id as string;
  const raw = await req.json().catch(() => ({}));
  if (raw?.seed) {
    const have = new Set((await prisma.diagnosticReportTemplate.findMany({ where: { diagnosticId: did }, select: { name: true } })).map((x) => x.name.toLowerCase()));
    const fresh = TPL_SEED.filter((t) => !have.has(t.name.toLowerCase()));
    for (const [i, t] of fresh.entries())
      await prisma.diagnosticReportTemplate.create({ data: { diagnosticId: did, modality: t.modality, name: t.name, testIds: [], sections: t.sections as any, sortOrder: i, createdBy: me(c) } });
    await writeAudit(prisma, { diagnosticId: did, entity: "REPORT_TEMPLATE", entityId: "seed", entityLabel: `Starter templates +${fresh.length}`, action: "CREATE", user: c.user } as any);
    return NextResponse.json({ success: true, added: fresh.length });
  }
  const p = schema.safeParse(raw);
  if (!p.success) return NextResponse.json({ message: p.error.issues[0]?.message || "Data thik nai" }, { status: 400 });
  const d = p.data;
  const row = await prisma.diagnosticReportTemplate.create({ data: { diagnosticId: did, modality: d.modality, name: d.name, testIds: d.testIds, sections: d.sections as any, sortOrder: d.sortOrder ?? 0, createdBy: me(c) } });
  await writeAudit(prisma, { diagnosticId: did, entity: "REPORT_TEMPLATE", entityId: row.id, entityLabel: d.name, action: "CREATE", user: c.user } as any);
  return NextResponse.json({ success: true, row }, { status: 201 });
}

export async function PATCH(req: Request) {
  const c: any = await diagCtx(true);
  if (c.error) return c.error;
  const id = new URL(req.url).searchParams.get("id") || "";
  const old = await prisma.diagnosticReportTemplate.findFirst({ where: { id, diagnosticId: c.diagnostic.id } });
  if (!old) return NextResponse.json({ message: "Paoa jayni" }, { status: 404 });
  const p = schema.partial().safeParse(await req.json().catch(() => ({})));
  if (!p.success) return NextResponse.json({ message: p.error.issues[0]?.message || "Data thik nai" }, { status: 400 });
  const d: any = p.data;
  const changes: any[] = [];
  for (const k of ["modality", "name", "isActive", "sortOrder"] as const)
    if (d[k] !== undefined && d[k] !== (old as any)[k]) changes.push({ field: k, from: (old as any)[k], to: d[k] });
  if (d.sections && JSON.stringify(d.sections) !== JSON.stringify(old.sections)) changes.push({ field: "sections", from: `${(old.sections as any[]).length} sections`, to: `${d.sections.length} sections` });
  if (!changes.length) return NextResponse.json({ success: true });
  await prisma.diagnosticReportTemplate.update({ where: { id }, data: { ...d, updatedBy: me(c) } });
  await writeAudit(prisma, { diagnosticId: c.diagnostic.id, entity: "REPORT_TEMPLATE", entityId: id, entityLabel: old.name, action: "UPDATE", user: c.user, changes } as any);
  return NextResponse.json({ success: true });
}

export async function DELETE(req: Request) {
  const c: any = await diagCtx(true);
  if (c.error) return c.error;
  const id = new URL(req.url).searchParams.get("id") || "";
  const old = await prisma.diagnosticReportTemplate.findFirst({ where: { id, diagnosticId: c.diagnostic.id } });
  if (!old) return NextResponse.json({ message: "Paoa jayni" }, { status: 404 });
  await prisma.diagnosticReportTemplate.update({ where: { id }, data: { isActive: false, updatedBy: me(c) } });
  await writeAudit(prisma, { diagnosticId: c.diagnostic.id, entity: "REPORT_TEMPLATE", entityId: id, entityLabel: old.name, action: "DELETE", user: c.user } as any);
  return NextResponse.json({ success: true });
}
