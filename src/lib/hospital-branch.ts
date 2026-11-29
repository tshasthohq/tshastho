import { z } from 'zod';
import type { Prisma } from '@prisma/client';

const str = (max: number) => z.string().trim().max(max);
const time = z
  .string()
  .trim()
  .refine((v) => v === '' || /^([01]\d|2[0-3]):[0-5]\d$/.test(v), 'Time must be HH:MM');

const fields = {
  name: str(100).min(2),
  address: str(300).min(5),
  city: str(100).min(2),
  area: str(100),
  district: str(100),
  phone: str(20),
  emergencyPhone: str(20),
  bedCount: z.number().int().min(0).max(100000).nullable(),
  is24x7: z.boolean(),
  hasEmergency: z.boolean(),
  openTime: time,
  closeTime: time,
  latitude: z.number().min(-90).max(90).nullable(),
  longitude: z.number().min(-180).max(180).nullable(),
};

export const branchCreateSchema = z.strictObject({
  name: fields.name,
  address: fields.address,
  city: fields.city,
  area: fields.area.optional(),
  district: fields.district.optional(),
  phone: fields.phone.optional(),
  emergencyPhone: fields.emergencyPhone.optional(),
  bedCount: fields.bedCount.optional(),
  is24x7: fields.is24x7.optional(),
  hasEmergency: fields.hasEmergency.optional(),
  openTime: fields.openTime.optional(),
  closeTime: fields.closeTime.optional(),
  latitude: fields.latitude.optional(),
  longitude: fields.longitude.optional(),
});

export const branchPatchSchema = z
  .strictObject({ ...fields, isActive: z.boolean() })
  .partial();

export type BranchPatch = z.infer<typeof branchPatchSchema>;

export const nul = (v: string | undefined) => (v === undefined ? undefined : v === '' ? null : v);

export function toBranchData(b: BranchPatch): Prisma.HospitalBranchUpdateInput {
  const d: Prisma.HospitalBranchUpdateInput = {};
  if (b.name !== undefined) d.name = b.name;
  if (b.address !== undefined) d.address = b.address;
  if (b.city !== undefined) d.city = b.city;
  if (b.area !== undefined) d.area = nul(b.area);
  if (b.district !== undefined) d.district = nul(b.district);
  if (b.phone !== undefined) d.phone = nul(b.phone);
  if (b.emergencyPhone !== undefined) d.emergencyPhone = nul(b.emergencyPhone);
  if (b.bedCount !== undefined) d.bedCount = b.bedCount;
  if (b.is24x7 !== undefined) d.is24x7 = b.is24x7;
  if (b.hasEmergency !== undefined) d.hasEmergency = b.hasEmergency;
  if (b.openTime !== undefined) d.openTime = nul(b.openTime);
  if (b.closeTime !== undefined) d.closeTime = nul(b.closeTime);
  if (b.latitude !== undefined) d.latitude = b.latitude;
  if (b.longitude !== undefined) d.longitude = b.longitude;
  if (b.isActive !== undefined) d.isActive = b.isActive;
  return d;
}

export const branchSelect = {
  id: true,
  name: true,
  code: true,
  address: true,
  area: true,
  city: true,
  district: true,
  phone: true,
  emergencyPhone: true,
  bedCount: true,
  is24x7: true,
  hasEmergency: true,
  isMain: true,
  isActive: true,
  openTime: true,
  closeTime: true,
  latitude: true,
  longitude: true,
} as const;
