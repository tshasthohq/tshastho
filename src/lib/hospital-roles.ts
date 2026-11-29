// Client-safe copy of the role labels and rules. The server enforces the real rules.
export const ROLE_LABELS: Record<string, string> = {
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

export function needsBranchesUi(role: string): boolean {
  return role !== 'OWNER' && role !== 'ADMIN';
}

export function canManageTargetUi(actorRole: string, targetRole: string): boolean {
  if (actorRole === 'OWNER') return true;
  if (actorRole === 'ADMIN') return targetRole !== 'OWNER' && targetRole !== 'ADMIN';
  return false;
}
