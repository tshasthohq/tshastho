import type { HospitalRole } from '@/lib/hospital-access';

export const ER_ROLES: HospitalRole[] = ['OWNER', 'ADMIN', 'BRANCH_MANAGER', 'DOCTOR', 'NURSE', 'RECEPTIONIST'];
export const AMB_ROLES: HospitalRole[] = ['OWNER', 'ADMIN', 'BRANCH_MANAGER', 'NURSE', 'RECEPTIONIST'];
export const INS_ROLES: HospitalRole[] = ['OWNER', 'ADMIN', 'BRANCH_MANAGER', 'ACCOUNTANT', 'RECEPTIONIST'];
export const INS_MANAGE_ROLES: HospitalRole[] = ['OWNER', 'ADMIN', 'BRANCH_MANAGER', 'ACCOUNTANT'];

export const TRIAGE_RANK: Record<string, number> = { RED: 0, ORANGE: 1, YELLOW: 2, GREEN: 3 };
export const ER_ACTIVE = ['WAITING', 'IN_TREATMENT'] as const;

export class ErErr extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}
