import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/auth/guards';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { DEFAULT_PLANS } from '@/lib/hospital-plans';

const money = z.coerce.number().min(0).max(100000000);
const limit = z.coerce.number().int().min(-1).max(100000);
const createSchema = z.object({
  code: z.string().trim().regex(/^[A-Z0-9_]{2,30}$/, 'Code: capital letters, digits, underscore (2-30)'),
  name: z.string().trim().min(2).max(60),
  description: z.string().trim().max(200).optional(),
  priceMonthly: money,
  priceYearly: money,
  maxBranches: limit,
  maxDoctors: limit,
  maxStaff: limit,
  sortOrder: z.coerce.number().int().min(0).max(1000).default(0),
});

async function guard() {
  const auth = await requireAuth();
  if (auth.error) return { error: auth.error };
  if (auth.user!.role !== 'SUPER_ADMIN') return { error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) };
  return { error: null };
}

export async function GET() {
  const g = await guard();
  if (g.error) return g.error;
  const plans = await prisma.hospitalPlan.findMany({
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    include: { _count: { select: { subscriptions: true } } },
  });
  return NextResponse.json({
    plans: plans.map((p) => ({
      id: p.id,
      code: p.code,
      name: p.name,
      description: p.description,
      priceMonthly: Number(p.priceMonthly),
      priceYearly: Number(p.priceYearly),
      maxBranches: p.maxBranches,
      maxDoctors: p.maxDoctors,
      maxStaff: p.maxStaff,
      isActive: p.isActive,
      sortOrder: p.sortOrder,
      subscribers: p._count.subscriptions,
    })),
  });
}

export async function POST(req: Request) {
  const g = await guard();
  if (g.error) return g.error;
  try {
    const body = await req.json();
    if (body?.seedDefaults === true) {
      const r = await prisma.hospitalPlan.createMany({ data: DEFAULT_PLANS, skipDuplicates: true });
      return NextResponse.json({ success: true, created: r.count }, { status: 201 });
    }
    const data = createSchema.parse(body);
    const plan = await prisma.hospitalPlan.create({ data, select: { id: true } });
    return NextResponse.json({ success: true, plan }, { status: 201 });
  } catch (error: any) {
    if (error instanceof z.ZodError) return errorResponse(ErrorCodes.VALIDATION_ERROR, error.issues[0].message, 400);
    if (error?.code === 'P2002') return errorResponse(ErrorCodes.CONFLICT, 'A plan with this code already exists', 409);
    console.error('[HOSPITAL_PLAN]', error);
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Could not save plan', 500);
  }
}
