import type { HospitalRole } from '@/lib/hospital-access';

export const BED_ROLES: HospitalRole[] = ['OWNER', 'ADMIN', 'BRANCH_MANAGER', 'RECEPTIONIST', 'NURSE', 'DOCTOR'];
export const BED_MANAGE_ROLES: HospitalRole[] = ['OWNER', 'ADMIN', 'BRANCH_MANAGER'];
export const WARD_TYPES = ['GENERAL', 'CABIN', 'ICU', 'CCU', 'NICU', 'HDU', 'EMERGENCY', 'MATERNITY', 'PEDIATRIC', 'SURGERY', 'OTHER'] as const;
