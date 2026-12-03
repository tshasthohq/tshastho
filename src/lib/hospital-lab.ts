import type { HospitalRole } from '@/lib/hospital-access';

export const LAB_ORDER_ROLES: HospitalRole[] = ['OWNER', 'ADMIN', 'BRANCH_MANAGER', 'DOCTOR', 'NURSE', 'RECEPTIONIST', 'LAB_STAFF'];
export const LAB_RESULT_ROLES: HospitalRole[] = ['OWNER', 'ADMIN', 'BRANCH_MANAGER', 'LAB_STAFF'];
export const LAB_CATALOG_ROLES: HospitalRole[] = ['OWNER', 'ADMIN', 'BRANCH_MANAGER', 'LAB_STAFF'];

export const hasRole = (role: string, list: HospitalRole[]) => (list as string[]).includes(role);

export class LabErr extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}
