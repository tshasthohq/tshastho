import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { mgrCtx, inScope } from "@/lib/diagnostic/hrMgr";
import { writeAudit } from "@/lib/diagnostic/audit";

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const a = await mgrCtx();
  if (a.err) return a.err;
  const c = a.c, mgr = a.mgr;
  const { id } = await params;
  const did = c.diagnostic.id as string;
  const t = await prisma.diagnosticTraining.findFirst({ where: { id, diagnosticId: did } });
  if (!t) return NextResponse.json({ message: "Paowa jayni" }, { status: 404 });
  if (!(await inScope(mgr, did, t.staffId))) return NextResponse.json({ message: "Onno branch-er staff" }, { status: 403 });
  await prisma.diagnosticTraining.delete({ where: { id } });
  await writeAudit(prisma, { diagnosticId: did, entity: "TRAINING", entityId: id, entityLabel: t.title, action: "DELETE", user: c.user } as any);
  return NextResponse.json({ success: true });
}
