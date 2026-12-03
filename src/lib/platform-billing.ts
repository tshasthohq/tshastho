import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth/guards';

export const GRACE_DAYS = 7;
export const PLATFORM_PAY_METHODS = ['CASH', 'BKASH', 'NAGAD', 'BANK', 'OTHER'] as const;

export class HttpErr extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function guardSuperAdmin() {
  const auth = await requireAuth();
  if (auth.error) return { error: auth.error };
  if (auth.user!.role !== 'SUPER_ADMIN') {
    return { error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) };
  }
  return { error: null, userId: auth.user!.id as string };
}

export function addPeriod(from: Date, cycle: string) {
  const d = new Date(from.getTime());
  if (cycle === 'YEARLY') d.setUTCFullYear(d.getUTCFullYear() + 1);
  else d.setUTCMonth(d.getUTCMonth() + 1);
  return d;
}
