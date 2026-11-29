import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getClientIp, logHospitalAudit, requireHospitalAccess } from '@/lib/hospital-access';
import { canManageTarget } from '@/lib/hospital-team';

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string; inviteId: string }> }
) {
  const { id, inviteId } = await params;
  const access = await requireHospitalAccess(id, { roles: ['OWNER', 'ADMIN'] });
  if (access.error) return access.error;
  const { user, member } = access;

  const invite = await prisma.hospitalInvite.findFirst({
    where: { id: inviteId, hospitalId: id, status: 'PENDING' },
    select: { id: true, role: true },
  });
  if (!invite) return NextResponse.json({ error: 'Invite not found' }, { status: 404 });
  if (!canManageTarget(member.role, invite.role)) {
    return NextResponse.json({ error: 'You cannot revoke this invite' }, { status: 403 });
  }

  await prisma.hospitalInvite.update({ where: { id: invite.id }, data: { status: 'REVOKED' } });

  await logHospitalAudit({
    hospitalId: id,
    userId: user.id,
    action: 'HOSPITAL_INVITE_REVOKED',
    resource: 'HospitalInvite',
    resourceId: invite.id,
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ success: true });
}
