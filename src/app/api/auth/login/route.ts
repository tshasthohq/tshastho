import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyPassword } from '@/lib/auth/password';
import { logSecurity, clientInfo } from '@/lib/diagnostic/security';
import { generateToken, createSession, hashToken } from '@/lib/auth/session';
import { z } from 'zod';

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export async function POST(req: Request) {
  try {
    const body: unknown = await req.json();
    const validatedData = loginSchema.parse(body);

    const user = await prisma.user.findUnique({
      where: { email: validatedData.email },
      omit: { password: false },
    });

    if (!user || !user.password) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    const isValid = await verifyPassword(validatedData.password, user.password);
    if (!isValid) {
    await logSecurity(user.id, 'LOGIN_FAILED', req);
    return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
  }

  if (user.status !== 'APPROVED') {
    return NextResponse.json({ error: 'Account is not approved or is suspended.' }, { status: 403 });
  }

    const token = await generateToken({ id: user.id, email: user.email, role: user.role });
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    // Save session to database
    await prisma.session.create({
      data: {
        userId: user.id,
        token: hashToken(token),
        expiresAt,
        ipAddress: clientInfo(req).ip,
        userAgent: clientInfo(req).ua,
      },
    });

    // Set HttpOnly cookie
    await createSession(user.id, token, expiresAt);
    await logSecurity(user.id, 'LOGIN', req);

    return NextResponse.json({ 
      success: true, 
      user: { id: user.id, name: user.name, email: user.email, role: user.role } 
    });

  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Validation failed', details: error.issues }, { status: 400 });
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
