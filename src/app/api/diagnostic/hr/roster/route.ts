import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hrCtx } from "@/lib/diagnostic/hrAccess";
import { writeAudit } from "@/lib/diagnostic/audit";

const DT = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export async function GET(req: Request) {
  const c = await hrCtx();
  if (c.error) return c.error;
  const u = new URL(req.url);
  const from = u.searchParams.get("from"), to = u.searchParams.get("to");
  if (!from || !to || !DT.safeParse(from).success || !DT.safeParse(to).success)
    return NextResponse.json({ message: "from/to dorkar" }, { status: 400 });
  const branchId = c.scopeBranch || u.searchParams.get("branchId") || undefined;
  const rows = await prisma.diagnosticRoster.findMany({
    where: { diagnosticId: c.diagnostic.id, date: { gte: from, lte: to }, ...(branchId ? { branchId } : {}) },
  });
  return NextResponse.json(rows);
}

const Body = z.object({
  staffIds: z.array(z.string()).min(1).max(200),
  dates: z.array(DT).min(1).max(62),
  shiftId: z.string().optional().nullable(),
  isOff: z.boolean().default(false),
});

export async function POST(req: Request) {
  const c = await hrCtx();
  if (c.error) return c.error;
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ message: "Invalid data" }, { status: 400 });
  const d = p.data;
  if (!d.isOff && !d.shiftId) return NextResponse.json({ message: "Shift ba Off select korun" }, { status: 400 });
  const staff = await prisma.diagnosticStaff.findMany({ where: { id: { in: d.staffIds }, diagnosticId: c.diagnostic.id } });
  if (c.scopeBranch && staff.some((s) => s.branchId !== c.scopeBranch)) return NextResponse.json({ message: "Ei staff apnar branch-er na" }, { status: 403 });
  if (staff.length !== d.staffIds.length) return NextResponse.json({ message: "Kichu staff pawa jayni" }, { status: 404 });
  if (d.shiftId && !(await prisma.diagnosticShift.findFirst({ where: { id: d.shiftId, diagnosticId: c.diagnostic.id } })))
    return NextResponse.json({ message: "Shift pawa jayni" }, { status: 404 });
  const ops = staff.flatMap((s) =>
    d.dates.map((date) =>
      prisma.diagnosticRoster.upsert({
        where: { staffId_date: { staffId: s.id, date } },
        create: { diagnosticId: c.diagnostic.id, staffId: s.id, branchId: s.branchId, date, shiftId: d.isOff ? null : d.shiftId, isOff: d.isOff, createdBy: c.user.id },
        update: { shiftId: d.isOff ? null : d.shiftId, isOff: d.isOff, branchId: s.branchId, createdBy: c.user.id },
      })
    )
  );
  await prisma.$transaction(ops);
  await writeAudit(prisma, {
    diagnosticId: c.diagnostic.id, entity: "ROSTER", entityId: d.dates[0],
    entityLabel: `${staff.length} staff x ${d.dates.length} din ${d.isOff ? "OFF" : "shift"}`, action: "UPDATE", user: c.user,
  } as any);
  return NextResponse.json({ ok: true, count: ops.length });
}
