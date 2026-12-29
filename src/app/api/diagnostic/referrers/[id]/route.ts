import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { diffFields, writeAudit } from "@/lib/diagnostic/audit";
import { DIRECTORY_STATUS, cleanDoctorName } from "@/lib/diagnostic/doctor-directory";

const schema = z.object({
  name: z.string().trim().min(2).optional(),
  type: z.enum(["DOCTOR", "AGENT", "PC"]).optional(),
  phone: z.string().nullable().optional(),
  degree: z.string().nullable().optional(),
  designation: z.string().max(60).nullable().optional(),
  specialty: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
  commissionMode: z.enum(["TEST_DEFAULT", "PERCENT", "FIXED"]).optional(),
  commissionValue: z.coerce.number().min(0).optional(),
  isActive: z.boolean().optional(),
  reason: z.string().optional(),
  licenseNumber: z.string().max(40).nullable().optional(),
  district: z.string().max(80).nullable().optional(),
  chamber: z.string().max(200).nullable().optional(),
  platformDoctorId: z.string().nullable().optional(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const c = await diagCtx(true);
  if (c.error) return c.error;
  const { id } = await params;
  const existing = await prisma.diagnosticReferrer.findFirst({ where: { id, diagnosticId: c.diagnostic.id } });
  if (!existing) return NextResponse.json({ message: "Not found" }, { status: 404 });

  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ message: "Invalid data" }, { status: 400 });
  const { reason, ...d } = parsed.data;

  const mode = d.commissionMode ?? existing.commissionMode;
  const val = d.commissionValue ?? Number(existing.commissionValue);
  if (mode === "PERCENT" && val > 100) {
    return NextResponse.json({ message: "Commission % cannot exceed 100" }, { status: 400 });
  }

  const nul = (v: string | null | undefined) => (v === undefined ? undefined : v || null);
  const updated = await prisma.diagnosticReferrer.update({
    where: { id },
    data: {
      name: d.name && (existing as any).type === "DOCTOR" ? cleanDoctorName(d.name) || d.name : d.name, type: d.type, phone: nul(d.phone), degree: nul(d.degree), designation: nul(d.designation), specialty: nul(d.specialty),
      notes: nul(d.notes), commissionMode: d.commissionMode, commissionValue: d.commissionValue, isActive: d.isActive,
      licenseNumber: nul(d.licenseNumber), district: nul(d.district), chamber: nul(d.chamber),
      ...(d.platformDoctorId !== undefined ? { platformDoctorId: d.platformDoctorId || null, directoryStatus: d.platformDoctorId ? DIRECTORY_STATUS.EXISTING : (existing as any).directoryStatus, directoryReviewedAt: d.platformDoctorId ? new Date() : (existing as any).directoryReviewedAt } : {}),
      // Approved/linked doctor-er public record diagnostic theke bodlano jabe na;
      // pending/rejected/not-sent hole edit manei abar verification-e pathano.
      ...((existing as any).type === "DOCTOR" &&
          ![DIRECTORY_STATUS.APPROVED, DIRECTORY_STATUS.EXISTING].includes((existing as any).directoryStatus)
        ? { directoryStatus: DIRECTORY_STATUS.PENDING, directorySubmittedAt: new Date(), directoryNote: null }
        : {}),
    },
  });

  const changes = diffFields(existing, updated, {
    name: "Name", type: "Type", phone: "Phone", degree: "Degree", designation: "Designation", specialty: "Specialty", notes: "Notes",
    commissionMode: "Commission rule", commissionValue: "Commission value", isActive: "Active",
  });
  if (changes.length) {
    await writeAudit(prisma, {
      diagnosticId: c.diagnostic.id, entity: "REFERRER", entityId: id,
      entityLabel: `${updated.type}: ${updated.name}`, action: "UPDATE", changes, reason: reason || null, user: c.user,
    });
  }
  return NextResponse.json({ success: true, referrer: updated });
}
