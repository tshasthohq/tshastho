import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { staffCan } from "@/lib/diagnostic/perms";
import { dhakaDate } from "@/lib/diagnostic/hr";
import { writeAudit } from "@/lib/diagnostic/audit";

const D = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const Create = z.object({ type: z.enum(["SWAP", "COVER"]), date: D, targetId: z.string(), reason: z.string().trim().max(300).optional() });
const Act = z.object({ id: z.string(), action: z.enum(["ACCEPT", "DECLINE", "CANCEL", "APPROVE", "REJECT"]), note: z.string().trim().max(300).optional() });
const err = (m: string, s = 400) => NextResponse.json({ message: m }, { status: s });

async function names(ids: string[]) {
  const st = await prisma.diagnosticStaff.findMany({ where: { id: { in: ids } }, select: { id: true, userId: true } });
  const us = await prisma.user.findMany({ where: { id: { in: st.map((s) => s.userId) } }, select: { id: true, name: true } });
  const un = new Map(us.map((u) => [u.id, u.name]));
  return new Map(st.map((s) => [s.id, un.get(s.userId) || "Staff"]));
}
const rosterOf = (staffId: string, date: string) => prisma.diagnosticRoster.findUnique({ where: { staffId_date: { staffId, date } } });

export async function GET(req: Request) {
  const c = await diagCtx(false);
  if (c.error) return c.error;
  const did = c.diagnostic.id;
  const u = new URL(req.url);
  const mgr = !!c.staff && staffCan(String(c.staff.role), c.staff.permissions, "hr.manage");
  if (u.searchParams.get("colleagues") === "1") {
    if (!c.staff) return NextResponse.json([]);
    const st = await prisma.diagnosticStaff.findMany({ where: { diagnosticId: did, isActive: true, branchId: c.staff.branchId || null, id: { not: c.staff.id } }, select: { id: true } });
    const nm = await names(st.map((s) => s.id));
    return NextResponse.json(st.map((s) => ({ id: s.id, name: nm.get(s.id) })));
  }
  const manage = (!c.staff || mgr) && u.searchParams.get("mine") !== "1";
  const me = c.staff?.id || "__none__";
  const where: any = manage ? { diagnosticId: did, ...(c.staff ? { branchId: c.staff.branchId || null } : {}) } : { diagnosticId: did, OR: [{ requesterId: me }, { targetId: me }] };
  const rows = await prisma.diagnosticShiftSwap.findMany({ where, orderBy: { createdAt: "desc" }, take: 100 });
  const nm = await names([...new Set(rows.flatMap((r) => [r.requesterId, r.targetId]))]);
  return NextResponse.json({ me: c.staff?.id || null, rows: rows.map((r) => ({ ...r, requesterName: nm.get(r.requesterId), targetName: nm.get(r.targetId) })) });
}

export async function POST(req: Request) {
  const c = await diagCtx(false);
  if (c.error) return c.error;
  if (!c.staff) return err("Shudhu staff request korte pare");
  const p = Create.safeParse(await req.json().catch(() => null));
  if (!p.success) return err("Data thik nai");
  const d = p.data, did = c.diagnostic.id, me = c.staff;
  if (d.date < dhakaDate()) return err("Ager tarikh-e hobe na");
  if (d.targetId === me.id) return err("Nijer sathe swap hobe na");
  const target = await prisma.diagnosticStaff.findFirst({ where: { id: d.targetId, diagnosticId: did, isActive: true, branchId: me.branchId || null }, select: { id: true } });
  if (!target) return err("Sathi pawa jayni (ek-i branch-er hote hobe)", 404);
  const [rq, tg, dup] = await Promise.all([
    rosterOf(me.id, d.date), rosterOf(target.id, d.date),
    prisma.diagnosticShiftSwap.findFirst({ where: { diagnosticId: did, requesterId: me.id, date: d.date, status: { in: ["PENDING_TARGET", "PENDING_MANAGER"] } }, select: { id: true } }),
  ]);
  if (!rq || rq.isOff || !rq.shiftId) return err("Oi din apnar roster-e shift nai");
  if (d.type === "SWAP" && !tg) return err("Sathir oi din-er roster set kora nai");
  if (d.type === "COVER" && tg && !tg.isOff && tg.shiftId) return err("Sathi oi din-e already duty-te");
  if (dup) return err("Oi din-er jonno ekta request already cholchhe", 409);
  const row = await prisma.diagnosticShiftSwap.create({ data: { diagnosticId: did, branchId: me.branchId || null, type: d.type, date: d.date, requesterId: me.id, targetId: target.id, reason: d.reason || null } });
  return NextResponse.json(row);
}

