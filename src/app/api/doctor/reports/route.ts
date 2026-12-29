import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/guards';
import { getDoctorContext } from '@/lib/auth/doctor-context';
import { errorResponse, ErrorCodes } from '@/lib/errors';

// Doctor Reports: personal reports stored in User.permissions.doctorReports
// (existing Json column, no db push). Diagnostic-linked reports reuse the real
// DiagnosticOrderItem rows: a doctor is linked when a DiagnosticReferrer has
// platformDoctorId = doctor.id or licenseNumber = doctor.licenseNumber.
const IMG = /(echo|ecg|ekg|usg|ultrasound|ultrasono|sono|x-?ray|\bct\b|\bmri\b|doppler|mammo|dexa)/i;
const clean = (r: any) => ({
  id: String(r?.id || Math.random().toString(36).slice(2) + Date.now()),
  patientName: String(r?.patientName || '').slice(0, 120),
  age: String(r?.age || '').slice(0, 20), sex: String(r?.sex || '').slice(0, 20),
  phone: String(r?.phone || '').replace(/[^\d+]/g, '').slice(0, 15),
  refBy: String(r?.refBy || '').slice(0, 160),
  category: ['Cardiology','Sonology','Radiology','Other'].includes(r?.category) ? r.category : 'Other',
  title: String(r?.title || 'Report').slice(0, 160),
  findings: String(r?.findings || '').slice(0, 12000),
  impression: String(r?.impression || '').slice(0, 4000),
  status: r?.status === 'VERIFIED' ? 'VERIFIED' : 'DRAFT',
  createdAt: r?.createdAt || new Date().toISOString(),
  verifiedAt: r?.status === 'VERIFIED' ? (r?.verifiedAt || new Date().toISOString()) : null,
});
async function ctx() {
  const auth = await requireRole(['DOCTOR', 'DOCTOR_STAFF', 'SUPER_ADMIN']);
  if (auth.error) return { err: auth.error };
  const doctor = await getDoctorContext(auth.user!);
  if (!doctor) return { err: errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Doctor not found', 404) };
  return { auth, doctor, ownerId: doctor.userId || auth.user!.id };
}
async function loadPersonal(ownerId: string) {
  const u = await prisma.user.findUnique({ where: { id: ownerId }, select: { permissions: true } });
  const list = (u?.permissions as any)?.doctorReports;
  return { perms: (u?.permissions as any) || {}, list: Array.isArray(list) ? list.map(clean) : [] };
}
async function savePersonal(ownerId: string, perms: any, list: any[]) {
  await prisma.user.update({ where: { id: ownerId }, data: { permissions: { ...perms, doctorReports: list.slice(0, 300) } } });
}
export async function GET() {
  const c: any = await ctx(); if (c.err) return c.err;
  const { perms, list } = await loadPersonal(c.ownerId);
  const refs = await prisma.diagnosticReferrer.findMany({
    where: { OR: [{ platformDoctorId: c.doctor.id }, ...(c.doctor.licenseNumber ? [{ licenseNumber: c.doctor.licenseNumber }] : [])] },
    select: { id: true, diagnosticId: true, diagnostic: { select: { centerName: true } } },
  });
  let linked: any[] = [];
  if (refs.length) {
    const items = await prisma.diagnosticOrderItem.findMany({
      where: { order: { referrerId: { in: refs.map(r => r.id) }, status: { not: 'CANCELLED' } } },
      orderBy: { id: 'desc' }, take: 200,
      include: { order: { include: { patient: true, diagnostic: { select: { centerName: true, address: true, phone: true } } } } },
    });
    linked = items.filter((it: any) => IMG.test(it.testName + ' ' + it.testCode)).map((it: any) => ({
      itemId: it.id, orderNo: it.order.orderNo, center: it.order.diagnostic.centerName,
      patientName: it.order.patient?.name, age: it.order.patient?.age, sex: it.order.patient?.gender,
      testName: it.testName, testCode: it.testCode, status: it.status,
      results: it.results, interpretation: it.interpretation, verifiedBy: it.verifiedBy, verifiedAt: it.verifiedAt,
    }));
  }
  const doc = await prisma.doctor.findUnique({ where: { id: c.doctor.id }, select: { fullName: true, degrees: true, designation: true, specialty: true, licenseNumber: true, chamberAddress: true, signatureUrl: true, user: { select: { name: true } } } });
  return NextResponse.json({ success: true, personal: list, linked, linkedCenters: [...new Set(refs.map(r => r.diagnostic.centerName))], linkAccepted: !!(perms as any)?.reportLinkAccepted, doctor: doc }, { headers: { 'Cache-Control': 'no-store' } });
}
export async function POST(req: Request) {
  const c: any = await ctx(); if (c.err) return c.err;
  const b = await req.json().catch(() => ({}));
  if (b.action === 'diagnostic') {
    // Write/verify a diagnostic-linked report item (same rows diagnostic lab uses).
    const refs = await prisma.diagnosticReferrer.findMany({ where: { OR: [{ platformDoctorId: c.doctor.id }, ...(c.doctor.licenseNumber ? [{ licenseNumber: c.doctor.licenseNumber }] : [])] }, select: { id: true } });
    const item = await prisma.diagnosticOrderItem.findFirst({ where: { id: String(b.itemId || ''), order: { referrerId: { in: refs.map(r => r.id) } } } });
    if (!item) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Linked report not found', 404);
    const findings = String(b.findings || '').slice(0, 12000);
    if (item.status === 'VERIFIED') return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Verified report lock — age Reopen korun', 409);
    if (!findings.trim() || findings.includes('[__]') || String(b.impression || '').includes('[__]')) return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Findings likhun, [__] fill korun', 400);
    const doc = await prisma.doctor.findUnique({ where: { id: c.doctor.id }, select: { fullName: true, degrees: true, designation: true, licenseNumber: true, signatureUrl: true, user: { select: { name: true } } } });
    const name = doc?.fullName || doc?.user?.name || 'Doctor';
    const verify = b.verify === true;
    const updated = await prisma.diagnosticOrderItem.update({
      where: { id: item.id },
      data: {
        results: [{ name: item.testName, value: findings, text: true }] as any,
        interpretation: String(b.impression || '').slice(0, 4000) || null,
        status: verify ? 'VERIFIED' : 'RESULT_ENTERED',
        resultEnteredAt: new Date(), resultEnteredBy: name,
        verifiedAt: verify ? new Date() : null, verifiedBy: verify ? name : null,
        signers: { ...((item.signers as any) || {}), pathologist: { name, degree: doc?.degrees, designation: doc?.designation, regNo: doc?.licenseNumber, signatureUrl: doc?.signatureUrl, role: 'REPORTING_DOCTOR' } } as any,
        reportVersion: { increment: 1 },
      },
    });
    return NextResponse.json({ success: true, status: updated.status });
  }
  const { perms, list } = await loadPersonal(c.ownerId);
  if (b.action === 'reopen') {
    if (b.itemId) {
      const refs = await prisma.diagnosticReferrer.findMany({ where: { OR: [{ platformDoctorId: c.doctor.id }, ...(c.doctor.licenseNumber ? [{ licenseNumber: c.doctor.licenseNumber }] : [])] }, select: { id: true } });
      const item = await prisma.diagnosticOrderItem.findFirst({ where: { id: String(b.itemId), order: { referrerId: { in: refs.map(r => r.id) } } } });
      if (!item) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Linked report not found', 404);
      await prisma.diagnosticOrderItem.update({ where: { id: item.id }, data: { status: 'RESULT_ENTERED', verifiedAt: null, verifiedBy: null, reportVersion: { increment: 1 } } });
      return NextResponse.json({ success: true, status: 'RESULT_ENTERED' });
    }
    const i = list.findIndex((x: any) => x.id === String(b.id || ''));
    if (i < 0) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Report not found', 404);
    list[i] = { ...list[i], status: 'DRAFT', verifiedAt: null };
    await savePersonal(c.ownerId, perms, list);
    return NextResponse.json({ success: true, report: list[i] });
  }
  if (b.action === 'acceptLink') { await prisma.user.update({ where: { id: c.ownerId }, data: { permissions: { ...perms, reportLinkAccepted: true } } }); return NextResponse.json({ success: true }); }
  const r = clean(b.report || b);
  if (!r.patientName.trim() || !r.findings.trim()) return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Patient name + findings lagbe', 400);
  if (r.findings.includes('[__]') || r.impression.includes('[__]')) return errorResponse(ErrorCodes.VALIDATION_ERROR, '[__] placeholder fill korun, faka rekhe save/verify hobe na', 400);
  const existing = list.find((x: any) => x.id === r.id);
  if (existing?.status === 'VERIFIED') return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Verified report lock — age Reopen korun', 409);
  const i = list.findIndex((x: any) => x.id === r.id);
  if (i >= 0) list[i] = { ...list[i], ...r }; else list.unshift(r);
  await savePersonal(c.ownerId, perms, list);
  return NextResponse.json({ success: true, report: r });
}
export async function DELETE(req: Request) {
  const c: any = await ctx(); if (c.err) return c.err;
  const id = new URL(req.url).searchParams.get('id') || '';
  const { perms, list } = await loadPersonal(c.ownerId);
  await savePersonal(c.ownerId, perms, list.filter((x: any) => x.id !== id));
  return NextResponse.json({ success: true });
}
