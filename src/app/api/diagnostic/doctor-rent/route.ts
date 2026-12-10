import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { writeAudit } from "@/lib/diagnostic/audit";

const MONTH = /^\d{4}-\d{2}$/;
const bdToday = () => new Date(Date.now() + 6 * 3600 * 1000).toISOString().slice(0, 10);
const uid = (c: any) => String(c.user?.id ?? "");

async function recompute(tx: any, rentId: string) {
  const r = await tx.diagnosticDoctorRent.findUnique({ where: { id: rentId }, include: { payments: true } });
  if (!r) return;
  const paid = r.payments.filter((p: any) => !p.voidedAt).reduce((s: number, p: any) => s + Number(p.amount), 0);
  const status = r.status === "WAIVED" ? "WAIVED" : paid >= Number(r.amount) && Number(r.amount) > 0 ? "PAID" : paid > 0 ? "PARTIAL" : "DUE";
  await tx.diagnosticDoctorRent.update({ where: { id: rentId }, data: { paid, status } });
}

export async function GET(req: Request) {
  const c: any = await diagCtx(true);
  if (c.error) return c.error;
  const did = c.diagnostic.id as string;
  const month = new URL(req.url).searchParams.get("month") || bdToday().slice(0, 7);
  if (!MONTH.test(month)) return NextResponse.json({ message: "Invalid month" }, { status: 400 });
  const today = bdToday();
  const allLinks: any[] = await prisma.diagnosticDoctor.findMany({ where: { diagnosticId: did } });
  const links = allLinks.filter((l: any) => l.isActive && l.rentType !== "FREE");
  const docsP = Promise.resolve(prisma.doctor.findMany({ where: { id: { in: allLinks.map((l: any) => l.doctorId) } }, select: { id: true, fullName: true, user: { select: { name: true } } } }));
  const mStart = `${month}-01`, mEnd = `${month}-31`;
  const chamberIds = [...new Set(links.filter((l: any) => Number(l.rentAmount) > 0 && l.rentType !== "MONTHLY" && l.chamberId).map((l: any) => l.chamberId as string))];
  const allSch: any[] = chamberIds.length ? await prisma.doctorSchedule.findMany({ where: { chamberId: { in: chamberIds } }, select: { id: true, chamberId: true } }) : [];
  const docIds = [...new Set(links.map((l: any) => l.doctorId as string))];
  const allApps: any[] = allSch.length
    ? await prisma.appointment.findMany({ where: { doctorId: { in: docIds }, scheduleId: { in: allSch.map((x: any) => x.id) }, date: { gte: mStart, lte: mEnd }, status: { not: "CANCELLED" } }, select: { date: true, doctorId: true, scheduleId: true } })
    : [];
  const toCreate: any[] = [];
  for (const l of links) {
    const amt = Number(l.rentAmount);
    if (amt <= 0) continue;
    if (l.rentType === "MONTHLY") {
      const from = l.rentFrom ? new Date(l.rentFrom.getTime() + 6 * 3600 * 1000).toISOString().slice(0, 7) : "";
      if (month <= today.slice(0, 7) && (!from || from <= month)) toCreate.push({ diagnosticId: did, linkId: l.id, periodKey: month, kind: "MONTHLY", amount: amt, createdBy: uid(c) });
    } else if (l.chamberId) {
      const schIds = new Set(allSch.filter((x: any) => x.chamberId === l.chamberId).map((x: any) => x.id));
      const apps = allApps.filter((a: any) => a.doctorId === l.doctorId && schIds.has(a.scheduleId));
      const from = l.rentFrom ? new Date(l.rentFrom.getTime() + 6 * 3600 * 1000).toISOString().slice(0, 10) : "";
      for (const d of new Set(apps.map((a: any) => a.date as string))) {
        if (d <= today && (!from || d >= from)) toCreate.push({ diagnosticId: did, linkId: l.id, periodKey: d, kind: "SESSION", amount: amt, createdBy: uid(c) });
      }
    }
  }
  if (toCreate.length) await prisma.diagnosticDoctorRent.createMany({ data: toCreate, skipDuplicates: true });

    const docs: any[] = await docsP;
  const rents = await prisma.diagnosticDoctorRent.findMany({
    where: { diagnosticId: did, OR: [{ periodKey: month }, { periodKey: { gte: mStart, lte: mEnd } }] },
    include: { payments: { orderBy: { paidAt: "asc" } } }, orderBy: [{ periodKey: "asc" }],
  });
  const rows = rents.map((r) => {
    const l = allLinks.find((x) => x.id === r.linkId);
    const d = docs.find((x) => x.id === l?.doctorId);
    return {
      id: r.id, linkId: r.linkId, doctor: d?.fullName || d?.user?.name || "Doctor", periodKey: r.periodKey, kind: r.kind, amount: Number(r.amount), paid: Number(r.paid), status: r.status, note: r.note,
      payments: r.payments.map((p) => ({ id: p.id, amount: Number(p.amount), method: p.method, reference: p.reference, paidAt: p.paidAt, voided: !!p.voidedAt })),
    };
  });
  const live = rows.filter((r) => r.status !== "WAIVED");
  return NextResponse.json({
    success: true, month, rows, links: allLinks.filter((l) => l.isActive).map((l) => ({ id: l.id, doctor: docs.find((x) => x.id === l.doctorId)?.fullName || "Doctor", rentType: l.rentType, rentAmount: Number(l.rentAmount) })),
    summary: { total: live.reduce((s, r) => s + r.amount, 0), paid: live.reduce((s, r) => s + r.paid, 0), due: live.reduce((s, r) => s + Math.max(0, r.amount - r.paid), 0) },
  });
}

