import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { writeAudit } from "@/lib/diagnostic/audit";

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
const row = z.object({
  id: z.string().optional(),
  dayOfWeek: z.enum(["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"]),
  startTime: z.string().regex(HHMM, "Time HH:MM hobe"),
  endTime: z.string().regex(HHMM, "Time HH:MM hobe"),
  slotDuration: z.coerce.number().int().min(5).max(240).default(10),
  maxSerials: z.coerce.number().int().min(1).nullable().optional(),
  consultationFee: z.coerce.number().min(0).default(0),
  bookingMode: z.enum(["SLOT", "SERIAL"]).default("SERIAL"),
});

async function load(c: any, id: string) {
  return prisma.diagnosticDoctor.findFirst({ where: { id, diagnosticId: c.diagnostic.id } });
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const c: any = await diagCtx(true);
  if (c.error) return c.error;
  const l = await load(c, (await params).id);
  if (!l?.chamberId) return NextResponse.json({ message: "Not found" }, { status: 404 });
  const rows = await prisma.doctorSchedule.findMany({ where: { chamberId: l.chamberId, isActive: true }, orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }] });
  return NextResponse.json({ success: true, rows: rows.map((s) => ({ id: s.id, dayOfWeek: s.dayOfWeek, startTime: s.startTime, endTime: s.endTime, slotDuration: s.slotDuration, maxSerials: s.maxSerials, consultationFee: s.consultationFee == null ? 0 : Number(s.consultationFee), bookingMode: s.bookingMode })) });
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const c: any = await diagCtx(true);
  if (c.error) return c.error;
  const l = await load(c, (await params).id);
  if (!l?.chamberId) return NextResponse.json({ message: "Not found" }, { status: 404 });
  const p = z.object({ schedules: z.array(row).max(30) }).safeParse(await req.json().catch(() => ({})));
  if (!p.success) return NextResponse.json({ message: p.error.issues[0]?.message || "Invalid data" }, { status: 400 });
  for (const s of p.data.schedules) if (s.endTime <= s.startTime) return NextResponse.json({ message: "End time must be after the start time" }, { status: 400 });
  const chamberId = l.chamberId;
  await prisma.$transaction(async (tx) => {
    const ex = await tx.doctorSchedule.findMany({ where: { chamberId } });
    const keep = new Set<string>();
    for (const s of p.data.schedules) {
      const data: any = { dayOfWeek: s.dayOfWeek, startTime: s.startTime, endTime: s.endTime, slotDuration: s.slotDuration, maxPatients: s.maxSerials ?? 9999, maxSerials: s.maxSerials ?? null, consultationFee: s.consultationFee, bookingMode: s.bookingMode, slotType: "IN_PERSON", isActive: true };
      if (s.id && ex.some((x) => x.id === s.id)) { await tx.doctorSchedule.update({ where: { id: s.id }, data }); keep.add(s.id); }
      else { const n = await tx.doctorSchedule.create({ data: { ...data, doctorId: l.doctorId, chamberId, chamberAddress: null } }); keep.add(n.id); }
    }
    for (const x of ex) if (!keep.has(x.id) && x.isActive) await tx.doctorSchedule.update({ where: { id: x.id }, data: { isActive: false } });
    await writeAudit(tx, { diagnosticId: c.diagnostic.id, entity: "DIAG_DOCTOR", entityId: l.id, entityLabel: l.doctorId, action: "UPDATE", user: c.user, changes: [{ field: "schedule", from: `${ex.filter((x) => x.isActive).length} slots`, to: `${p.data.schedules.length} slots` }] } as any);
  });
  return NextResponse.json({ success: true });
}
