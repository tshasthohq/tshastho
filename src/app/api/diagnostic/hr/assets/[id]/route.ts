import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { mgrCtx, inScope } from "@/lib/diagnostic/hrMgr";
import { writeAudit } from "@/lib/diagnostic/audit";
import { dhakaDate } from "@/lib/diagnostic/hr";

const Body = z.object({
  action: z.enum(["EDIT", "ASSIGN", "RETURN", "LOST", "RETIRE", "RESTORE"]),
  name: z.string().trim().min(2).max(120).optional(),
  category: z.enum(["COMPUTER", "PHONE", "ID_CARD", "UNIFORM", "KEY", "TOOL", "OTHER"]).optional(),
  serial: z.string().trim().max(80).optional().nullable(),
  note: z.string().trim().max(300).optional().nullable(),
  staffId: z.string().optional(),
  condition: z.string().trim().max(120).optional(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const a = await mgrCtx();
  if (a.err) return a.err;
  const c = a.c, mgr = a.mgr;
  const { id } = await params;
  const did = c.diagnostic.id as string;
  const asset = await prisma.diagnosticAsset.findFirst({ where: { id, diagnosticId: did } });
  if (!asset) return NextResponse.json({ message: "Asset paowa jayni" }, { status: 404 });
  if (mgr && asset.branchId && asset.branchId !== mgr.branchId) return NextResponse.json({ message: "Onno branch-er asset" }, { status: 403 });
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ message: "Tothyo thik nai" }, { status: 400 });
  const d = p.data;
  const label = asset.code + " " + asset.name;
  const log = (action: string, reason?: string) =>
    writeAudit(prisma, { diagnosticId: did, entity: "ASSET", entityId: id, entityLabel: label, action, user: c.user, reason } as any);
  const open = await prisma.diagnosticAssetAssignment.findFirst({ where: { assetId: id, returnedAt: null } });

  if (d.action === "EDIT") {
    const data: any = {};
    if (d.name) data.name = d.name;
    if (d.category) data.category = d.category;
    if (d.serial !== undefined) data.serial = d.serial || null;
    if (d.note !== undefined) data.note = d.note || null;
    await prisma.diagnosticAsset.update({ where: { id }, data });
    await log("UPDATE", "edit");
    return NextResponse.json({ success: true });
  }
  if (d.action === "ASSIGN") {
    if (asset.status !== "AVAILABLE" || open) return NextResponse.json({ message: "Asset ekhon available na" }, { status: 409 });
    if (!d.staffId) return NextResponse.json({ message: "Staff nirbachon korun" }, { status: 400 });
    const st = await prisma.diagnosticStaff.findFirst({ where: { id: d.staffId, diagnosticId: did, isActive: true }, select: { id: true } });
    if (!st) return NextResponse.json({ message: "Staff paowa jayni" }, { status: 404 });
    if (!(await inScope(mgr, did, st.id))) return NextResponse.json({ message: "Onno branch-er staff" }, { status: 403 });
    await prisma.$transaction([
      prisma.diagnosticAssetAssignment.create({ data: { diagnosticId: did, assetId: id, staffId: st.id, assignedAt: dhakaDate(), assignedBy: c.user.id, conditionOut: d.condition || null, note: d.note || null } }),
      prisma.diagnosticAsset.update({ where: { id }, data: { status: "ASSIGNED" } }),
    ]);
    await log("UPDATE", "assigned to staff " + st.id);
    return NextResponse.json({ success: true });
  }
  if (d.action === "RETURN" || d.action === "LOST") {
    if (!open) return NextResponse.json({ message: "Kono open assignment nai" }, { status: 409 });
    const lost = d.action === "LOST";
    await prisma.$transaction([
      prisma.diagnosticAssetAssignment.update({ where: { id: open.id }, data: { returnedAt: dhakaDate(), returnedTo: c.user.id, conditionIn: lost ? "LOST" : d.condition || null, note: d.note || open.note } }),
      prisma.diagnosticAsset.update({ where: { id }, data: { status: lost ? "LOST" : "AVAILABLE" } }),
    ]);
    await log("UPDATE", lost ? "marked lost" : "returned");
    return NextResponse.json({ success: true });
  }
  if (d.action === "RETIRE") {
    if (asset.status !== "AVAILABLE") return NextResponse.json({ message: "Age ferot nin" }, { status: 409 });
    await prisma.diagnosticAsset.update({ where: { id }, data: { status: "RETIRED" } });
    await log("UPDATE", "retired");
    return NextResponse.json({ success: true });
  }
  if (!["LOST", "RETIRED"].includes(asset.status)) return NextResponse.json({ message: "Restore korar dorkar nai" }, { status: 409 });
  await prisma.diagnosticAsset.update({ where: { id }, data: { status: "AVAILABLE" } });
  await log("UPDATE", "restored");
  return NextResponse.json({ success: true });
}
