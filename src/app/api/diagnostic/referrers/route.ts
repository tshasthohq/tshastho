import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { writeAudit } from "@/lib/diagnostic/audit";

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
  const referrers = rows.map((r) =>
    isOwner ? r : { ...r, commissionMode: undefined, commissionValue: undefined, notes: undefined }
  );
  let candidates: any[] = [];
  if (sp.get("platform") === "1" && q.length >= 2) {
    const docs: any[] = await prisma.doctor.findMany({
      where: { OR: [
        { fullName: { contains: q, mode: "insensitive" } },
        { licenseNumber: { contains: q, mode: "insensitive" } },
        { user: { name: { contains: q, mode: "insensitive" } } },
      ] },
      take: 8,
      select: { id: true, fullName: true, degrees: true, specialty: true, licenseNumber: true, user: { select: { name: true } } },
    });
    candidates = docs.map((d: any) => ({
      id: d.id,
      name: d.fullName || d.user?.name || "Doctor",
      degree: Array.isArray(d.degrees) ? d.degrees.join(", ") : d.degrees ? String(d.degrees) : "",
      specialty: d.specialty || "",
      license: d.licenseNumber || "",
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
  const referrer = await prisma.diagnosticReferrer.create({
    data: {
      diagnosticId: c.diagnostic.id,
      name: d.name,
      type: d.type,
      phone: d.phone || null,
      degree: d.degree || null,
    designation: d.designation || null,
      specialty: d.specialty || null,
      notes: isOwner ? d.notes || null : null,
      commissionMode: isOwner ? d.commissionMode : "TEST_DEFAULT",
      commissionValue: isOwner ? d.commissionValue : 0,
    },
  });
  await writeAudit(prisma, {
    diagnosticId: c.diagnostic.id, entity: "REFERRER", entityId: referrer.id,
    entityLabel: `${d.type}: ${d.name}`, action: "CREATE", user: c.user,
  });
  return NextResponse.json({ success: true, referrer }, { status: 201 });
}
