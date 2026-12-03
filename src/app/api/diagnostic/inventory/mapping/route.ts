import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { mgrCtx } from "@/lib/diagnostic/hrMgr";
import { writeAudit } from "@/lib/diagnostic/audit";

const Body = z.object({ testId: z.string().min(1), itemId: z.string().min(1), qtyPerTest: z.number().gt(0).max(1000000) });

export async function POST(req: Request) {
  const a = await mgrCtx();
  if (a.err) return a.err;
  const c = a.c, mgr = a.mgr;
  const did = c.diagnostic.id as string;
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ message: "Tothyo thik nai" }, { status: 400 });
  const d = p.data;
  const item = await prisma.diagnosticInventoryItem.findFirst({ where: { id: d.itemId, diagnosticId: did } });
  if (!item) return NextResponse.json({ message: "Item paowa jayni" }, { status: 404 });
  if (mgr && item.branchId && item.branchId !== mgr.branchId) return NextResponse.json({ message: "Onno branch" }, { status: 403 });
  const test = await (prisma as any).diagnosticTest.findFirst({ where: { id: d.testId, diagnosticId: did }, select: { id: true } });
  if (!test) return NextResponse.json({ message: "Test paowa jayni" }, { status: 404 });
  await prisma.diagnosticTestReagent.upsert({
    where: { testId_itemId: { testId: d.testId, itemId: d.itemId } },
    update: { qtyPerTest: d.qtyPerTest },
    create: { diagnosticId: did, testId: d.testId, itemId: d.itemId, qtyPerTest: d.qtyPerTest },
  });
  await writeAudit(prisma, { diagnosticId: did, entity: "INVENTORY", entityId: d.itemId, entityLabel: item.name, action: "UPDATE", user: c.user, reason: "test mapping " + d.testId + " x " + d.qtyPerTest } as any).catch(() => {});
  return NextResponse.json({ success: true });
}

export async function DELETE(req: Request) {
  const a = await mgrCtx();
  if (a.err) return a.err;
  const c = a.c, mgr = a.mgr;
  const did = c.diagnostic.id as string;
  const id = new URL(req.url).searchParams.get("id") || "";
  const m = await prisma.diagnosticTestReagent.findFirst({ where: { id, diagnosticId: did }, include: { item: true } });
  if (!m) return NextResponse.json({ message: "Paowa jayni" }, { status: 404 });
  if (mgr && m.item.branchId && m.item.branchId !== mgr.branchId) return NextResponse.json({ message: "Onno branch" }, { status: 403 });
  await prisma.diagnosticTestReagent.delete({ where: { id } });
  await writeAudit(prisma, { diagnosticId: did, entity: "INVENTORY", entityId: m.itemId, entityLabel: m.item.name, action: "UPDATE", user: c.user, reason: "test mapping removed " + m.testId } as any).catch(() => {});
  return NextResponse.json({ success: true });
}
