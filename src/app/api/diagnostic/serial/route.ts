import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { writeAudit } from "@/lib/diagnostic/audit";

const DAYS = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];
const DATE = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const today = () => new Date(Date.now() + 6 * 3600 * 1000).toISOString().slice(0, 10);
const dow = (d: string) => DAYS[new Date(d + "T12:00:00Z").getUTCDay()];
const addMin = (t: string, m: number) => {
  const [h, mm] = t.split(":").map(Number);
  const x = h * 60 + mm + m;
  return String(Math.floor(x / 60) % 24).padStart(2, "0") + ":" + String(x % 60).padStart(2, "0");
};
const ymd = (v: any) => (v ? new Date(v).toISOString().slice(0, 10) : "");
const PERM = ["orders.create"];

export async function GET(req: Request) {
  const c: any = await diagCtx(false, PERM);
  if (c.error) return c.error;
  const date = new URL(req.url).searchParams.get("date") || today();
  if (!DATE.safeParse(date).success) return NextResponse.json({ message: "Invalid date" }, { status: 400 });
  const links = await prisma.diagnosticDoctor.findMany({ where: { diagnosticId: c.diagnostic.id, isActive: true, chamberId: { not: null } } });
  const chIds = links.map((l) => l.chamberId as string);
  const schP: Promise<any[]> = chIds.length ? (Promise.resolve(prisma.doctorSchedule.findMany({ where: { chamberId: { in: chIds }, isActive: true, dayOfWeek: dow(date) as any }, orderBy: { startTime: "asc" } })) as Promise<any[]>) : Promise.resolve([] as any[]);
  const docIds = links.map((l) => l.doctorId);
  const docsP: Promise<any[]> = Promise.resolve(prisma.doctor.findMany({ where: { id: { in: docIds } }, select: { id: true, fullName: true, degrees: true, specialty: true, user: { select: { name: true } } } })) as Promise<any[]>;
  const leavesP: Promise<any[]> = docIds.length ? (Promise.resolve(prisma.doctorLeave.findMany({ where: { doctorId: { in: docIds } } })) as Promise<any[]>) : Promise.resolve([] as any[]);
  const [sch, docs, leaves] = await Promise.all([schP, docsP, leavesP]);
  const apps: any[] = sch.length ? await prisma.appointment.findMany({ where: { date, scheduleId: { in: sch.map((s) => s.id) } }, orderBy: { serialNo: "asc" } }) : [];
  const sessions = sch.map((s) => {
    const l = links.find((x) => x.chamberId === s.chamberId)!;
    const d = docs.find((x) => x.id === l.doctorId);
    const onLeave = leaves.some((v: any) => v.doctorId === l.doctorId && (v.status || "APPROVED") === "APPROVED" && ymd(v.startDate) <= date && ymd(v.endDate) >= date);
    const list = apps.filter((a) => a.scheduleId === s.id);
    return {
      scheduleId: s.id, linkId: l.id, doctorId: l.doctorId, doctor: d?.fullName || d?.user?.name || "Doctor", degrees: d?.degrees, specialty: d?.specialty, room: l.room,
      startTime: s.startTime, endTime: s.endTime, fee: s.consultationFee == null ? 0 : Number(s.consultationFee), maxSerials: s.maxSerials, bookingMode: s.bookingMode, onLeave,
      appointments: list.map((a) => ({
        id: a.id, serialNo: a.serialNo, time: a.time, status: a.status, name: a.walkInName, phone: a.walkInPhone, fee: Number(a.consultationFee || 0),
        feeCollected: !!a.feeCollected, arrived: !!a.arrivedAt,
      })),
    };
  });
  return NextResponse.json({ success: true, date, sessions });
}

const post = z.object({ scheduleId: z.string(), date: DATE, name: z.string().trim().min(1).max(80), phone: z.string().trim().max(30).optional(), collectNow: z.boolean().default(false) });

