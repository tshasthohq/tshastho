import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { writeAudit } from "@/lib/diagnostic/audit";
import { doctorDesignation, stripNamePrefix } from "@/lib/doctor-name";
import { DIRECTORY_STATUS, cleanDoctorName, findExistingDirectoryDoctor, syncFromDirectoryDoctor } from "@/lib/diagnostic/doctor-directory";

const schema = z.object({
  name: z.string().trim().min(2),
  type: z.enum(["DOCTOR", "AGENT", "PC"]).default("DOCTOR"),
  phone: z.string().optional(),
  degree: z.string().optional(),
  designation: z.string().max(60).optional(),
  specialty: z.string().optional(),
  notes: z.string().optional(),
  commissionMode: z.enum(["TEST_DEFAULT", "PERCENT", "FIXED"]).default("TEST_DEFAULT"),
  commissionValue: z.coerce.number().min(0).default(0),
  // Directory submission fields (new doctor hole super admin verification-e jabe)
  platformDoctorId: z.string().optional(),
  licenseNumber: z.string().max(40).optional(),
  district: z.string().max(80).optional(),
  chamber: z.string().max(200).optional(),
});

export async function GET(req: Request) {
  const c = await diagCtx();
  if (c.error) return c.error;
  const all = new URL(req.url).searchParams.get("all") === "1";
  const isOwner = c.user.role === "DIAGNOSTIC_OWNER";
  const sp = new URL(req.url).searchParams;
  const q = (sp.get("q") || "").trim().slice(0, 60);
  const idp = sp.get("id");
  const tp = sp.get("type");
  const lim = Math.min(parseInt(sp.get("limit") || "0") || 0, 50);
  const pg = Math.max(parseInt(sp.get("page") || "1") || 1, 1);
  const where: any = {
    diagnosticId: c.diagnostic.id,
    ...(all || idp ? {} : { isActive: true }),
    ...(tp ? { type: tp as any } : sp.get("nt") ? { type: { not: sp.get("nt") as any } } : {}),
    ...(idp ? { id: idp } : {}),
    ...(q ? { OR: [
      { name: { contains: q, mode: "insensitive" } },
      { phone: { contains: q } },
      { specialty: { contains: q, mode: "insensitive" } },
      { degree: { contains: q, mode: "insensitive" } },
      { designation: { contains: q, mode: "insensitive" } },
    ] } : {}),
  };
  const paged = !!(lim || q || idp);
  const [rows, total] = await Promise.all([
    prisma.diagnosticReferrer.findMany({
      where,
      orderBy: { name: "asc" },
      ...(paged ? { take: lim || 15, skip: lim ? (pg - 1) * lim : 0 } : {}),
    }),
    lim ? prisma.diagnosticReferrer.count({ where }) : Promise.resolve(0),
  ]);
  // Purano referrer-e designation na thakle platform doctor record theke
  // (designation field / current experience) ene bosano — jemon Farid
  // Ahmmed Khan-er "Assistant Professor" Experience-e ache.
  const missing = rows.filter((r: any) => r.type === "DOCTOR" && !r.designation);
  const desigByName = new Map<string, string>();
  if (missing.length) {
    const names = [...new Set(missing.map((r: any) => stripNamePrefix(r.name)).filter(Boolean))];
    if (names.length) {
      const docs: any[] = await prisma.doctor.findMany({
        where: { OR: names.flatMap((n) => [
          { fullName: { equals: n, mode: "insensitive" as const } },
          { fullName: { equals: `Dr. ${n}`, mode: "insensitive" as const } },
          { user: { name: { equals: n, mode: "insensitive" as const } } },
        ]) },
        take: 50,
        select: {
          fullName: true, designation: true, degrees: true,
          user: { select: { name: true } },
          experiences: { select: { designation: true, isCurrent: true, startYear: true }, take: 5 },
        },
      }).catch(() => []);
      for (const d of docs) {
        const des = doctorDesignation(d);
        if (!des) continue;
        for (const n of [d.fullName, d.user?.name]) {
          const key = stripNamePrefix(n).toLowerCase();
          if (key && !desigByName.has(key)) desigByName.set(key, des);
        }
      }
    }
  }
  const referrers = rows.map((r: any) => {
    const filled = !r.designation && r.type === "DOCTOR"
      ? { ...r, designation: desigByName.get(stripNamePrefix(r.name).toLowerCase()) || null }
      : r;
    return isOwner ? filled : { ...filled, commissionMode: undefined, commissionValue: undefined, notes: undefined };
  });
  let candidates: any[] = [];
  if (sp.get("platform") === "1" && q.length >= 2) {
    const docs: any[] = await prisma.doctor.findMany({
      where: { OR: [
        { fullName: { contains: q, mode: "insensitive" } },
        { licenseNumber: { contains: q, mode: "insensitive" } },
        { user: { name: { contains: q, mode: "insensitive" } } },
      ] },
      take: 8,
      select: {
        id: true, fullName: true, degrees: true, specialty: true, licenseNumber: true,
        designation: true, district: true, chamberAddress: true,
        user: { select: { name: true } },
        experiences: { select: { designation: true, isCurrent: true, startYear: true }, take: 5 },
      },
    });
    candidates = docs.map((d: any) => ({
      id: d.id,
      name: d.fullName || d.user?.name || "Doctor",
      degree: Array.isArray(d.degrees) ? d.degrees.join(", ") : d.degrees ? String(d.degrees) : "",
      specialty: d.specialty || "",
      license: d.licenseNumber || "",
      designation: doctorDesignation(d) || null, district: d.district || null, chamber: d.chamberAddress || null,
    }));
  }
  return NextResponse.json({ success: true, referrers, total, candidates });
}

