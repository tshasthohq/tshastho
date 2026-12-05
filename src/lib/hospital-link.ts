import { prisma } from '@/lib/prisma';

/** 01XXXXXXXXX / +8801XXXXXXXXX / 8801XXXXXXXXX / 1XXXXXXXXX -> all four stored forms. */
export function bdPhoneVariants(raw?: string | null): string[] {
  if (!raw) return [];
  let d = raw.replace(/\D/g, '');
  if (d.startsWith('880')) d = d.slice(3);
  if (d.startsWith('0')) d = d.slice(1);
  if (d.length !== 10 || !d.startsWith('1')) return [];
  return ['0' + d, '+880' + d, '880' + d, d];
}

/** Returns a patient account id only when exactly one active PATIENT account has this phone. */
export async function findPatientUserId(phone?: string | null): Promise<string | null> {
  const variants = bdPhoneVariants(phone);
  if (variants.length === 0) return null;
  try {
    const users = await prisma.user.findMany({
      where: { phone: { in: variants }, isActive: true, role: 'CUSTOMER' },
      select: { id: true },
      take: 2,
    });
    return users.length === 1 ? users[0].id : null;
  } catch (e) {
    console.error('[LINK_PATIENT]', e);
    return null;
  }
}
