import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { canAccessBranch, requireHospitalAccess } from '@/lib/hospital-access';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { BED_MANAGE_ROLES, WARD_TYPES } from '@/lib/hospital-beds';

const schema = z.object({
  branchId: z.string().min(1),
  name: z.string().trim().min(2).max(60),
  type: z.enum(WARD_TYPES).default('GENERAL'),
  floor: z.string().trim().max(20).optional(),
});

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireHospitalAccess(id, { roles: BED_MANAGE_ROLES });
  if (access.error) return access.error;
  const { member } = access;
  try {
    const data = schema.parse(await req.json());
    if (!canAccessBranch(member, data.branchId)) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Not found', 404);
    const branch = await prisma.hospitalBranch.findFirst({
      where: { id: data.branchId, hospitalId: id, deletedAt: null, isActive: true },
      select: { id: true },
    });
    if (!branch) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Branch not found', 404);
    const ward = await prisma.hospitalWard.create({
      data: { hospitalId: id, branchId: data.branchId, name: data.name, type: data.type, floor: data.floor || null },
      select: { id: true },
    });
    return NextResponse.json({ success: true, ward }, { status: 201 });
  } catch (error: any) {
    if (error instanceof z.ZodError) return errorResponse(ErrorCodes.VALIDATION_ERROR, error.issues[0].message, 400);
    if (error?.code === 'P2002') return errorResponse(ErrorCodes.CONFLICT, 'A ward with this name already exists in this branch', 409);
    console.error('[HOSPITAL_WARD]', error);
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Could not create ward', 500);
  }
}
