import crypto from 'crypto';

export const ROLE_VALUES = [
  'OWNER', 'ADMIN', 'BRANCH_MANAGER', 'DOCTOR', 'NURSE',
  'RECEPTIONIST', 'ACCOUNTANT', 'LAB_STAFF', 'PHARMACIST',
] as const;

export type MemberRole = (typeof ROLE_VALUES)[number];

export const ROLE_LABELS: Record<MemberRole, string> = {
  OWNER: 'Owner',
  ADMIN: 'Admin',
  BRANCH_MANAGER: 'Branch Manager',
  DOCTOR: 'Doctor',
  NURSE: 'Nurse',
  RECEPTIONIST: 'Receptionist',
  ACCOUNTANT: 'Accountant',
  LAB_STAFF: 'Lab Staff',
  PHARMACIST: 'Pharmacist',
};

const FULL_BRANCH_ROLES: string[] = ['OWNER', 'ADMIN'];

export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

/** Owner can assign any role. Admin cannot create Owners or Admins. Others cannot assign. */
export function assignableRoles(actorRole: string): MemberRole[] {
  if (actorRole === 'OWNER') return [...ROLE_VALUES];
  if (actorRole === 'ADMIN') return ROLE_VALUES.filter((r) => r !== 'OWNER' && r !== 'ADMIN');
  return [];
}

/** Owner manages everyone. Admin manages only roles below Admin. */
export function canManageTarget(actorRole: string, targetRole: string): boolean {
  if (actorRole === 'OWNER') return true;
  if (actorRole === 'ADMIN') return targetRole !== 'OWNER' && targetRole !== 'ADMIN';
  return false;
}

/** Owner and Admin see every branch. Everyone else must be limited to chosen branches. */
export function needsBranches(role: string): boolean {
  return !FULL_BRANCH_ROLES.includes(role);
}

export function hashInviteToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function newInviteToken() {
  const token = crypto.randomBytes(32).toString('hex');
  return { token, tokenHash: hashInviteToken(token) };
}
