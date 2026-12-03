import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { mgrCtx, scopeIds, inScope } from "@/lib/diagnostic/hrMgr";
import { writeAudit } from "@/lib/diagnostic/audit";
import { dhakaDate } from "@/lib/diagnostic/hr";

const KINDS = ["DOCUMENT", "ASSET", "TRAINING", "SYSTEM", "OTHER"] as const;
const D = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const addDays = (d: string, n: number) => {
  const x = new Date(d + "T00:00:00Z");
  x.setUTCDate(x.getUTCDate() + n);
  return x.toISOString().slice(0, 10);
};

export async function GET(req: Request) {
  const a = await mgrCtx(true);
  if (a.err) return a.err;
  const c = a.c, mgr = a.mgr;
  const did = c.diagnostic.id as string;
  const u = new URL(req.url);
  if (u.searchParams.get("mine") === "1") {
    if (!c.staff) return NextResponse.json({ items: [] });
    const items = await prisma.diagnosticOnboardingItem.findMany({ where: { diagnosticId: did, staffId: c.staff.id }, orderBy: [{ done: "asc" }, { dueDate: "asc" }], take: 200 });
    return NextResponse.json({ items });
  }
  if (c.staff && !mgr) return NextResponse.json({ message: "Permission nai" }, { status: 403 });
  if (u.searchParams.get("templates") === "1") {
    const templates = await prisma.diagnosticChecklistTemplate.findMany({ where: { diagnosticId: did }, orderBy: [{ sort: "asc" }, { createdAt: "asc" }] });
    return NextResponse.json({ templates });
  }
  const sid = u.searchParams.get("staffId");
  if (!sid) return NextResponse.json({ items: [] });
  const ids = await scopeIds(did, mgr);
  if (ids && !ids.includes(sid)) return NextResponse.json({ message: "Permission nai" }, { status: 403 });
  const items = await prisma.diagnosticOnboardingItem.findMany({ where: { diagnosticId: did, staffId: sid }, orderBy: [{ done: "asc" }, { dueDate: "asc" }], take: 200 });
  return NextResponse.json({ items });
}

const Body = z.object({
  action: z.enum(["ADD_TEMPLATE", "DEL_TEMPLATE", "APPLY", "ADD_ITEM"]),
  id: z.string().optional(),
  title: z.string().trim().min(2).max(160).optional(),
  kind: z.enum(KINDS).optional(),
  dueDays: z.number().int().min(0).max(365).optional(),
  staffId: z.string().optional(),
  joinDate: D.optional(),
  dueDate: D.optional().nullable(),
});

export async function POST(req: Request) {
  const a = await mgrCtx();
  if (a.err) return a.err;
  const c = a.c, mgr = a.mgr;
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ message: "Tothyo thik nai" }, { status: 400 });
  const d = p.data;
  const did = c.diagnostic.id as string;
  const log = (entity: string, id: string, label: string, action: string, reason?: string) =>
    writeAudit(prisma, { diagnosticId: did, entity, entityId: id, entityLabel: label, action, user: c.user, reason } as any);

  if (d.action === "ADD_TEMPLATE") {
    if (mgr) return NextResponse.json({ message: "Template shudhu owner" }, { status: 403 });
    if (!d.title) return NextResponse.json({ message: "Title din" }, { status: 400 });
    const n = await prisma.diagnosticChecklistTemplate.count({ where: { diagnosticId: did } });
    const row = await prisma.diagnosticChecklistTemplate.create({ data: { diagnosticId: did, title: d.title, kind: d.kind || "OTHER", dueDays: d.dueDays ?? 7, sort: n } });
    await log("CHECKLIST_TEMPLATE", row.id, d.title, "CREATE");
    return NextResponse.json({ success: true });
  }
  if (d.action === "DEL_TEMPLATE") {
    if (mgr) return NextResponse.json({ message: "Template shudhu owner" }, { status: 403 });
    const t = await prisma.diagnosticChecklistTemplate.findFirst({ where: { id: d.id || "", diagnosticId: did } });
    if (!t) return NextResponse.json({ message: "Paowa jayni" }, { status: 404 });
    await prisma.diagnosticChecklistTemplate.delete({ where: { id: t.id } });
    await log("CHECKLIST_TEMPLATE", t.id, t.title, "DELETE");
    return NextResponse.json({ success: true });
  }

  if (!d.staffId) return NextResponse.json({ message: "Staff nirbachon korun" }, { status: 400 });
  const st = await prisma.diagnosticStaff.findFirst({ where: { id: d.staffId, diagnosticId: did }, select: { id: true } });
  if (!st) return NextResponse.json({ message: "Staff paowa jayni" }, { status: 404 });
  if (!(await inScope(mgr, did, st.id))) return NextResponse.json({ message: "Onno branch-er staff" }, { status: 403 });

  if (d.action === "APPLY") {
    const base = d.joinDate || dhakaDate();
    const tpls = await prisma.diagnosticChecklistTemplate.findMany({ where: { diagnosticId: did, isActive: true }, orderBy: { sort: "asc" } });
    if (!tpls.length) return NextResponse.json({ message: "Age template banan" }, { status: 400 });
    const have = await prisma.diagnosticOnboardingItem.findMany({ where: { diagnosticId: did, staffId: st.id }, select: { title: true } });
    const hs = new Set(have.map((h) => h.title));
    const fresh = tpls.filter((t) => !hs.has(t.title));
    if (fresh.length) {
      await prisma.diagnosticOnboardingItem.createMany({
        data: fresh.map((t) => ({ diagnosticId: did, staffId: st.id, title: t.title, kind: t.kind, dueDate: addDays(base, t.dueDays), createdBy: c.user.id })),
      });
    }
    await log("ONBOARDING", st.id, "checklist", "CREATE", "applied " + fresh.length + " items");
    return NextResponse.json({ success: true, added: fresh.length });
  }
  if (!d.title) return NextResponse.json({ message: "Title din" }, { status: 400 });
  const row = await prisma.diagnosticOnboardingItem.create({ data: { diagnosticId: did, staffId: st.id, title: d.title, kind: d.kind || "OTHER", dueDate: d.dueDate || null, createdBy: c.user.id } });
  await log("ONBOARDING", row.id, d.title, "CREATE");
  return NextResponse.json({ success: true });
}
