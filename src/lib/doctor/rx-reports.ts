import { createClient } from '@supabase/supabase-js';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/guards';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { getDoctorContext } from '@/lib/auth/doctor-context';

export const REPORT_BUCKET = 'tshastho_private_docs';
export const REPORT_MAX_BYTES = 5 * 1024 * 1024;
export const REPORT_EXT: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'application/pdf': 'pdf' };

export function sniffMime(b: Buffer): string | null {
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b.length > 4 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'image/png';
  if (b.length > 4 && b.toString('latin1', 0, 4) === '%PDF') return 'application/pdf';
  if (b.length > 12 && b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') return 'image/webp';
  return null;
}

export function storageClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key || url.includes('dummy')) return null;
  return createClient(url, key);
}

export async function reportCtx(): Promise<any> {
  const auth = await requireRole(['DOCTOR', 'DOCTOR_STAFF']);
  if (auth.error) return { err: auth.error };
  const user = auth.user!;
  const doctor = await getDoctorContext(user);
  if (!doctor) return { err: errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Doctor not found', 404) };
  if (user.role === 'DOCTOR_STAFF') {
    const staff = await prisma.doctorStaff.findUnique({ where: { userId: user.id } });
    const perms: any = (staff && staff.permissions) || {};
    if (!staff || staff.status !== 'ACTIVE' || perms.canViewPatients !== true) {
      return { err: errorResponse(ErrorCodes.FORBIDDEN, 'No permission', 403) };
    }
  }
  return { user, doctor };
}
