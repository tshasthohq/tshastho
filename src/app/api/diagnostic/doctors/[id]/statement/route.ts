import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const c: any = await diagCtx(true);
  if (c.error) return c.error;
  const id = (await params).id;
  const month = new URL(req.url).searchParams.get("month") || new Date(Date.now() + 6 * 3600 * 1000).toISOString().slice(0, 7);
  if (!/^\d{4}-\d{2}$/.test(month)) return NextResponse.json({ message: "Month thik nai" }, { status: 400 });
  const l = await prisma.diagnosticDoctor.findFirst({ where: { id, diagnosticId: c.diagnostic.id } });
  if (!l) return NextResponse.json({ message: "Paoa jayni" }, { status: 404 });
  const doc = await prisma.doctor.findUnique({ where: { id: l.doctorId }, select: { fullName: true, degrees: true, specialty: true, user: { select: { name: true } } } });
  const sch = l.chamberId ? await prisma.doctorSchedule.findMany({ where: { chamberId: l.chamberId }, select: { id: true } }) : [];
  const apps: any[] = sch.length ? await prisma.appointment.findMany({ where: { doctorId: l.doctorId, scheduleId: { in: sch.map((s) => s.id) }, date: { gte: `${month}-01`, lte: `${month}-31` } }, orderBy: [{ date: "asc" }, { serialNo: "asc" }] }) : [];
  const byDay: Record<string, { date: string; patients: number; collected: number; pending: number }> = {};
  let noShow = 0, cancelled = 0;
  for (const a of apps) {
    if (a.status === "CANCELLED") { cancelled++; continue; }
    if (a.status === "NO_SHOW") { noShow++; continue; }
    const d = (byDay[a.date] ||= { date: a.date, patients: 0, collected: 0, pending: 0 });
    d.patients++;
    const f = Number(a.consultationFee || 0);
    if (a.feeCollected) d.collected += f; else d.pending += f;
  }
  const days = Object.values(byDay);
  const rents = await prisma.diagnosticDoctorRent.findMany({ where: { diagnosticId: c.diagnostic.id, linkId: l.id, OR: [{ periodKey: month }, { periodKey: { gte: `${month}-01`, lte: `${month}-31` } }] }, orderBy: { periodKey: "asc" } });
  const live = rents.filter((r) => r.status !== "WAIVED");
  return NextResponse.json({
    success: true, month, doctor: { name: doc?.fullName || doc?.user?.name || "Doctor", degrees: doc?.degrees, specialty: doc?.specialty, room: l.room, rentType: l.rentType, rentAmount: Number(l.rentAmount) },
    days, totals: { sessions: days.length, patients: days.reduce((s, d) => s + d.patients, 0), collected: days.reduce((s, d) => s + d.collected, 0), pending: days.reduce((s, d) => s + d.pending, 0), noShow, cancelled },
    rent: { total: live.reduce((s, r) => s + Number(r.amount), 0), paid: live.reduce((s, r) => s + Number(r.paid), 0), rows: rents.map((r) => ({ periodKey: r.periodKey, kind: r.kind, amount: Number(r.amount), paid: Number(r.paid), status: r.status })) },
  });
}
