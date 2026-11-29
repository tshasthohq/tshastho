import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { writeAudit } from "@/lib/diagnostic/audit";
import { dhakaDate } from "@/lib/diagnostic/hr";

type P = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: P) {
  const c = await diagCtx(true);
  if (c.error) return c.error;
  const { id } = await params;
  const staff = await prisma.diagnosticStaff.findFirst({ where: { id, diagnosticId: c.diagnostic.id } });
  if (!staff) return NextResponse.json({ message: "Staff pawa jayni" }, { status: 404 });
  const today = dhakaDate();
  const [user, profile, salaryHistory, documents] = await Promise.all([
    prisma.user.findUnique({ where: { id: staff.userId }, select: { name: true, email: true, phone: true } }),
    prisma.diagnosticStaffProfile.findUnique({ where: { staffId: id } }),
    prisma.diagnosticSalaryStructure.findMany({
      where: { diagnosticId: c.diagnostic.id, staffId: id },
      orderBy: [{ effectiveFrom: "desc" }, { createdAt: "desc" }],
      take: 30,
    }),
    prisma.diagnosticStaffDocument.findMany({
      where: { diagnosticId: c.diagnostic.id, staffId: id, voidedAt: null },
      orderBy: { createdAt: "desc" },
    }),
  ]);
  const currentSalary = salaryHistory.find((s) => s.effectiveFrom <= today) || null;
  return NextResponse.json({ staff, user, profile, currentSalary, salaryHistory, documents });
}

const D = z.union([z.string().regex(/^\d{4}-\d{2}-\d{2}$/), z.literal("")]).nullable().optional();
const S = z.string().trim().max(300).nullable().optional();
const Body = z.object({
  photoUrl: S, gender: S, bloodGroup: S, nid: S, address: S,
  emergencyName: S, emergencyPhone: S, designation: S,
  licenseBody: S, licenseNo: S, exitReason: S,
  dob: D, joinDate: D, probationEnd: D, licenseExpiry: D, exitDate: D,
  employmentStatus: z.enum(["ACTIVE", "PROBATION", "RESIGNED", "TERMINATED"]).optional(),
  reason: z.string().trim().max(300).optional(),
});

export async function PUT(req: Request, { params }: P) {
  const c = await diagCtx(true);
  if (c.error) return c.error;
  const { id } = await params;
  const staff = await prisma.diagnosticStaff.findFirst({ where: { id, diagnosticId: c.diagnostic.id } });
  if (!staff) return NextResponse.json({ message: "Staff pawa jayni" }, { status: 404 });
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ message: "Invalid data" }, { status: 400 });
  const { reason, ...rest } = p.data;
  const data: any = {};
  for (const [k, v] of Object.entries(rest)) if (v !== undefined) data[k] = v === "" ? null : v;
  data.updatedBy = c.user.id;
  const row = await prisma.diagnosticStaffProfile.upsert({
    where: { staffId: id },
    create: { diagnosticId: c.diagnostic.id, staffId: id, ...data },
    update: data,
  });
  await writeAudit(prisma, {
    diagnosticId: c.diagnostic.id, entity: "STAFF_PROFILE", entityId: id,
    entityLabel: "Staff profile", action: "UPDATE", user: c.user, reason,
  } as any);
  return NextResponse.json(row);
}
