import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { writeAudit } from "@/lib/diagnostic/audit";

const num = z.coerce.number();
const link = {
  room: z.string().trim().max(40).optional(),
  rentType: z.enum(["FREE", "MONTHLY", "PER_SESSION"]).default("FREE"),
  rentAmount: num.min(0).default(0),
  rentFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  chamberName: z.string().trim().max(80).optional(),
  chamberAddress: z.string().trim().max(200).optional(),
  notes: z.string().trim().max(200).optional(),
};
const body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("link"), doctorId: z.string(), ...link }),
  z.object({
    action: z.literal("create"), fullName: z.string().trim().min(2).max(80), degrees: z.string().trim().max(120).optional(),
    specialty: z.string().trim().min(2).max(80), phone: z.string().trim().max(30).optional(), consultationFee: num.min(0).default(0), ...link,
  }),
]);
const uid = (c: any) => String(c.user?.id ?? "");

export async function GET(req: Request) {
  const c: any = await diagCtx(true);
  if (c.error) return c.error;
  const did = c.diagnostic.id as string;
  const q = (new URL(req.url).searchParams.get("search") || "").trim();
  if (q) {
    const rows = await prisma.doctor.findMany({
      where: { OR: [{ fullName: { contains: q, mode: "insensitive" } }, { licenseNumber: { contains: q, mode: "insensitive" } }, { user: { name: { contains: q, mode: "insensitive" } } }] },
      take: 15, select: { id: true, fullName: true, degrees: true, specialty: true, licenseNumber: true, user: { select: { name: true } } },
    });
    return NextResponse.json({ success: true, candidates: rows.map((d) => ({ id: d.id, name: d.fullName || d.user?.name || "Doctor", degrees: d.degrees, specialty: d.specialty, license: d.licenseNumber })) });
  }
  const links = await prisma.diagnosticDoctor.findMany({ where: { diagnosticId: did }, orderBy: { createdAt: "asc" } });
  const docsP: Promise<any[]> = Promise.resolve(prisma.doctor.findMany({ where: { id: { in: links.map((l) => l.doctorId) } }, select: { id: true, fullName: true, degrees: true, specialty: true, source: true, verificationStatus: true, user: { select: { name: true } } } })) as Promise<any[]>;
  const chIds = links.map((l) => l.chamberId).filter(Boolean) as string[];
  const schP: Promise<any[]> = chIds.length ? (Promise.resolve(prisma.doctorSchedule.findMany({ where: { chamberId: { in: chIds }, isActive: true }, orderBy: { startTime: "asc" } })) as Promise<any[]>) : Promise.resolve([] as any[]);
  const [docs, sch] = await Promise.all([docsP, schP]);
  return NextResponse.json({
    success: true,
    rows: links.map((l) => {
      const d = docs.find((x) => x.id === l.doctorId);
      return {
        id: l.id, doctorId: l.doctorId, name: d?.fullName || d?.user?.name || "Doctor", degrees: d?.degrees, specialty: d?.specialty, quickAdded: d?.source === "DIAGNOSTIC",
        room: l.room, rentType: l.rentType, rentAmount: Number(l.rentAmount), rentFrom: l.rentFrom, isActive: l.isActive, notes: l.notes, chamberId: l.chamberId,
        schedules: sch.filter((s) => s.chamberId === l.chamberId).map((s) => ({ id: s.id, dayOfWeek: s.dayOfWeek, startTime: s.startTime, endTime: s.endTime, bookingMode: s.bookingMode, maxSerials: s.maxSerials, consultationFee: s.consultationFee == null ? 0 : Number(s.consultationFee) })),
      };
    }),
  });
}

