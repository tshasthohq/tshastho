import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/guards';
import { getDoctorContext } from '@/lib/auth/doctor-context';
import { errorResponse, ErrorCodes } from '@/lib/errors';

// Rx Settings A-to-Z, saved per doctor in User.permissions.rxSettings (existing Json
// column — no schema change / db push). Other permission keys are preserved untouched.
const BOOLS = ['header','footer','onlyMedTest','showBranding','showTee','showQr','showSignature','showChamber','showVerified','showGreeting','showWarning','showFollowUp','showAdvice'];
const TEXTS = ['diseasesBn','diseasesEn','emotionBn','emotionEn','warningBn','warningEn','adviceBn','adviceEn'];
function clean(raw: any) {
  const o: any = {};
  o.lang = raw?.lang === 'en' ? 'en' : 'bn';
  o.patientLang = raw?.patientLang === 'en' ? 'en' : 'bn';
  for (const k of BOOLS) o[k] = raw?.[k] !== false && !(k === 'onlyMedTest' && raw?.onlyMedTest !== true);
  if (raw?.onlyMedTest === true) { o.onlyMedTest = true; o.header = false; o.footer = false; }
  o.topGapMm = Math.min(80, Math.max(0, Number(raw?.topGapMm) || 0));
  o.bottomGapMm = Math.min(80, Math.max(0, Number(raw?.bottomGapMm) || 0));
  for (const k of TEXTS) o[k] = String(raw?.[k] || '').slice(0, 1000);
  o.density = ['normal','dense'].includes(raw?.density) ? raw.density : 'auto';
  o.paper = 'A4';
  return o;
}
export async function GET() {
  const auth = await requireRole(['DOCTOR', 'DOCTOR_STAFF', 'SUPER_ADMIN']);
  if (auth.error) return auth.error;
  const doctor = await getDoctorContext(auth.user!);
  if (!doctor) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Doctor not found', 404);
  const ownerId = doctor.userId || auth.user!.id;
  const user = await prisma.user.findUnique({ where: { id: ownerId }, select: { permissions: true } });
  const saved = (user?.permissions as any)?.rxSettings;
  return NextResponse.json({ success: true, saved: !!saved, settings: saved ? clean(saved) : null });
}
export async function PUT(req: Request) {
  const auth = await requireRole(['DOCTOR', 'SUPER_ADMIN']);
  if (auth.error) return auth.error;
  const doctor = await getDoctorContext(auth.user!);
  if (!doctor) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Doctor not found', 404);
  const ownerId = doctor.userId || auth.user!.id;
  const user = await prisma.user.findUnique({ where: { id: ownerId }, select: { permissions: true } });
  const permissions = { ...((user?.permissions as any) || {}), rxSettings: clean(await req.json().catch(() => ({}))) };
  await prisma.user.update({ where: { id: ownerId }, data: { permissions } });
  return NextResponse.json({ success: true, settings: permissions.rxSettings });
}
