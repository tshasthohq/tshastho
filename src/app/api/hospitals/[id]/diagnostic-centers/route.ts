import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireHospitalAccess } from '@/lib/hospital-access';
import { LAB_ORDER_ROLES } from '@/lib/hospital-lab';

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireHospitalAccess(id, { roles: LAB_ORDER_ROLES });
  if (access.error) return access.error;
  try {
    const q = (new URL(req.url).searchParams.get('q') || '').trim().slice(0, 60);
    const centers = await prisma.diagnostic.findMany({
      where: {
        user: { isActive: true },
        ...(q
          ? {
              OR: [
                { centerName: { contains: q, mode: 'insensitive' } },
                { city: { contains: q, mode: 'insensitive' } },
                { area: { contains: q, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      select: { id: true, centerName: true, city: true, area: true, phone: true, isOpen: true },
      orderBy: { centerName: 'asc' },
      take: 20,
    });
    return NextResponse.json({ centers });
  } catch (e) {
    console.error('[HOSP_CENTERS]', e);
    return NextResponse.json({ error: 'Failed to load centers' }, { status: 500 });
  }
}
