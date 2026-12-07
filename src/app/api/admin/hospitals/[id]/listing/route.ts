import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/guards';
import { HOSPITAL_TYPES } from '@/lib/hospital-constants';
import { getClientIp, logHospitalAudit } from '@/lib/hospital-access';

type P = { params: Promise<{ id: string }> };

const sv = (n: number) => z.string().trim().max(n);
const link = (re: RegExp, msg: string) => z.union([z.literal(''), z.string().trim().max(500).regex(re, msg)]);
const editSchema = z
  .object({
    name: z.string().trim().min(2).max(150),
    nameBn: sv(150),
    type: z.string().refine((v) => (HOSPITAL_TYPES as readonly string[]).includes(v), 'Invalid hospital type'),
    about: sv(2000),
    phone: sv(20),
    emergencyPhone: sv(20),
    email: z.union([z.literal(''), z.string().trim().email().max(120)]),
    website: link(/^https?:\/\//i, 'Website must start with http(s)://'),
    logo: link(/^(https?:\/\/|\/)/, 'Invalid logo link'),
    coverImage: link(/^(https?:\/\/|\/)/, 'Invalid cover link'),
    address: z.string().trim().min(3).max(300),
    area: sv(80),
    city: z.string().trim().min(2).max(80),
    district: sv(80),
    latitude: z.number().min(-90).max(90).nullable(),
    longitude: z.number().min(-180).max(180).nullable(),
    is24x7: z.boolean(),
    hasEmergency: z.boolean(),
    bedCount: z.number().int().min(0).max(20000).nullable(),
    openTime: sv(10),
    closeTime: sv(10),
    establishedYear: z.number().int().min(1800).max(2100).nullable(),
  })
  .refine((v) => (v.latitude == null) === (v.longitude == null), { message: 'Give both latitude and longitude, or neither' });

async function load(id: string) {
  return prisma.hospital.findFirst({
    where: { id, deletedAt: null, isListing: true },
    include: { branches: { where: { isMain: true, deletedAt: null }, take: 1 } },
  });
}

export async function GET(_req: Request, { params }: P) {
  const { error } = await requireRole(['SUPER_ADMIN']);
  if (error) return error;
  const { id } = await params;
  const h = await load(id);
  const b = h?.branches[0];
  if (!h || !b) return NextResponse.json({ error: 'Listing not found' }, { status: 404 });
  return NextResponse.json({
    listing: {
      slug: h.slug,
      name: h.name,
      nameBn: h.nameBn ?? '',
      type: h.type,
      about: h.about ?? '',
      phone: h.phone ?? '',
      emergencyPhone: b.emergencyPhone ?? '',
      email: h.email ?? '',
      website: h.website ?? '',
      logo: h.logo ?? '',
      coverImage: h.coverImage ?? '',
      address: b.address,
      area: b.area ?? '',
      city: b.city ?? '',
      district: b.district ?? '',
      latitude: b.latitude,
      longitude: b.longitude,
      is24x7: b.is24x7,
      hasEmergency: b.hasEmergency,
      bedCount: b.bedCount,
      openTime: b.openTime ?? '',
      closeTime: b.closeTime ?? '',
      establishedYear: h.establishedYear,
    },
  });
}

export async function PATCH(req: Request, { params }: P) {
  const { error, user } = await requireRole(['SUPER_ADMIN']);
  if (error) return error;
  const { id } = await params;
  try {
    const b = editSchema.parse(await req.json());
    const h = await load(id);
    const br = h?.branches[0];
    if (!h || !br) return NextResponse.json({ error: 'Listing not found' }, { status: 404 });
    const dup = await prisma.hospital.findFirst({
      where: {
        id: { not: h.id },
        deletedAt: null,
        name: { equals: b.name, mode: 'insensitive' },
        branches: { some: { city: { equals: b.city, mode: 'insensitive' } } },
      },
      select: { id: true },
    });
    if (dup) return NextResponse.json({ error: 'Another hospital with this name already exists in ' + b.city }, { status: 409 });
    await prisma.$transaction([
      prisma.hospital.update({
        where: { id: h.id },
        data: {
          name: b.name,
          nameBn: b.nameBn || null,
          type: b.type,
          about: b.about || null,
          website: b.website || null,
          logo: b.logo || null,
          coverImage: b.coverImage || null,
          phone: b.phone || null,
          email: b.email || null,
          establishedYear: b.establishedYear,
        },
      }),
      prisma.hospitalBranch.update({
        where: { id: br.id },
        data: {
          name: b.name,
          address: b.address,
          area: b.area || null,
          city: b.city,
          district: b.district || null,
          latitude: b.latitude,
          longitude: b.longitude,
          phone: b.phone || null,
          emergencyPhone: b.emergencyPhone || null,
          openTime: b.openTime || null,
          closeTime: b.closeTime || null,
          bedCount: b.bedCount,
          is24x7: b.is24x7,
          hasEmergency: b.hasEmergency,
        },
      }),
    ]);
    await logHospitalAudit({
      hospitalId: h.id,
      userId: user.id,
      branchId: br.id,
      action: 'HOSPITAL_LISTING_UPDATED',
      resource: 'Hospital',
      resourceId: h.id,
      ipAddress: getClientIp(req),
      details: { name: b.name, city: b.city },
    });
    return NextResponse.json({ ok: true, slug: h.slug });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: e.issues[0]?.message || 'Invalid input' }, { status: 400 });
    }
    console.error('[ADMIN_LISTING_UPDATE]', e);
    return NextResponse.json({ error: 'Failed to update listing' }, { status: 500 });
  }
}
