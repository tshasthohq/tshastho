// Diagnostic-e add kora new ref doctor -> Tshastho doctor directory.
// SAFE RULE: super admin approve na kora porjonto Doctor record toiri hoy na,
// tai public /doctors page-e jawar kono sujog nai. Approve holei Doctor
// directory record toiri hoy (UNCLAIMED, booking bondho, KYC alada).
import { doctorDesignation, stripNamePrefix } from "@/lib/doctor-name";

export const DIRECTORY_STATUS = {
  NOT_SENT: "NOT_SENT", // purano referrer, ekhono pathano hoyni
  PENDING: "PENDING_VERIFICATION",
  APPROVED: "APPROVED",
  REJECTED: "REJECTED",
  EXISTING: "EXISTING", // directory-te age thekei ache, link kora
} as const;

export const cleanDoctorName = (v: any) => stripNamePrefix(String(v || "")).trim();
export const normPhone = (v: any) => String(v || "").replace(/\D/g, "").slice(-10);
export const normLicense = (v: any) => String(v || "").trim().toUpperCase().replace(/\s+/g, "");

// Directory doctor record theke referrer-er name/designation/degree/specialty
// sync — doctor page-e ja name ache, diagnostic-eo thik setai bosbe.
export function syncFromDirectoryDoctor(doc: any) {
  return {
    name: cleanDoctorName(doc?.fullName || doc?.user?.name) || "Doctor",
    designation: doctorDesignation(doc) || null,
    degree: (Array.isArray(doc?.degrees) ? doc.degrees.join(", ") : doc?.degrees) || null,
    specialty: doc?.specialty || null,
    licenseNumber: doc?.licenseNumber || null,
    district: doc?.district || null,
    chamber: doc?.chamberAddress || doc?.hospitalAffiliation || null,
  };
}

const DOC_SELECT = {
  id: true, fullName: true, degrees: true, specialty: true, licenseNumber: true,
  designation: true, district: true, chamberAddress: true, hospitalAffiliation: true,
  bookingPhone: true, claimStatus: true, verificationStatus: true,
  user: { select: { name: true, phone: true } },
  experiences: { select: { designation: true, isCurrent: true, startYear: true }, take: 5 },
} as const;

// Existing directory doctor khuje ber kore: BMDC/license exact, na hole
// phone+name, na hole exact name+degree. Sudhu name mile gele duplicate
// dhora hoy na (ek name-e onek doctor thakte pare) — super admin dekhbe.
export async function findExistingDirectoryDoctor(prisma: any, input: {
  platformDoctorId?: string | null; name: string; phone?: string | null;
  degree?: string | null; licenseNumber?: string | null;
}) {
  if (input.platformDoctorId) {
    const d = await prisma.doctor.findUnique({ where: { id: input.platformDoctorId }, select: DOC_SELECT }).catch(() => null);
    if (d) return d;
  }
  const lic = normLicense(input.licenseNumber);
  if (lic) {
    const d = await prisma.doctor.findFirst({
      where: { licenseNumber: { equals: lic, mode: "insensitive" } }, select: DOC_SELECT,
    }).catch(() => null);
    if (d) return d;
  }
  const clean = cleanDoctorName(input.name);
  if (!clean) return null;
  const sameName: any[] = await prisma.doctor.findMany({
    where: { OR: [
      { fullName: { equals: clean, mode: "insensitive" } },
      { fullName: { equals: `Dr. ${clean}`, mode: "insensitive" } },
      { user: { name: { equals: clean, mode: "insensitive" } } },
    ] },
    take: 10, select: DOC_SELECT,
  }).catch(() => []);
  const phone = normPhone(input.phone);
  if (phone.length >= 10) {
    const byPhone = sameName.find((d) =>
      normPhone(d.bookingPhone) === phone || normPhone(d.user?.phone) === phone);
    if (byPhone) return byPhone;
  }
  const deg = String(input.degree || "").trim().toLowerCase();
  if (deg) {
    const byDegree = sameName.find((d) =>
      String(Array.isArray(d.degrees) ? d.degrees.join(", ") : d.degrees || "").trim().toLowerCase() === deg);
    if (byDegree) return byDegree;
  }
  return null;
}

// Super admin-er jonno possible duplicate list (sudhu name mileche emon).
export async function possibleDuplicates(prisma: any, name: string) {
  const clean = cleanDoctorName(name);
  if (!clean) return [];
  const rows: any[] = await prisma.doctor.findMany({
    where: { OR: [
      { fullName: { contains: clean, mode: "insensitive" } },
      { user: { name: { contains: clean, mode: "insensitive" } } },
    ] },
    take: 5, select: DOC_SELECT,
  }).catch(() => []);
  return rows.map((d) => ({
    id: d.id, name: cleanDoctorName(d.fullName || d.user?.name),
    designation: doctorDesignation(d) || null,
    degree: (Array.isArray(d.degrees) ? d.degrees.join(", ") : d.degrees) || null,
    specialty: d.specialty, licenseNumber: d.licenseNumber, district: d.district,
  }));
}