export async function POST(req: Request) {
  const c = await diagCtx(false, "referrers.manage");
  if (c.error) return c.error;
  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ message: "Naam din (min 2 okkhor)" }, { status: 400 });
  const d = parsed.data;
  const isOwner = c.user.role === "DIAGNOSTIC_OWNER";
  if (isOwner && d.commissionMode === "PERCENT" && d.commissionValue > 100) {
    return NextResponse.json({ message: "Commission % cannot exceed 100" }, { status: 400 });
  }
  // --- Doctor directory sync / verification ---
  // Directory-te thakle name/designation sekhan thekei bosbe (doctor page-er
  // name-i final). Na thakle new doctor super admin verification queue-te
  // jabe; approve na hole public page-e jabe na (Doctor record-i toiri hoy na).
  let dir: any = { directoryStatus: DIRECTORY_STATUS.NOT_SENT };
  let name = d.name, degree = d.degree || null, designation = d.designation || null;
  let specialty = d.specialty || null, licenseNumber = d.licenseNumber || null;
  let district = d.district || null, chamber = d.chamber || null;
  if (d.type === "DOCTOR") {
    name = cleanDoctorName(d.name) || d.name;
    const existingDoc = await findExistingDirectoryDoctor(prisma, {
      platformDoctorId: d.platformDoctorId, name, phone: d.phone, degree, licenseNumber,
    });
    if (existingDoc) {
      const s = syncFromDirectoryDoctor(existingDoc);
      name = s.name; designation = s.designation; degree = s.degree || degree;
      specialty = s.specialty || specialty; licenseNumber = s.licenseNumber;
      district = s.district || district; chamber = s.chamber || chamber;
      dir = { platformDoctorId: existingDoc.id, directoryStatus: DIRECTORY_STATUS.EXISTING,
        directorySubmittedAt: new Date(), directoryReviewedAt: new Date() };
    } else {
      dir = { directoryStatus: DIRECTORY_STATUS.PENDING, directorySubmittedAt: new Date() };
    }
    // Ek diagnostic-e eki doctor abar add korle duplicate na baniye puranotai ferot
    const dup = await prisma.diagnosticReferrer.findFirst({
      where: { diagnosticId: c.diagnostic.id, type: "DOCTOR",
        OR: [
          ...(dir.platformDoctorId ? [{ platformDoctorId: dir.platformDoctorId }] : []),
          ...(licenseNumber ? [{ licenseNumber: { equals: licenseNumber, mode: "insensitive" as const } }] : []),
          { name: { equals: name, mode: "insensitive" as const } },
        ] },
    }).catch(() => null);
    if (dup) return NextResponse.json({ success: true, referrer: dup, duplicate: true });
  }
  const referrer = await prisma.diagnosticReferrer.create({
    data: {
      diagnosticId: c.diagnostic.id,
      name,
      type: d.type,
      phone: d.phone || null,
      degree,
      designation,
      specialty,
      licenseNumber, district, chamber,
      ...dir,
      notes: isOwner ? d.notes || null : null,
      commissionMode: isOwner ? d.commissionMode : "TEST_DEFAULT",
      commissionValue: isOwner ? d.commissionValue : 0,
    },
  });
  await writeAudit(prisma, {
    diagnosticId: c.diagnostic.id, entity: "REFERRER", entityId: referrer.id,
    entityLabel: `${d.type}: ${d.name}`, action: "CREATE", user: c.user,
  });
  return NextResponse.json({ success: true, referrer,
    directory: referrer.directoryStatus === DIRECTORY_STATUS.PENDING
      ? "New doctor Tshastho directory verification-e pathano hoyeche. Super admin approve korle public doctor page-e dekhabe."
      : referrer.directoryStatus === DIRECTORY_STATUS.EXISTING
        ? "Doctor directory theke link hoyeche." : undefined }, { status: 201 });
}