export async function PATCH(req: Request) {
  const c = await diagCtx(false);
  if (c.error) return c.error;
  const p = Act.safeParse(await req.json().catch(() => null));
  if (!p.success) return err("Data thik nai");
  const did = c.diagnostic.id, a = p.data.action, note = p.data.note || null;
  const sw = await prisma.diagnosticShiftSwap.findFirst({ where: { id: p.data.id, diagnosticId: did } });
  if (!sw) return err("Pawa jayni", 404);

  if (a === "ACCEPT" || a === "DECLINE") {
    if (!c.staff || c.staff.id !== sw.targetId || sw.status !== "PENDING_TARGET") return err("Eta apni korte parben na", 403);
    return NextResponse.json(await prisma.diagnosticShiftSwap.update({ where: { id: sw.id }, data: { status: a === "ACCEPT" ? "PENDING_MANAGER" : "REJECTED", targetNote: note } }));
  }
  if (a === "CANCEL") {
    if (!c.staff || c.staff.id !== sw.requesterId || !["PENDING_TARGET", "PENDING_MANAGER"].includes(sw.status)) return err("Cancel kora jabe na", 403);
    return NextResponse.json(await prisma.diagnosticShiftSwap.update({ where: { id: sw.id }, data: { status: "CANCELLED" } }));
  }

  const mgr = !!c.staff && staffCan(String(c.staff.role), c.staff.permissions, "hr.manage") && sw.branchId === (c.staff.branchId || null);
  if (c.staff && !mgr) return err("Approve korar permission nai", 403);
  if (c.staff && (c.staff.id === sw.requesterId || c.staff.id === sw.targetId)) return err("Nijer swap nije approve kora jabe na", 403);
  if (sw.status !== "PENDING_MANAGER") return err("Status " + sw.status + ", ei action chole na", 409);
  const label = `${sw.type} ${sw.date}`;

  if (a === "REJECT") {
    const row = await prisma.diagnosticShiftSwap.update({ where: { id: sw.id }, data: { status: "REJECTED", decidedBy: c.user.id, decidedAt: new Date(), decisionNote: note } });
    await writeAudit(prisma, { diagnosticId: did, entity: "SHIFT_SWAP", entityId: sw.id, entityLabel: label, action: "UPDATE", user: c.user, reason: note || "Rejected" } as any);
    return NextResponse.json(row);
  }

  if (sw.date < dhakaDate()) return err("Tarikh periye geche");
  const [rq, tg] = await Promise.all([rosterOf(sw.requesterId, sw.date), rosterOf(sw.targetId, sw.date)]);
  if (!rq || rq.isOff || !rq.shiftId) return err("Requester-er roster bodle geche, abar check korun");
  if (sw.type === "SWAP" && !tg) return err("Sathir roster nai");
  if (sw.type === "COVER" && tg && !tg.isOff && tg.shiftId) return err("Sathi oi din-e duty-te");
  const up = (staffId: string, v: { shiftId: string | null; isOff: boolean }) =>
    prisma.diagnosticRoster.upsert({
      where: { staffId_date: { staffId, date: sw.date } },
      create: { diagnosticId: did, staffId, branchId: sw.branchId, date: sw.date, shiftId: v.shiftId, isOff: v.isOff, createdBy: c.user.id },
      update: { shiftId: v.shiftId, isOff: v.isOff, createdBy: c.user.id },
    });
  const ops: any[] = [up(sw.targetId, { shiftId: rq.shiftId, isOff: false })];
  ops.push(sw.type === "SWAP" ? up(sw.requesterId, { shiftId: tg!.shiftId, isOff: tg!.isOff }) : up(sw.requesterId, { shiftId: null, isOff: true }));
  ops.push(prisma.diagnosticShiftSwap.update({ where: { id: sw.id }, data: { status: "APPROVED", decidedBy: c.user.id, decidedAt: new Date(), decisionNote: note } }));
  await prisma.$transaction(ops);
  await writeAudit(prisma, { diagnosticId: did, entity: "SHIFT_SWAP", entityId: sw.id, entityLabel: label, action: "UPDATE", user: c.user, reason: "Approved, roster updated" } as any);
  return NextResponse.json({ ok: true });
}
