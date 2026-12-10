import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { mgrCtx, scopeIds, staffNames } from "@/lib/diagnostic/hrMgr";
import { writeAudit } from "@/lib/diagnostic/audit";

const CATS = ["COMPUTER", "PHONE", "ID_CARD", "UNIFORM", "KEY", "TOOL", "OTHER"] as const;

export async function GET(req: Request) {
  const a = await mgrCtx(true);
  if (a.err) return a.err;
  const c = a.c, mgr = a.mgr;
  const did = c.diagnostic.id as string;
  const u = new URL(req.url);
  const mine = u.searchParams.get("mine") === "1";
  const staffId = u.searchParams.get("staffId");

  if (mine || staffId) {
    const sid = mine ? c.staff?.id : staffId;
    if (!sid) return NextResponse.json({ assignments: [] });
    if (!mine) {
      if (c.staff && !mgr) return NextResponse.json({ message: "No permission" }, { status: 403 });
      const ids = await scopeIds(did, mgr);
      if (ids && !ids.includes(sid)) return NextResponse.json({ message: "No permission" }, { status: 403 });
    }
    const rows = await prisma.diagnosticAssetAssignment.findMany({
      where: { diagnosticId: did, staffId: sid }, include: { asset: true }, orderBy: { createdAt: "desc" }, take: 100,
    });
    return NextResponse.json({ assignments: rows });
  }

  if (c.staff && !mgr) return NextResponse.json({ message: "No permission" }, { status: 403 });
  const status = u.searchParams.get("status");
  const q = (u.searchParams.get("q") || "").trim();
  const and: any[] = [{ diagnosticId: did }];
  if (mgr) and.push({ OR: [{ branchId: null }, { branchId: mgr.branchId || "__none__" }] });
  if (status && status !== "ALL") and.push({ status });
  if (q) and.push({ OR: [{ name: { contains: q, mode: "insensitive" } }, { code: { contains: q, mode: "insensitive" } }, { serial: { contains: q, mode: "insensitive" } }] });
  const assets = await prisma.diagnosticAsset.findMany({
    where: { AND: and }, orderBy: [{ status: "asc" }, { name: "asc" }], take: 500,
    include: { assignments: { where: { returnedAt: null }, take: 1 } },
  });
  const names = await staffNames(assets.flatMap((x) => x.assignments.map((y) => y.staffId)));
  return NextResponse.json({
    assets: assets.map((x) => ({
      ...x,
      holder: x.assignments[0] ? { staffId: x.assignments[0].staffId, name: names.get(x.assignments[0].staffId) || "Staff", since: x.assignments[0].assignedAt } : null,
      assignments: undefined,
    })),
  });
}

const Create = z.object({
  code: z.string().trim().min(1).max(30),
  name: z.string().trim().min(2).max(120),
  category: z.enum(CATS).default("OTHER"),
  serial: z.string().trim().max(80).optional(),
  note: z.string().trim().max(300).optional(),
  branchId: z.string().optional().nullable(),
});

export async function POST(req: Request) {
  const a = await mgrCtx();
  if (a.err) return a.err;
  const c = a.c, mgr = a.mgr;
  const p = Create.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ message: "Invalid information" }, { status: 400 });
  const d = p.data;
  const did = c.diagnostic.id as string;
  let branchId: string | null = d.branchId || null;
  if (mgr) branchId = mgr.branchId || null;
  if (branchId) {
    const b = await prisma.diagnosticBranch.findFirst({ where: { id: branchId, diagnosticId: did }, select: { id: true } });
    if (!b) return NextResponse.json({ message: "Branch not found" }, { status: 400 });
  }
  try {
    const row = await prisma.diagnosticAsset.create({
      data: { diagnosticId: did, branchId, code: d.code.toUpperCase(), name: d.name, category: d.category, serial: d.serial || null, note: d.note || null },
    });
    await writeAudit(prisma, { diagnosticId: did, entity: "ASSET", entityId: row.id, entityLabel: row.code + " " + row.name, action: "CREATE", user: c.user } as any);
    return NextResponse.json({ success: true, id: row.id });
  } catch (e: any) {
    if (e?.code === "P2002") return NextResponse.json({ message: "This code already exists" }, { status: 409 });
    return NextResponse.json({ message: "Save hoyni" }, { status: 500 });
  }
}
