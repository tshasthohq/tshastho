import type { HospitalRole } from '@/lib/hospital-access';

export const RX_ROLES: HospitalRole[] = ['OWNER', 'ADMIN', 'BRANCH_MANAGER', 'DOCTOR', 'NURSE', 'PHARMACIST'];

export const DISPENSE_ROLES: HospitalRole[] = ['OWNER', 'ADMIN', 'BRANCH_MANAGER', 'PHARMACIST'];