const body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("pay"), rentId: z.string(), amount: z.coerce.number().positive(), method: z.string().max(20).default("CASH"), reference: z.string().max(60).optional(), note: z.string().max(200).optional() }),
  z.object({ action: z.literal("waive"), rentId: z.string(), note: z.string().max(200).optional() }),
  z.object({ action: z.literal("unwaive"), rentId: z.string() }),
  z.object({ action: z.literal("voidPayment"), paymentId: z.string(), reason: z.string().trim().min(2).max(200) }),
  z.object({ action: z.literal("setAmount"), rentId: z.string(), amount: z.coerce.number().min(0), note: z.string().max(200).optional() }),
  z.object({ action: z.literal("addSession"), linkId: z.string(), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), amount: z.coerce.number().min(0).optional() }),
]);

export async function POST(req: Request) {
  const c: any = await diagCtx(true);
  if (c.error) return c.error;
  const did = c.diagnostic.id as string;
  const p = body.safeParse(await req.json().catch(() => ({})));
  if (!p.success) return NextResponse.json({ message: p.error.issues[0]?.message || "Invalid data" }, { status: 400 });
  const d: any = p.data;
  const audit = (tx: any, id: string, label: string, action: string, field: string, from: string, to: string) =>
    writeAudit(tx, { diagnosticId: did, entity: "DOCTOR_RENT", entityId: id, entityLabel: label, action, user: c.user, changes: [{ field, from, to }] } as any);
  try {
    await prisma.$transaction(async (tx) => {
      if (d.action === "addSession") {
        const l = await tx.diagnosticDoctor.findFirst({ where: { id: d.linkId, diagnosticId: did } });
        if (!l) throw new Error("NF");
        const r = await tx.diagnosticDoctorRent.create({ data: { diagnosticId: did, linkId: l.id, periodKey: d.date, kind: "MANUAL", amount: d.amount ?? Number(l.rentAmount), createdBy: uid(c) } });
        await audit(tx, r.id, d.date, "CREATE", "manual session", "", String(r.amount));
        return;
      }
      if (d.action === "voidPayment") {
        const pay = await tx.diagnosticDoctorRentPayment.findFirst({ where: { id: d.paymentId, diagnosticId: did } });
        if (!pay || pay.voidedAt) throw new Error("NF");
        await tx.diagnosticDoctorRentPayment.update({ where: { id: pay.id }, data: { voidedAt: new Date(), voidReason: d.reason } });
        await recompute(tx, pay.rentId);
        await audit(tx, pay.rentId, "payment", "VOID", "payment", String(pay.amount), d.reason);
        return;
      }
      const r = await tx.diagnosticDoctorRent.findFirst({ where: { id: d.rentId, diagnosticId: did } });
      if (!r) throw new Error("NF");
      if (d.action === "pay") {
        if (r.status === "WAIVED") throw new Error("WAIVED");
        if (d.amount > Number(r.amount) - Number(r.paid) + 0.001) throw new Error("OVER");
        await tx.diagnosticDoctorRentPayment.create({ data: { diagnosticId: did, rentId: r.id, amount: d.amount, method: d.method, reference: d.reference || null, note: d.note || null, receivedBy: uid(c) } });
        await recompute(tx, r.id);
        await audit(tx, r.id, r.periodKey, "PAY", "paid", String(r.paid), String(Number(r.paid) + d.amount));
      } else if (d.action === "waive") {
        await tx.diagnosticDoctorRent.update({ where: { id: r.id }, data: { status: "WAIVED", note: d.note || r.note } });
        await audit(tx, r.id, r.periodKey, "UPDATE", "status", r.status, "WAIVED");
      } else if (d.action === "unwaive") {
        await tx.diagnosticDoctorRent.update({ where: { id: r.id }, data: { status: "DUE" } });
        await recompute(tx, r.id);
        await audit(tx, r.id, r.periodKey, "UPDATE", "status", "WAIVED", "DUE");
      } else if (d.action === "setAmount") {
        if (d.amount < Number(r.paid)) throw new Error("BELOW");
        await tx.diagnosticDoctorRent.update({ where: { id: r.id }, data: { amount: d.amount, note: d.note || r.note } });
        await recompute(tx, r.id);
        await audit(tx, r.id, r.periodKey, "UPDATE", "amount", String(r.amount), String(d.amount));
      }
    });
    return NextResponse.json({ success: true });
  } catch (e: any) {
    const m: Record<string, string> = { NF: "Not found", WAIVED: "Waived rent-e payment hobe na", OVER: "Due-er beshi neya jabe na", BELOW: "Amount paid-er cheye kom hobe na" };
    if (m[e?.message]) return NextResponse.json({ message: m[e.message] }, { status: 400 });
    console.error("Doctor rent error:", e);
    return NextResponse.json({ message: "Save hoyni" }, { status: 500 });
  }
}
