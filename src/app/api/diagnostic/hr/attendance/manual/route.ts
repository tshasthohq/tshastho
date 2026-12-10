import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hrCtx, staffInScope } from "@/lib/diagnostic/hrAccess";
import { writeAudit } from "@/lib/diagnostic/audit";

const T = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional().nullable();
const Body = z.object({
  staffId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  status: z.enum(["PRESENT", "LATE", "HALF", "ABSENT", "LEAVE", "HOLIDAY", "OFF"]),
  checkIn: T, checkOut: T,
  lateMin: z.coerce.number().int().min(0).max(1440).optional(),
  overtimeMin: z.coerce.number().int().min(0).max(1440).optional(),
  reason: z.string().trim().min(3, "Enter a reason").max(300),
});

const at = (date: string, hm: string) => new Date(`${date}T${hm}:00+06:00`);

export async function POST(req: Request) {
  const c = await hrCtx();
  if (c.error) return c.error;
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ message: p.error.issues[0]?.message || "Invalid data" }, { status: 400 });
  const d = p.data;
  const s = await prisma.diagnosticStaff.findFirst({ where: { id: d.staffId, diagnosticId: c.diagnostic.id } });
  if (!s) return NextResponse.json({ message: "Staff not found" }, { status: 404 });
  if (!(await staffInScope(c, c.diagnostic.id, s.id))) return NextResponse.json({ message: "Ei staff apnar branch-er na" }, { status: 403 });
  if (c.scopeBranch) {
    const { resolvePolicy } = await import("@/lib/diagnostic/hr");
    const pol: any = await resolvePolicy(c.diagnostic.id, { date: d.date, branchId: s.branchId || null });
    if (pol.approval?.manualAttendance !== "MANAGER") return NextResponse.json({ message: "Ei branch-e manual attendance shudhu owner korte pare" }, { status: 403 });
  }
  const ci = d.checkIn ? at(d.date, d.checkIn) : null;
  let co = d.checkOut ? at(d.date, d.checkOut) : null;
  if (ci && co && co <= ci) co = new Date(co.getTime() + 86400000); // night shift
  const workedMin = ci && co ? Math.round((co.getTime() - ci.getTime()) / 60000) : 0;
  const old = await prisma.diagnosticAttendance.findUnique({ where: { staffId_date: { staffId: s.id, date: d.date } } });
  const data = {
    status: d.status, checkIn: ci, checkOut: co, workedMin,
    lateMin: d.lateMin ?? 0, overtimeMin: d.overtimeMin ?? 0, earlyMin: 0,
    method: "MANUAL", isManual: true, editedBy: c.user.id, editReason: d.reason,
  };
  const row = old
    ? await prisma.diagnosticAttendance.update({ where: { id: old.id }, data })
    : await prisma.diagnosticAttendance.create({ data: { diagnosticId: c.diagnostic.id, staffId: s.id, branchId: s.branchId, date: d.date, ...data } });
  await writeAudit(prisma, {
    diagnosticId: c.diagnostic.id, entity: "ATTENDANCE", entityId: row.id,
    entityLabel: `${d.date} ${old ? old.status : "new"} -> ${d.status}`, action: old ? "UPDATE" : "CREATE", user: c.user, reason: d.reason,
  } as any);
  return NextResponse.json(row);
}
