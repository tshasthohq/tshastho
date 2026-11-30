import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { REPORT_BUCKET, REPORT_MAX_BYTES, REPORT_EXT, sniffMime, storageClient, reportCtx } from '@/lib/doctor/rx-reports';

export async function GET(req: Request) {
  const c = await reportCtx();
  if (c.err) return c.err;
  const rxId = new URL(req.url).searchParams.get('localPrescriptionId');
  if (!rxId) return errorResponse(ErrorCodes.VALIDATION_ERROR, 'localPrescriptionId required', 400);
  const reports = await prisma.localRxReport.findMany({
    where: { doctorId: c.doctor.id, localPrescriptionId: rxId },
    orderBy: { createdAt: 'desc' },
    select: { id: true, testName: true, note: true, mimeType: true, sizeBytes: true, createdAt: true },
  });
  return NextResponse.json({ success: true, reports });
}

export async function POST(req: Request) {
  const c = await reportCtx();
  if (c.err) return c.err;
  try {
    const fd = await req.formData();
    const file = fd.get('file');
    const rxId = String(fd.get('localPrescriptionId') || '');
    const testName = String(fd.get('testName') || '').trim().slice(0, 120) || null;
    const note = String(fd.get('note') || '').trim().slice(0, 500) || null;
    if (!file || typeof file === 'string') return errorResponse(ErrorCodes.VALIDATION_ERROR, 'No file provided', 400);
    if (file.size === 0 || file.size > REPORT_MAX_BYTES) return errorResponse(ErrorCodes.VALIDATION_ERROR, 'File must be under 5 MB', 413);
    const rx = await prisma.localPrescription.findUnique({ where: { id: rxId }, select: { id: true, doctorId: true } });
    if (!rx || rx.doctorId !== c.doctor.id) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Prescription not found', 404);
    const buf = Buffer.from(await file.arrayBuffer());
    const mime = sniffMime(buf);
    if (!mime) return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Only JPG, PNG, WebP or PDF files are allowed', 400);
    const sb = storageClient();
    if (!sb) return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Storage is not configured', 500);
    const path = 'reports/' + c.doctor.id + '/' + Math.random().toString(36).substring(2) + '_' + Date.now() + '.' + REPORT_EXT[mime];
    const up = await sb.storage.from(REPORT_BUCKET).upload(path, buf, { contentType: mime, upsert: false });
    if (up.error) { console.error('[RX_REPORT_UPLOAD]', up.error.message); return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Upload failed', 502); }
    try {
      const r = await prisma.localRxReport.create({ data: { doctorId: c.doctor.id, localPrescriptionId: rx.id, testName, note, filePath: path, mimeType: mime, sizeBytes: file.size, uploadedById: c.user.id } });
      return NextResponse.json({ success: true, id: r.id }, { status: 201 });
    } catch (e) {
      await sb.storage.from(REPORT_BUCKET).remove([path]);
      throw e;
    }
  } catch (e) {
    console.error('[RX_REPORT_POST]', e);
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Failed', 500);
  }
}
