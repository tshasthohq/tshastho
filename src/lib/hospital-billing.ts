import type { HospitalRole } from '@/lib/hospital-access';

export const BILLING_ROLES: HospitalRole[] = ['OWNER', 'ADMIN', 'BRANCH_MANAGER', 'ACCOUNTANT', 'RECEPTIONIST'];
export const VOID_ROLES: HospitalRole[] = ['OWNER', 'ADMIN', 'BRANCH_MANAGER', 'ACCOUNTANT'];
export const PAY_METHODS = ['CASH', 'BKASH', 'NAGAD', 'CARD', 'BANK', 'OTHER'] as const;

export const toCents = (n: { toString(): string } | number | string) => Math.round(Number(n.toString()) * 100);
export const fromCents = (c: number) => (c / 100).toFixed(2);
export function invoiceStatus(totalC: number, paidC: number): 'OPEN' | 'PARTIAL' | 'PAID' {
  if (paidC >= totalC) return 'PAID';
  return paidC > 0 ? 'PARTIAL' : 'OPEN';
}
