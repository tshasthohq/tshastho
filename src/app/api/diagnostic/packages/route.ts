import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";

const Body = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(500).optional().nullable(),
  price: z.coerce.number().min(0),
  isActive: z.boolean().optional(),
  testIds: z.array(z.string()).min(1).max(100),
});

export async function GET() {
  const c: any = await diagCtx(false);
  if (c.error) return c.error;
  const packages = await prisma.diagnosticPackage.findMany({
    where: { diagnosticId: c.diagnostic.id },
    orderBy: { createdAt: "desc" },
    include: { items: { include: { test: { select: { id: true, code: true, name: true, price: true, isActive: true } } } } },
  });
  return NextResponse.json({ success: true, packages });
}

export async function POST(req: Request) {
  const c: any = await diagCtx(true);
  if (c.error) return c.error;
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ message: "Invalid data" }, { status: 400 });
  const ids = Array.from(new Set(p.data.testIds));
  const ok = await prisma.diagnosticTest.count({ where: { id: { in: ids }, diagnosticId: c.diagnostic.id } });
  if (ok !== ids.length) return NextResponse.json({ message: "Kichu test paowa jayni" }, { status: 400 });
  const pkg = await prisma.diagnosticPackage.create({
    data: {
      diagnosticId: c.diagnostic.id,
      name: p.data.name,
      description: p.data.description || null,
      price: p.data.price,
      isActive: p.data.isActive ?? true,
      items: { create: ids.map((testId) => ({ testId })) },
    },
  });
  return NextResponse.json({ success: true, id: pkg.id });
}
