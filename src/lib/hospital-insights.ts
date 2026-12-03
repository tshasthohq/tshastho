import type { HospitalRole } from '@/lib/hospital-access';

export const ANALYTICS_ROLES: HospitalRole[] = ['OWNER', 'ADMIN', 'BRANCH_MANAGER', 'ACCOUNTANT'];
export const HISTORY_ROLES: HospitalRole[] = ['OWNER', 'ADMIN', 'BRANCH_MANAGER', 'RECEPTIONIST', 'DOCTOR', 'NURSE'];

export const dhakaDate = (d: Date) => new Date(d.getTime() + 6 * 3600 * 1000).toISOString().slice(0, 10);
export const dayStart = (s: string) => new Date(`${s}T00:00:00+06:00`);
export const dayEnd = (s: string) => new Date(`${s}T23:59:59.999+06:00`);
export const isDate = (s: string | null): s is string => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s);
