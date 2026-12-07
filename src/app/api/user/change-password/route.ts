import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/auth/guards';
import { hashPassword, validatePassword, verifyPassword } from '@/lib/auth/password';

// POST /api/user/change-password { currentPassword?, newPassword }
export async function POST(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;
  try {
    const { currentPassword, newPassword } = await req.json().catch(() => ({}));
    const policy = validatePassword(newPassword);
    if (policy) return NextResponse.json({ message: policy }, { status: 400 });
    const user = await prisma.user.findUnique({ where: { id: auth.user!.id }, select: { password: true } });
    if (!user) return NextResponse.json({ message: 'User not found' }, { status: 404 });
    if (user.password) {
      if (typeof currentPassword !== 'string' || !(await verifyPassword(currentPassword, user.password))) {
        return NextResponse.json({ message: 'Current password is wrong' }, { status: 400 });
      }
      if (currentPassword === newPassword) return NextResponse.json({ message: 'New password must be different' }, { status: 400 });
    }
    await prisma.user.update({ where: { id: auth.user!.id }, data: { password: await hashPassword(newPassword) } });
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error('[USER_CHANGE_PASSWORD]', e);
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}
