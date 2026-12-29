import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth/guards";
import { prisma } from "@/lib/prisma";
import {
  DIRECTORY_STATUS, cleanDoctorName, normLicense, possibleDuplicates, syncFromDirectoryDoctor,
} from "@/lib/diagnostic/doctor-directory";

// Super admin: diagnostic theke asha new doctor verification queue.
// Approve na kora porjonto Doctor record nai, tai public-eo nai.
export async function GET(req: Request) {
  const auth = await requireRole(["SUPER_ADMIN"]);
  if (auth.error) return auth.error;
  const sp = new URL(req.url).searchParams;
  const status = sp.get("status") || DIRECTORY_STATUS.PENDING;
  const rows: any[] = await prisma.diagnosticReferrer.findMany({
    where: { type: "DOCTOR", directoryStatus: status },
    orderBy: { directorySubmittedAt: "desc" },
    take: 100,
    include: { diagnostic: { select: { centerName: true, city: true, phone: true } } },
  });
  const submissions = [];
  for (const r of rows) {
    submissions.push({
      ...r,
      commissionMode: undefined, commissionValue: undefined, notes: undefined, portalToken: undefined,
      possibleDuplicates: status === DIRECTORY_STATUS.PENDING || status === DIRECTORY_STATUS.NOT_SENT
        ? await possibleDuplicates(prisma, r.name) : [],
    });
  }
  const counts: any[] = await prisma.diagnosticReferrer.groupBy({
    by: ["directoryStatus"], where: { type: "DOCTOR" }, _count: { _all: true },
  }).catch(() => []);
  return NextResponse.json({
    success: true, submissions,
    summary: Object.fromEntries(counts.map((c) => [c.directoryStatus, c._count._all])),
  });
}

const schema = z.object({
  id: z.string().min(1),
  action: z.enum(["APPROVE", "REJECT", "LINK_EXISTING", "REOPEN"]),
  // Approve-er somoy super admin thik kore dite parbe
  name: z.string().trim().min(2).optional(),
  designation: z.string().max(60).nullable().optional(),
  degree: z.string().nullable().optional(),
  specialty: z.string().trim().min(2).optional(),
  licenseNumber: z.string().trim().min(2).max(40).optional(),
  district: z.string().nullable().optional(),
  chamber: z.string().nullable().optional(),
  phone: z.string().nullable().optional(),
  existingDoctorId: z.string().optional(),
  reason: z.string().max(300).optional(),
});

