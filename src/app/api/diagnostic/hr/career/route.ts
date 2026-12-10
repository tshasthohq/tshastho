import { NextResponse } from "next/server";
import { z } from "zod";
import { DiagnosticStaffRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { dhakaDate } from "@/lib/diagnostic/hr";
import { writeAudit } from "@/lib/diagnostic/audit";

const n = (v: any) => Number(v || 0);
const DEFAULT_ITEMS = [
  { key: "assets", label: "ID card / uniform / equipment ferot", done: false },
  { key: "access", label: "System access ar key bondho", done: false },
  { key: "advance", label: "Advance / loan hishab clear", done: false },
  { key: "salary", label: "Baki salary settle", done: false },
  { key: "handover", label: "Kaj handover (pending report/sample)", done: false },
  { key: "interview", label: "Exit interview", done: false },
  { key: "letter", label: "Experience / release letter deya", done: false },
];
const D = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const transferSchema = z.object({
  action: z.literal("TRANSFER"), staffId: z.string(),
  toBranchId: z.string().optional(), toRole: z.nativeEnum(DiagnosticStaffRole).optional(),
  toDesignation: z.string().max(80).optional(), effectiveDate: D, reason: z.string().min(3),
});
const clearSchema = z.object({
  action: z.literal("CLEARANCE"), staffId: z.string(), lastWorkingDate: D.optional().nullable(),
  items: z.array(z.object({ key: z.string(), label: z.string(), done: z.boolean(), note: z.string().optional() })),
  settlementNote: z.string().max(1000).optional().nullable(), complete: z.boolean().optional(), deactivate: z.boolean().optional(),
});

async function loadStaff(did: string, staffId: string) {
  return prisma.diagnosticStaff.findFirst({ where: { id: staffId, diagnosticId: did }, select: { id: true, branchId: true, role: true, isActive: true, user: { select: { name: true } } } });
}

export async function GET(req: Request) {
  const c = await diagCtx(true);
  if (c.error) return c.error;
  const did = c.diagnostic.id;
  const staffId = new URL(req.url).searchParams.get("staffId") || "";
  const staff = await loadStaff(did, staffId);
  if (!staff) return NextResponse.json({ message: "Staff not found" }, { status: 404 });
  const lockedRuns = await prisma.diagnosticPayrollRun.findMany({ where: { diagnosticId: did, status: "LOCKED" }, select: { id: true } });
  const [profile, transfers, branches, clearance, advances, lines] = await Promise.all([
    prisma.diagnosticStaffProfile.findFirst({ where: { diagnosticId: did, staffId }, select: { designation: true, employmentStatus: true, exitDate: true } }),
    prisma.diagnosticStaffTransfer.findMany({ where: { diagnosticId: did, staffId }, orderBy: { createdAt: "desc" } }),
    prisma.diagnosticBranch.findMany({ where: { diagnosticId: did }, select: { id: true, name: true } }),
    prisma.diagnosticStaffClearance.findUnique({ where: { diagnosticId_staffId: { diagnosticId: did, staffId } } }),
    prisma.diagnosticStaffAdvance.findMany({ where: { diagnosticId: did, staffId, status: "ACTIVE" }, select: { amount: true, recovered: true } }),
    prisma.diagnosticPayrollLine.findMany({ where: { diagnosticId: did, staffId, runId: { in: lockedRuns.map((r) => r.id) } }, select: { netPay: true, paidAmount: true } }),
  ]);
  const bn = new Map(branches.map((b) => [b.id, b.name]));
  return NextResponse.json({
    staff: { id: staff.id, name: staff.user?.name || "", branchId: staff.branchId, role: staff.role, isActive: staff.isActive, designation: profile?.designation || "", employmentStatus: profile?.employmentStatus || "ACTIVE", exitDate: profile?.exitDate || null },
    branches, roles: Object.values(DiagnosticStaffRole),
    transfers: transfers.map((t) => ({ ...t, fromBranchName: t.fromBranchId ? bn.get(t.fromBranchId) || "?" : "", toBranchName: t.toBranchId ? bn.get(t.toBranchId) || "?" : "" })),
    clearance: clearance ? { status: clearance.status, lastWorkingDate: clearance.lastWorkingDate, items: clearance.items, settlementNote: clearance.settlementNote, completedAt: clearance.completedAt } : { status: "NOT_STARTED", lastWorkingDate: profile?.exitDate || "", items: DEFAULT_ITEMS, settlementNote: "", completedAt: null },
    dues: { advance: Math.round(advances.reduce((a, x) => a + n(x.amount) - n(x.recovered), 0)), salary: Math.round(lines.reduce((a, l) => a + Math.max(0, n(l.netPay) - n(l.paidAmount)), 0)) },
  });
}

export async function POST(req: Request) {
  const c = await diagCtx(true);
  if (c.error) return c.error;
  const did = c.diagnostic.id;
  const body = await req.json().catch(() => null);

  if (body?.action === "TRANSFER") {
    const p = transferSchema.safeParse(body);
    if (!p.success) return NextResponse.json({ message: "Invalid data (reason needs at least 3 characters)" }, { status: 400 });
    const x = p.data;
    if (x.effectiveDate > dhakaDate()) return NextResponse.json({ message: "Future tarikh ekhon support kore na, ajker ba ager tarikh din" }, { status: 400 });
    const staff = await loadStaff(did, x.staffId);
    if (!staff) return NextResponse.json({ message: "Staff not found" }, { status: 404 });
    if (x.toBranchId) {
      const b = await prisma.diagnosticBranch.findFirst({ where: { id: x.toBranchId, diagnosticId: did }, select: { id: true } });
      if (!b) return NextResponse.json({ message: "Branch not found" }, { status: 404 });
    }
    const profile = await prisma.diagnosticStaffProfile.findFirst({ where: { diagnosticId: did, staffId: x.staffId }, select: { designation: true } });
    const newBranch = x.toBranchId || staff.branchId, newRole = x.toRole || staff.role, newDesig = x.toDesignation ?? profile?.designation ?? null;
    const changed = newBranch !== staff.branchId || newRole !== staff.role || (x.toDesignation !== undefined && newDesig !== (profile?.designation ?? null));
    if (!changed) return NextResponse.json({ message: "Kichu bodlayni" }, { status: 400 });
    await prisma.$transaction([
      prisma.diagnosticStaff.update({ where: { id: staff.id }, data: { branchId: newBranch, role: newRole } }),
      ...(x.toDesignation !== undefined ? [prisma.diagnosticStaffProfile.updateMany({ where: { diagnosticId: did, staffId: x.staffId }, data: { designation: newDesig } })] : []),
      prisma.diagnosticStaffTransfer.create({ data: { diagnosticId: did, staffId: x.staffId, fromBranchId: staff.branchId, toBranchId: newBranch, fromRole: staff.role, toRole: newRole, fromDesignation: profile?.designation ?? null, toDesignation: newDesig, effectiveDate: x.effectiveDate, reason: x.reason, createdBy: c.user.id } }),
    ]);
    await writeAudit(prisma, { diagnosticId: did, entity: "STAFF", entityId: staff.id, entityLabel: staff.user?.name || staff.id, action: "UPDATE", user: c.user, reason: `Transfer/role change: ${x.reason}` } as any);
    return NextResponse.json({ ok: true });
  }

  if (body?.action === "CLEARANCE") {
    const p = clearSchema.safeParse(body);
    if (!p.success) return NextResponse.json({ message: "Invalid data" }, { status: 400 });
    const x = p.data;
    const staff = await loadStaff(did, x.staffId);
    if (!staff) return NextResponse.json({ message: "Staff not found" }, { status: 404 });
    if (x.complete && !x.items.every((i) => i.done)) return NextResponse.json({ message: "Cannot complete until all items are ticked" }, { status: 400 });
    const data = { lastWorkingDate: x.lastWorkingDate || null, items: x.items as any, settlementNote: x.settlementNote || null, status: x.complete ? "DONE" : "OPEN", completedAt: x.complete ? new Date() : null };
    await prisma.diagnosticStaffClearance.upsert({
      where: { diagnosticId_staffId: { diagnosticId: did, staffId: x.staffId } },
      create: { diagnosticId: did, staffId: x.staffId, createdBy: c.user.id, ...data }, update: data,
    });
    if (x.complete && x.deactivate) await prisma.diagnosticStaff.update({ where: { id: staff.id }, data: { isActive: false } });
    await writeAudit(prisma, { diagnosticId: did, entity: "STAFF", entityId: staff.id, entityLabel: staff.user?.name || staff.id, action: "UPDATE", user: c.user, reason: x.complete ? `Resign clearance complete${x.deactivate ? " (access off)" : ""}` : "Resign clearance update" } as any);
    return NextResponse.json({ ok: true });
  }
  return NextResponse.json({ message: "Invalid action" }, { status: 400 });
}
