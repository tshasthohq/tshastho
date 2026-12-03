import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/auth/guards';

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;
  const orders = await prisma.hospitalLabOrder.findMany({
    where: { patientUserId: auth.user!.id, status: { not: 'CANCELLED' } },
    orderBy: { createdAt: 'desc' },
    take: 50,
    include: {
      hospital: { select: { name: true } },
      branch: { select: { name: true } },
      items: { orderBy: { testName: 'asc' } },
    },
  });
  return NextResponse.json({
    orders: orders.map((o) => ({
      id: o.id,
      orderNo: o.orderNo,
      hospitalName: o.hospital.name,
      branchName: o.branch.name,
      doctorName: o.doctorName,
      status: o.status,
      createdAt: o.createdAt,
      completedAt: o.completedAt,
      items: o.items.map((i) => ({
        id: i.id,
        testName: i.testName,
        unit: i.unit,
        referenceRange: i.referenceRange,
        resultValue: i.resultValue,
        isAbnormal: i.isAbnormal,
        remarks: i.remarks,
      })),
    })),
  });
}
