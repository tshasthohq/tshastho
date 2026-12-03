import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { canAccessBranch, requireHospitalAccess } from '@/lib/hospital-access';
import { RX_ROLES, DISPENSE_ROLES } from '@/lib/hospital-rx';
import { hasRole } from '@/lib/hospital-lab';

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireHospitalAccess(id, { roles: RX_ROLES });
  if (access.error) return access.error;
  const { member } = access;
  const sp = new URL(req.url).searchParams;
  const branchId = sp.get('branchId') || '';
  const q = (sp.get('q') || '').trim();

  const branches = await prisma.hospitalBranch.findMany({
    where: { hospitalId: id, deletedAt: null },
    select: { id: true, name: true },
  });
  const allowed = branches.filter((b) => canAccessBranch(member, b.id));
  const bname = new Map(allowed.map((b) => [b.id, b.name]));
  const ids = branchId ? allowed.filter((b) => b.id === branchId).map((b) => b.id) : allowed.map((b) => b.id);

  const rows = await prisma.prescription.findMany({
    where: {
      appointment: { is: { hospitalLink: { is: { hospitalId: id, branchId: { in: ids } } } } },
      ...(q
        ? {
            OR: [
              { prescriptionNo: { contains: q, mode: 'insensitive' as const } },
              { patient: { name: { contains: q, mode: 'insensitive' as const } } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: 'desc' },
    take: 100,
    include: {
      items: true,
      patient: { select: { name: true } },
      appointment: { select: { hospitalLink: { select: { branchId: true, tokenNo: true, queueDate: true } } } },
    },
  });

  const docIds = Array.from(new Set(rows.map((r) => r.doctorId).filter((x): x is string => !!x)));
  const docs = await prisma.user.findMany({ where: { id: { in: docIds } }, select: { id: true, name: true } });
  const dmap = new Map(docs.map((d) => [d.id, d.name]));
  const dsp = await prisma.hospitalRxDispense.findMany({
    where: { prescriptionId: { in: rows.map((r) => r.id) } },
    select: { prescriptionId: true, invoiceId: true, totalAmount: true, createdAt: true },
  });
  const dmapRx = new Map(dsp.map((x) => [x.prescriptionId, { invoiceId: x.invoiceId, total: Number(x.totalAmount), at: x.createdAt }]));

  return NextResponse.json({
    branches: allowed,
    canDispense: hasRole(member.role, DISPENSE_ROLES),
    prescriptions: rows.map((r) => {
      const link = r.appointment?.hospitalLink;
      return {
        id: r.id,
        prescriptionNo: r.prescriptionNo,
        createdAt: r.createdAt,
        status: String(r.status),
        dispense: dmapRx.get(r.id) ?? null,
        patientName: r.patient.name,
        doctorName: r.doctorName || (r.doctorId ? dmap.get(r.doctorId) : null) || null,
        branchName: link ? bname.get(link.branchId) || '' : '',
        tokenNo: link?.tokenNo ?? null,
        queueDate: link?.queueDate ?? null,
        chiefComplaint: r.chiefComplaint,
        diagnosis: r.diagnosis,
        advice: r.advice,
        followUpDate: r.followUpDate,
        items: r.items.map((i) => ({
          id: i.id,
          medicineName: i.medicineName,
          strength: i.strength,
          dosage: i.dosage,
          frequency: i.frequency,
          duration: i.duration,
          beforeAfterMeal: i.beforeAfterMeal,
          instructions: i.instructions,
          quantity: i.quantity,
        })),
      };
    }),
  });
}