export async function POST(req: Request) {
  const c: any = await diagCtx(true);
  if (c.error) return c.error;
  const did = c.diagnostic.id as string;
  const p = body.safeParse(await req.json().catch(() => ({})));
  if (!p.success) return NextResponse.json({ message: p.error.issues[0]?.message || "Invalid data" }, { status: 400 });
  const d: any = p.data;
  const dg: any = c.diagnostic;
  try {
    const out = await prisma.$transaction(async (tx) => {
      let doctorId: string = d.doctorId;
      let fee = 0;
      if (d.action === "create") {
        const doc = await tx.doctor.create({
          data: {
            fullName: d.fullName, degrees: d.degrees || null, specialty: d.specialty, consultationFee: d.consultationFee, experience: 0,
            licenseNumber: "DIAG-" + crypto.randomBytes(5).toString("hex").toUpperCase(), claimStatus: "UNCLAIMED" as any, source: "DIAGNOSTIC", bookingPhone: d.phone || null,
          } as any,
        });
        doctorId = doc.id; fee = d.consultationFee;
      } else {
        const doc = await tx.doctor.findUnique({ where: { id: doctorId }, select: { id: true, consultationFee: true } });
        if (!doc) throw new Error("NO_DOCTOR");
        fee = Number(doc.consultationFee);
      }
      const ex = await tx.diagnosticDoctor.findUnique({ where: { diagnosticId_doctorId: { diagnosticId: did, doctorId } } });
      if (ex && ex.isActive) throw new Error("EXISTS");
      let chamberId = ex?.chamberId || null;
      if (!chamberId) {
        const ch = await tx.doctorChamber.create({
          data: { doctorId, name: d.chamberName || dg.name || "Diagnostic Center", address: d.chamberAddress || dg.address || "Diagnostic Center", defaultFee: fee, isPrimary: false, isActive: true, notes: "Diagnostic center chamber" },
        });
        chamberId = ch.id;
      }
      const data: any = { room: d.room || null, rentType: d.rentType, rentAmount: d.rentType === "FREE" ? 0 : d.rentAmount, rentFrom: d.rentFrom ? new Date(d.rentFrom + "T00:00:00+06:00") : null, notes: d.notes || null, chamberId, isActive: true };
      const row = ex
        ? await tx.diagnosticDoctor.update({ where: { id: ex.id }, data: { ...data, updatedBy: uid(c) } })
        : await tx.diagnosticDoctor.create({ data: { diagnosticId: did, doctorId, ...data, createdBy: uid(c) } });
      await writeAudit(tx, { diagnosticId: did, entity: "DIAG_DOCTOR", entityId: row.id, entityLabel: String(doctorId), action: "CREATE", user: c.user, changes: [{ field: "rent", from: "", to: `${data.rentType} ${data.rentAmount}` }] } as any);
      return row;
    });
    return NextResponse.json({ success: true, id: out.id }, { status: 201 });
  } catch (e: any) {
    const map: Record<string, string> = { NO_DOCTOR: "Doctor paoa jayni", EXISTS: "Ei doctor age-i jora ache" };
    if (map[e?.message]) return NextResponse.json({ message: map[e.message] }, { status: 400 });
    console.error("Diag doctor error:", e);
    return NextResponse.json({ message: "Save hoyni" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const c: any = await diagCtx(true);
  if (c.error) return c.error;
  const id = new URL(req.url).searchParams.get("id") || "";
  const old: any = await prisma.diagnosticDoctor.findFirst({ where: { id, diagnosticId: c.diagnostic.id } });
  if (!old) return NextResponse.json({ message: "Not found" }, { status: 404 });
  const p = z.object({ room: z.string().max(40).optional(), rentType: z.enum(["FREE", "MONTHLY", "PER_SESSION"]).optional(), rentAmount: num.min(0).optional(), rentFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(), isActive: z.boolean().optional(), notes: z.string().max(200).optional() }).safeParse(await req.json().catch(() => ({})));
  if (!p.success) return NextResponse.json({ message: "Invalid data" }, { status: 400 });
  const d: any = { ...p.data };
  if (d.rentFrom !== undefined) d.rentFrom = d.rentFrom ? new Date(d.rentFrom + "T00:00:00+06:00") : null;
  if (d.rentType === "FREE") d.rentAmount = 0;
  const changes: any[] = [];
  for (const k of Object.keys(d)) if (String(d[k] ?? "") !== String(old[k] ?? "")) changes.push({ field: k, from: String(old[k] ?? ""), to: String(d[k] ?? "") });
  if (!changes.length) return NextResponse.json({ success: true });
  await prisma.diagnosticDoctor.update({ where: { id }, data: { ...d, updatedBy: uid(c) } });
  await writeAudit(prisma, { diagnosticId: c.diagnostic.id, entity: "DIAG_DOCTOR", entityId: id, entityLabel: old.doctorId, action: "UPDATE", user: c.user, changes } as any);
  return NextResponse.json({ success: true });
}
