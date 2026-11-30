import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";

const Body = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(500).optional().nullable(),
  price: z.coerce.number().min(0).optional(),
  isActive: z.boolean().optional(),
  testIds: z.array(z.string()).min(1).max(100).optional(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const c: any = await diagCtx(true);
  if (c.error) return c.error;
  const { id } = await params;
  const pkg = await prisma.diagnosticPackage.findFirst({ where: { id, diagnosticId: c.diagnostic.id } });
  if (!pkg) return NextResponse.json({ message: "Package paowa jayni" }, { status: 404 });
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ message: "Invalid data" }, { status: 400 });
  const d = p.data;
  const data: any = {};
  if (d.name !== undefined) data.name = d.name;
  if (d.description !== undefined) data.description = d.description || null;
  if (d.price !== undefined) data.price = d.price;
  if (d.isActive !== undefined) data.isActive = d.isActive;
  let ids: string[] | null = null;
  if (d.testIds) {
    ids = Array.from(new Set(d.testIds));
    const ok = await prisma.diagnosticTest.count({ where: { id: { in: ids }, diagnosticId: c.diagnostic.id } });
    if (ok !== ids.length) return NextResponse.json({ message: "Kichu test paowa jayni" }, { status: 400 });
  }
  await prisma.$transaction(async (tx) => {
    if (Object.keys(data).length) await tx.diagnosticPackage.update({ where: { id }, data });
    if (ids) {
      await tx.diagnosticPackageItem.deleteMany({ where: { packageId: id } });
      await tx.diagnosticPackageItem.createMany({ data: ids.map((testId) => ({ packageId: id, testId })) });
    }
  });
  return NextResponse.json({ success: true });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const c: any = await diagCtx(true);
  if (c.error) return c.error;
  const { id } = await params;
  const r = await prisma.diagnosticPackage.deleteMany({ where: { id, diagnosticId: c.diagnostic.id } });
  if (!r.count) return NextResponse.json({ message: "Package paowa jayni" }, { status: 404 });
  return NextResponse.json({ success: true });
}
