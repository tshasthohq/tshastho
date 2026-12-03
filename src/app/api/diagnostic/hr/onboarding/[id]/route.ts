import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { mgrCtx, inScope } from "@/lib/diagnostic/hrMgr";
import { writeAudit } from "@/lib/diagnostic/audit";

const Body = z.object({ done: z.boolean(), note: z.string().trim().max(300).optional().nullable() });

async function load(id: string, a: any) {
  const c = a.c, mgr = a.mgr;
  const did = c.diagnostic.id as string;
  const it = await prisma.diagnosticOnboardingItem.findFirst({ where: { id, diagnosticId: did } });
  return { c, mgr, did, it };
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const a = await mgrCtx(true);
  if (a.err) return a.err;
  const { id } = await params;
  const { c, mgr, did, it } = await load(id, a);
  if (!it) return NextResponse.json({ message: "Paowa jayni" }, { status: 404 });
  if (c.staff && !mgr && it.staffId !== c.staff.id) return NextResponse.json({ message: "Permission nai" }, { status: 403 });
  if (mgr && it.staffId !== c.staff.id && !(await inScope(mgr, did, it.staffId))) return NextResponse.json({ message: "Onno branch-er staff" }, { status: 403 });
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ message: "Tothyo thik nai" }, { status: 400 });
  await prisma.diagnosticOnboardingItem.update({
    where: { id },
    data: { done: p.data.done, doneAt: p.data.done ? new Date() : null, doneBy: p.data.done ? c.user.id : null, note: p.data.note === undefined ? it.note : p.data.note || null },
  });
  await writeAudit(prisma, { diagnosticId: did, entity: "ONBOARDING", entityId: id, entityLabel: it.title, action: "UPDATE", user: c.user, reason: p.data.done ? "done" : "reopened" } as any);
  return NextResponse.json({ success: true });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const a = await mgrCtx();
  if (a.err) return a.err;
  const { id } = await params;
  const { c, mgr, did, it } = await load(id, a);
  if (!it) return NextResponse.json({ message: "Paowa jayni" }, { status: 404 });
  if (!(await inScope(mgr, did, it.staffId))) return NextResponse.json({ message: "Onno branch-er staff" }, { status: 403 });
  await prisma.diagnosticOnboardingItem.delete({ where: { id } });
  await writeAudit(prisma, { diagnosticId: did, entity: "ONBOARDING", entityId: id, entityLabel: it.title, action: "DELETE", user: c.user } as any);
  return NextResponse.json({ success: true });
}
