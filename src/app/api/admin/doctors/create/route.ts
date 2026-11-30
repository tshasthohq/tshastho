import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/guards';

const schema = z.object({
  bmdcRegNo: z.string().trim().min(3).max(40),
  fullName: z.string().trim().min(2).max(120),
  specialty: z.string().trim().min(2).max(80),
  degrees: z.string().trim().max(200).optional(),
  chamberAddress: z.string().trim().max(300).optional(),
  district: z.string().trim().max(80).optional(),
  phone: z.string().trim().max(30).optional(),
  email: z.string().trim().max(120).email().optional().or(z.literal('')),
});

export async function POST(req: NextRequest) {
    const auth = await requireRole(['SUPER_ADMIN']);
    if (auth.error) return auth.error;
  let body: unknown;
  try { body = await req.json(); } catch { return NextResponse.json({ success: false, error: 'Invalid JSON' }, { status: 400 }); }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: 'BMDC number, name and specialty are required' }, { status: 400 });
  }
  const d = parsed.data;
  const licenseNumber = d.bmdcRegNo.toUpperCase();
  const exists = await prisma.doctor.findUnique({ where: { licenseNumber }, select: { id: true } });
  if (exists) {
    return NextResponse.json({ success: false, error: 'A doctor with this BMDC number already exists' }, { status: 409 });
  }
  const doctor = await prisma.doctor.create({
    data: {
      licenseNumber,
      fullName: d.fullName,
      specialty: d.specialty,
      degrees: d.degrees || null,
      chamberAddress: d.chamberAddress || null,
      district: d.district || null,
      bookingPhone: d.phone || null,
      email: d.email ? d.email.toLowerCase() : null,
      claimStatus: 'UNCLAIMED',
      source: 'MANUAL',
      experience: 0,
      consultationFee: 0,
    },
    select: { id: true, licenseNumber: true },
  });
  return NextResponse.json({ success: true, doctor });
}
