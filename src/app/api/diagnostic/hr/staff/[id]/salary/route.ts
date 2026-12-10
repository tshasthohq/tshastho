import { pinGate } from "@/lib/diagnostic/security";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { writeAudit } from "@/lib/diagnostic/audit";

type P = { params: Promise<{ id: string }> };
const N = z.coerce.number().min(0).max(100000000).default(0);
const Body = z.object({
  effectiveFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  salaryType: z.enum(["MONTHLY", "DAILY", "HOURLY", "PER_SHIFT", "COMMISSION", "HYBRID"]),
  basic: N, houseRent: N, medical: N, conveyance: N, otherAllow: N,
  dailyRate: N, hourlyRate: N, shiftRate: N,
  reason: z.string().trim().min(3, "Enter a reason").max(300),
});

export async function POST(req: Request, { params }: P) {
  const c = await diagCtx(true);
  if (c.error) return c.error;
  { const pg = await pinGate(c, req); if (pg) return pg; }
  const { id } = await params;
  const staff = await prisma.diagnosticStaff.findFirst({ where: { id, diagnosticId: c.diagnostic.id } });
  if (!staff) return NextResponse.json({ message: "Staff not found" }, { status: 404 });
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ message: p.error.issues[0]?.message || "Invalid data" }, { status: 400 });
  const row = await prisma.diagnosticSalaryStructure.create({
    data: { diagnosticId: c.diagnostic.id, staffId: id, createdBy: c.user.id, ...p.data },
  });
  // keep legacy summary salary in sync (gross monthly) for existing screens
  const gross = p.data.basic + p.data.houseRent + p.data.medical + p.data.conveyance + p.data.otherAllow;
  await prisma.diagnosticStaff.update({ where: { id }, data: { salary: gross } });
  await writeAudit(prisma, {
    diagnosticId: c.diagnostic.id, entity: "SALARY_STRUCTURE", entityId: row.id,
    entityLabel: `${p.data.salaryType} from ${p.data.effectiveFrom}`,
    action: "CREATE", user: c.user, reason: p.data.reason,
  } as any);
  return NextResponse.json(row);
}
