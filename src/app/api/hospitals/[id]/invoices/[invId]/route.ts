import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { canAccessBranch, requireHospitalAccess } from '@/lib/hospital-access';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { BILLING_ROLES, VOID_ROLES } from '@/lib/hospital-billing';

export async function GET(_req: Request, { params }: { params: Promise<{ id: string; invId: string }> }) {
  const { id, invId } = await params;
  const access = await requireHospitalAccess(id, { roles: BILLING_ROLES });
  if (access.error) return access.error;
  const { member } = access;

  const inv = await prisma.hospitalInvoice.findFirst({
    where: { id: invId, hospitalId: id },
    include: {
      items: true,
      payments: { orderBy: { createdAt: 'asc' } },
      branch: { select: { name: true, city: true } },
      hospital: { select: { name: true } },
    },
  });
  if (!inv || !canAccessBranch(member, inv.branchId)) {
    return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Not found', 404);
  }
  const n = (v: any) => Number(v);
  return NextResponse.json({
    invoice: {
      id: inv.id,
      invoiceNo: inv.invoiceNo,
      status: inv.status,
      patientName: inv.patientName,
      patientPhone: inv.patientPhone,
      subtotal: n(inv.subtotal),
      discount: n(inv.discount),
      total: n(inv.total),
      paidAmount: n(inv.paidAmount),
      notes: inv.notes,
      voidReason: inv.voidReason,
      createdAt: inv.createdAt,
      hospitalName: inv.hospital.name,
      branchName: inv.branch.name,
      branchCity: inv.branch.city,
      items: inv.items.map((i) => ({ id: i.id, description: i.description, qty: i.qty, unitPrice: n(i.unitPrice), amount: n(i.amount) })),
      payments: inv.payments.map((p) => ({ id: p.id, amount: n(p.amount), method: p.method, reference: p.reference, createdAt: p.createdAt })),
    },
    canVoid: VOID_ROLES.includes(member.role as any),
  });
}
