import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/auth/guards';
import { errorResponse, ErrorCodes } from '@/lib/errors';

const money = z.coerce.number().min(0).max(100000000);
const limit = z.coerce.number().int().min(-1).max(100000);
const schema = z.object({
  name: z.string().trim().min(2).max(60).optional(),
  description: z.string().trim().max(200).optional(),
  priceMonthly: money.optional(),
  priceYearly: money.optional(),
  maxBranches: limit.optional(),
  maxDoctors: limit.optional(),
  maxStaff: limit.optional(),
  sortOrder: z.coerce.number().int().min(0).max(1000).optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ planId: string }> }) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;
  if (auth.user!.role !== 'SUPER_ADMIN') return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const { planId } = await params;
  try {
    const data = schema.parse(await req.json());
    if (Object.keys(data).length === 0) return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Nothing to update', 400);
    await prisma.hospitalPlan.update({ where: { id: planId }, data });
    return NextResponse.json({ success: true });
  } catch (error: any) {
    if (error instanceof z.ZodError) return errorResponse(ErrorCodes.VALIDATION_ERROR, error.issues[0].message, 400);
    if (error?.code === 'P2025') return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Plan not found', 404);
    console.error('[HOSPITAL_PLAN_EDIT]', error);
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Could not update plan', 500);
  }
}
