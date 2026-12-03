import { prisma } from "@/lib/prisma";

// True only for the pharmacy that received the order (owner or its staff) and the super admin.
export async function canManagePharmacyOrder(
  user: { id: string; role: string; parentPharmacyId?: string | null },
  pharmacyId: string,
) {
  if (user.role === "SUPER_ADMIN") return true;
  if (user.role !== "PHARMACY_OWNER" && user.role !== "PHARMACY_STAFF") return false;
  if (user.parentPharmacyId === pharmacyId) return true;

  const owned = await prisma.pharmacy.findFirst({
    where: { id: pharmacyId, userId: user.id },
    select: { id: true },
  });
  return Boolean(owned);
}
