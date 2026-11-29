import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/guards';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { getDoctorContext } from '@/lib/auth/doctor-context';
import { REGIONS, getRegion } from '@/lib/region/presets';
import { z } from 'zod';

const codes = REGIONS.map((r) => r.code) as [string, ...string[]];

const validTz = (tz: string) => {
  try { new Intl.DateTimeFormat('en', { timeZone: tz }); return true; } catch { return false; }
};

const schema = z.object({
  regionCode: z.enum(codes),
  currency: z.string().length(3),
  timezone: z.string().refine(validTz, 'Invalid timezone'),
  dateFormat: z.enum(['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD']),
  language: z.string().min(2).max(5),
  defaultBookingMode: z.enum(['SERIAL', 'SLOT']),
  feeCollector: z.enum(['RECEPTION', 'DOCTOR']),
  reportVisitFreeDays: z.coerce.number().int().min(0).max(90),
  agentCommissionEnabled: z.boolean(),
  licenseNumber: z.string().max(60).optional().nullable(),
});

const fromPreset = (code?: string | null) => {
  const r = getRegion(code);
  return {
    regionCode: r.code, currency: r.currency, timezone: r.timezone, dateFormat: r.dateFormat,
    language: r.language, defaultBookingMode: r.bookingMode, feeCollector: r.feeCollector,
    reportVisitFreeDays: r.reportVisitFreeDays, agentCommissionEnabled: false, licenseNumber: null as string | null,
  };
};

export async function GET() {
  const auth = await requireRole(['DOCTOR', 'DOCTOR_STAFF']);
  if (auth.error) return auth.error;
  const doctor = await getDoctorContext(auth.user!);
  if (!doctor) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Doctor not found', 404);
  const row = await prisma.doctorPracticeSettings.findUnique({ where: { doctorId: doctor.id } });
  if (!row) return NextResponse.json({ success: true, saved: false, settings: fromPreset('BD') });
  const { id, doctorId, createdAt, updatedAt, ...settings } = row as any;
  return NextResponse.json({ success: true, saved: true, settings });
}

export async function PUT(req: Request) {
  const auth = await requireRole(['DOCTOR']);
  if (auth.error) return auth.error;
  const doctor = await getDoctorContext(auth.user!);
  if (!doctor) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Doctor not found', 404);
  try {
    const d = schema.parse(await req.json());
    const data = { ...d, currency: d.currency.toUpperCase(), licenseNumber: d.licenseNumber?.trim() || null };
    await prisma.doctorPracticeSettings.upsert({
      where: { doctorId: doctor.id },
      create: { doctorId: doctor.id, ...data },
      update: data,
    });
    return NextResponse.json({ success: true });
  } catch (error: any) {
    if (error instanceof z.ZodError) return errorResponse(ErrorCodes.VALIDATION_ERROR, error.issues[0].message, 400);
    console.error('[PRACTICE_SETTINGS]', error);
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Failed', 500);
  }
}
