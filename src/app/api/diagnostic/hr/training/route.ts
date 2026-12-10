import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { mgrCtx, scopeIds, staffNames, inScope } from "@/lib/diagnostic/hrMgr";
import { writeAudit } from "@/lib/diagnostic/audit";

const D = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export async function GET(req: Request) {
  const a = await mgrCtx(true);
  if (a.err) return a.err;
  const c = a.c, mgr = a.mgr;
  const did = c.diagnostic.id as string;
  const u = new URL(req.url);
  const where: any = { diagnosticId: did };
  if (u.searchParams.get("mine") === "1") {
    if (!c.staff) return NextResponse.json({ trainings: [] });
    where.staffId = c.staff.id;
  } else {
    if (c.staff && !mgr) return NextResponse.json({ message: "No permission" }, { status: 403 });
    const ids = await scopeIds(did, mgr);
    const sid = u.searchParams.get("staffId");
    if (sid) { if (ids && !ids.includes(sid)) return NextResponse.json({ message: "No permission" }, { status: 403 }); where.staffId = sid; }
    else if (ids) where.staffId = { in: ids };
  }
  const rows = await prisma.diagnosticTraining.findMany({ where, orderBy: [{ date: "desc" }], take: 300 });
  const names = await staffNames(rows.map((r) => r.staffId));
  return NextResponse.json({ trainings: rows.map((r) => ({ ...r, staffName: names.get(r.staffId) || "Staff" })) });
}

const Body = z.object({
  staffId: z.string().min(1),
  title: z.string().trim().min(2).max(160),
  provider: z.string().trim().max(120).optional(),
  date: D,
  expiresOn: D.optional().nullable(),
  certificateUrl: z.string().trim().max(500).optional().nullable(),
  note: z.string().trim().max(300).optional(),
});

export async function POST(req: Request) {
  const a = await mgrCtx();
  if (a.err) return a.err;
  const c = a.c, mgr = a.mgr;
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ message: "Invalid information" }, { status: 400 });
  const d = p.data;
  const did = c.diagnostic.id as string;
  const st = await prisma.diagnosticStaff.findFirst({ where: { id: d.staffId, diagnosticId: did }, select: { id: true } });
  if (!st) return NextResponse.json({ message: "Staff not found" }, { status: 404 });
  if (!(await inScope(mgr, did, st.id))) return NextResponse.json({ message: "Onno branch-er staff" }, { status: 403 });
  const row = await prisma.diagnosticTraining.create({
    data: { diagnosticId: did, staffId: st.id, title: d.title, provider: d.provider || null, date: d.date, expiresOn: d.expiresOn || null, certificateUrl: d.certificateUrl || null, note: d.note || null, createdBy: c.user.id },
  });
  await writeAudit(prisma, { diagnosticId: did, entity: "TRAINING", entityId: row.id, entityLabel: d.title, action: "CREATE", user: c.user } as any);
  return NextResponse.json({ success: true, id: row.id });
}