export async function POST(req: Request) {
  const c: any = await diagCtx(true, PERM);
  if (c.error) return c.error;
  const p = post.safeParse(await req.json().catch(() => ({})));
  if (!p.success) return NextResponse.json({ message: p.error.issues[0]?.message || "Invalid data" }, { status: 400 });
  const d = p.data;
  const s: any = await prisma.doctorSchedule.findUnique({ where: { id: d.scheduleId } });
  const link = s?.chamberId ? await prisma.diagnosticDoctor.findFirst({ where: { diagnosticId: c.diagnostic.id, chamberId: s.chamberId, isActive: true } }) : null;
  if (!s || !link || !s.isActive) return NextResponse.json({ message: "Schedule not found" }, { status: 404 });
  if (s.dayOfWeek !== dow(d.date)) return NextResponse.json({ message: "No such schedule on this date" }, { status: 400 });
  const leaves: any[] = await prisma.doctorLeave.findMany({ where: { doctorId: link.doctorId } });
  if (leaves.some((v: any) => (v.status || "APPROVED") === "APPROVED" && ymd(v.startDate) <= d.date && ymd(v.endDate) >= d.date)) return NextResponse.json({ message: "Doctor ei din leave-e" }, { status: 400 });
  const cap = s.maxSerials || 9999;
  for (let i = 0; i < 4; i++) {
    const last = await prisma.appointment.findFirst({ where: { doctorId: link.doctorId, date: d.date, scheduleId: s.id }, orderBy: { serialNo: "desc" }, select: { serialNo: true } });
    const serialNo = (last?.serialNo || 0) + 1;
    if (serialNo > cap) return NextResponse.json({ message: "Serial full" }, { status: 400 });
    const fee = s.consultationFee == null ? 0 : Number(s.consultationFee);
    try {
      const a: any = await prisma.appointment.create({
        data: {
          doctorId: link.doctorId, date: d.date, time: addMin(s.startTime, (serialNo - 1) * (s.slotDuration || 10)), status: "CONFIRMED", consultationFee: fee, serialNo, scheduleId: s.id,
          walkInName: d.name, walkInPhone: d.phone || null, feeCollected: d.collectNow, collectedAt: d.collectNow ? new Date() : null, ...(d.collectNow ? { paymentStatus: "PAID" } : {}),
        } as any,
      });
      await writeAudit(prisma, { diagnosticId: c.diagnostic.id, entity: "DIAG_SERIAL", entityId: a.id, entityLabel: `${d.name} #${serialNo}`, action: "CREATE", user: c.user, changes: [{ field: "serial", from: "", to: `${d.date} #${serialNo}` }] } as any);
      return NextResponse.json({ success: true, id: a.id, serialNo, time: a.time }, { status: 201 });
    } catch (e: any) {
      if (e?.code === "P2002") continue;
      console.error("Serial error:", e);
      return NextResponse.json({ message: "Could not issue the serial" }, { status: 500 });
    }
  }
  return NextResponse.json({ message: "Please try again" }, { status: 409 });
}

export async function PATCH(req: Request) {
  const c: any = await diagCtx(true, PERM);
  if (c.error) return c.error;
  const id = new URL(req.url).searchParams.get("id") || "";
  const p = z.object({ action: z.enum(["ARRIVED", "COLLECT_FEE", "NO_SHOW", "CANCEL", "DONE"]) }).safeParse(await req.json().catch(() => ({})));
  if (!p.success) return NextResponse.json({ message: "Invalid action" }, { status: 400 });
  const a: any = await prisma.appointment.findUnique({ where: { id } });
  const s: any = a?.scheduleId ? await prisma.doctorSchedule.findUnique({ where: { id: a.scheduleId } }) : null;
  const ok = s?.chamberId ? await prisma.diagnosticDoctor.findFirst({ where: { diagnosticId: c.diagnostic.id, chamberId: s.chamberId } }) : null;
  if (!a || !ok) return NextResponse.json({ message: "Not found" }, { status: 404 });
  const map: Record<string, any> = {
    ARRIVED: { arrivedAt: new Date() },
    COLLECT_FEE: { feeCollected: true, collectedAt: new Date(), paymentStatus: "PAID" },
    NO_SHOW: { status: "NO_SHOW" },
    CANCEL: { status: "CANCELLED" },
    DONE: { status: "COMPLETED" },
  };
  await prisma.appointment.update({ where: { id }, data: map[p.data.action] });
  if (p.data.action === "COLLECT_FEE") {
    try {
      const ch = s?.chamberId ? await prisma.doctorChamber.findUnique({ where: { id: s.chamberId }, select: { defaultFee: true } }) : null;
      const amt = Number(a.fee ?? a.consultationFee ?? 0) || Number(ch?.defaultFee ?? 0);
      await prisma.walkInEarning.upsert({
        where: { appointmentId: id },
        update: {},
        create: { doctorId: a.doctorId, chamberId: s?.chamberId ?? null, patientName: a.walkInName || "Patient", amount: amt, method: "CASH", serviceType: "CONSULTATION", description: "Serial #" + a.serialNo + " (diagnostic center)", appointmentId: id } as any,
      });
    } catch (e) { console.error("[SERIAL_EARNING]", e); }
  }
  await writeAudit(prisma, { diagnosticId: c.diagnostic.id, entity: "DIAG_SERIAL", entityId: id, entityLabel: `${a.walkInName || ""} #${a.serialNo}`, action: "UPDATE", user: c.user, changes: [{ field: "action", from: String(a.status), to: p.data.action }] } as any);
  return NextResponse.json({ success: true });
}
