import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { REPORT_BUCKET, storageClient, reportCtx } from '@/lib/doctor/rx-reports';

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = await reportCtx();
  if (c.err) return c.err;
  const r = await prisma.localRxReport.findUnique({ where: { id } });
  if (!r || r.doctorId !== c.doctor.id) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Not found', 404);
  const sb = storageClient();
  if (!sb) return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Storage is not configured', 500);
  const s = await sb.storage.from(REPORT_BUCKET).createSignedUrl(r.filePath, 300);
  if (s.error || !s.data) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'File not found', 404);
  return NextResponse.json({ success: true, url: s.data.signedUrl, mimeType: r.mimeType }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = await reportCtx();
  if (c.err) return c.err;
  if (c.user.role !== 'DOCTOR') return errorResponse(ErrorCodes.FORBIDDEN, 'Only the doctor can delete a report', 403);
  const r = await prisma.localRxReport.findUnique({ where: { id } });
  if (!r || r.doctorId !== c.doctor.id) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Not found', 404);
  const sb = storageClient();
  if (sb) await sb.storage.from(REPORT_BUCKET).remove([r.filePath]).catch(() => {});
  await prisma.localRxReport.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
