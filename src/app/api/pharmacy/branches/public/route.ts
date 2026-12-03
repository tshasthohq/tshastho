import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const branches = await prisma.pharmacyBranch.findMany({
    where: { isActive: true },
    select: { id: true, name: true, area: true, city: true, pharmacyId: true },
    orderBy: { name: 'asc' },
  });
  return NextResponse.json({ branches });
}