export async function PATCH(req: Request) {
  const auth = await requireRole(["SUPER_ADMIN"]);
  if (auth.error) return auth.error;
  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ message: "Invalid data" }, { status: 400 });
  const d = parsed.data;
  const ref: any = await prisma.diagnosticReferrer.findUnique({
    where: { id: d.id },
    include: { diagnostic: { select: { centerName: true, city: true } } },
  });
  if (!ref || ref.type !== "DOCTOR") return NextResponse.json({ message: "Not found" }, { status: 404 });

  if (d.action === "REJECT") {
    if (!d.reason?.trim()) return NextResponse.json({ message: "Reject reason din" }, { status: 400 });
    const updated = await prisma.diagnosticReferrer.update({
      where: { id: ref.id },
      data: { directoryStatus: DIRECTORY_STATUS.REJECTED, directoryNote: d.reason.trim(), directoryReviewedAt: new Date() },
    });
    return NextResponse.json({ success: true, referrer: updated, message: "Rejected. Public page-e jabe na." });
  }
  if (d.action === "REOPEN") {
    const updated = await prisma.diagnosticReferrer.update({
      where: { id: ref.id },
      data: { directoryStatus: DIRECTORY_STATUS.PENDING, directoryNote: null, directorySubmittedAt: new Date() },
    });
    return NextResponse.json({ success: true, referrer: updated });
  }

  // LINK_EXISTING: duplicate hole notun record na baniye purano directory doctor-e link
  if (d.action === "LINK_EXISTING") {
    if (!d.existingDoctorId) return NextResponse.json({ message: "Existing doctor select korun" }, { status: 400 });
    const doc: any = await prisma.doctor.findUnique({
      where: { id: d.existingDoctorId },
      select: {
        id: true, fullName: true, degrees: true, specialty: true, licenseNumber: true,
        designation: true, district: true, chamberAddress: true, hospitalAffiliation: true,
        user: { select: { name: true } },
        experiences: { select: { designation: true, isCurrent: true, startYear: true }, take: 5 },
      },
    });
    if (!doc) return NextResponse.json({ message: "Doctor not found" }, { status: 404 });
    const s = syncFromDirectoryDoctor(doc);
    const updated = await prisma.diagnosticReferrer.update({
      where: { id: ref.id },
      data: { ...s, platformDoctorId: doc.id, directoryStatus: DIRECTORY_STATUS.EXISTING,
        directoryNote: null, directoryReviewedAt: new Date() },
    });
    return NextResponse.json({ success: true, referrer: updated, message: "Existing directory doctor-e link hoyeche." });
  }

  // APPROVE: ekhoni Doctor directory record toiri hobe, tarpor public page-e dekhabe.
  // BMDC/license chara approve hobe na — vuya license number bosano hobe na.
  const licenseNumber = normLicense(d.licenseNumber || ref.licenseNumber);
  if (!licenseNumber) {
    return NextResponse.json({ message: "Approve korte BMDC / license number lagbe. Diagnostic theke na ele ekhane bosiye din." }, { status: 400 });
  }
  const already: any = await prisma.doctor.findFirst({
    where: { licenseNumber: { equals: licenseNumber, mode: "insensitive" } }, select: { id: true },
  });
  if (already) {
    return NextResponse.json({ message: "Ei license number-e doctor directory-te ache. LINK_EXISTING diye link korun.", existingDoctorId: already.id }, { status: 409 });
  }
  const name = cleanDoctorName(d.name || ref.name);
  const specialty = (d.specialty || ref.specialty || "General Physician").trim();
  const doctor = await prisma.$transaction(async (tx: any) => {
    const doc = await tx.doctor.create({
      data: {
        fullName: name,
        degrees: (d.degree ?? ref.degree) || null,
        designation: (d.designation ?? ref.designation) || null,
        specialty,
        licenseNumber,
        district: (d.district ?? ref.district) || ref.diagnostic?.city || null,
        chamberAddress: (d.chamber ?? ref.chamber) || null,
        bookingPhone: (d.phone ?? ref.phone) || null,
        experience: 0,
        consultationFee: 0,
        // Directory listing public, kintu claim + KYC na hole booking bondho
        claimStatus: "UNCLAIMED",
        verificationStatus: "PENDING",
        onlineAvailable: false,
        inPersonAvailable: false,
        source: "DIAGNOSTIC_REFERRER",
      },
    });
    const sync = {
      name, designation: doc.designation, degree: doc.degrees, specialty: doc.specialty,
      licenseNumber: doc.licenseNumber, district: doc.district, chamber: doc.chamberAddress,
      platformDoctorId: doc.id, directoryStatus: DIRECTORY_STATUS.APPROVED,
      directoryNote: null, directoryReviewedAt: new Date(),
    };
    await tx.diagnosticReferrer.update({ where: { id: ref.id }, data: sync });
    // Onno diagnostic-e eki license diye pending thakle seguloo link hoye jabe
    await tx.diagnosticReferrer.updateMany({
      where: { id: { not: ref.id }, type: "DOCTOR",
        directoryStatus: { in: [DIRECTORY_STATUS.PENDING, DIRECTORY_STATUS.NOT_SENT] },
        licenseNumber: { equals: licenseNumber, mode: "insensitive" } },
      data: { platformDoctorId: doc.id, directoryStatus: DIRECTORY_STATUS.EXISTING, directoryReviewedAt: new Date() },
    });
    return doc;
  });
  return NextResponse.json({
    success: true, doctorId: doctor.id,
    message: "Approved. Doctor ekhon public directory page-e dekhabe (booking claim + KYC-r pore).",
  });
}
