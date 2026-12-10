import { NextResponse } from "next/server";
import { z } from "zod";
import { DiagnosticStaffRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { hrCtx } from "@/lib/diagnostic/hrAccess";
import { staffCan } from "@/lib/diagnostic/perms";
import { dhakaDate } from "@/lib/diagnostic/hr";
import { writeAudit } from "@/lib/diagnostic/audit";

const D = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const Body = z.object({
  title: z.string().trim().min(2).max(120), body: z.string().trim().min(1).max(4000),
  important: z.boolean().default(false), pinned: z.boolean().default(false),
  branchId: z.string().optional().nullable(), role: z.nativeEnum(DiagnosticStaffRole).optional().nullable(), expiresOn: D.optional().nullable(),
});
const Patch = Body.partial().extend({ id: z.string(), isActive: z.boolean().optional() });

export async function GET(req: Request) {
  const c = await diagCtx(false);
  if (c.error) return c.error;
  const did = c.diagnostic.id, today = dhakaDate();
  const mine = new URL(req.url).searchParams.get("mine") === "1";
  const mgr = !!c.staff && staffCan(String(c.staff.role), c.staff.permissions, "hr.manage");
  const asManager = (!c.staff || mgr) && !mine;
  const scopeBranch = c.staff && mgr ? (c.staff.branchId || "__none__") : null;

  if (!asManager) {
    if (!c.staff) return NextResponse.json({ notices: [], unread: 0 });
    const [rows, reads] = await Promise.all([
      prisma.diagnosticNotice.findMany({
        where: { diagnosticId: did, isActive: true, AND: [
          { OR: [{ expiresOn: null }, { expiresOn: { gte: today } }] },
          { OR: [{ branchId: null }, { branchId: c.staff.branchId || "__none__" }] },
          { OR: [{ role: null }, { role: String(c.staff.role) }] },
        ] },
        orderBy: [{ pinned: "desc" }, { createdAt: "desc" }], take: 100,
      }),
      prisma.diagnosticNoticeRead.findMany({ where: { diagnosticId: did, staffId: c.staff.id }, select: { noticeId: true } }),
    ]);
    const rs = new Set(reads.map((r) => r.noticeId));
    const notices = rows.map((n) => ({ ...n, read: rs.has(n.id) }));
    return NextResponse.json({ notices, unread: notices.filter((n) => !n.read).length });
  }

  const [rows, staff] = await Promise.all([prisma.diagnosticNotice.findMany({ where: { diagnosticId: did, ...(scopeBranch ? { branchId: scopeBranch } : {}) }, orderBy: [{ createdAt: "desc" }], take: 100 }), prisma.diagnosticStaff.findMany({ where: { diagnosticId: did, isActive: true, ...(scopeBranch ? { branchId: scopeBranch } : {}) }, select: { id: true, branchId: true, role: true, userId: true } })]);
    const [users, reads] = await Promise.all([prisma.user.findMany({ where: { id: { in: staff.map((s) => s.userId) } }, select: { id: true, name: true } }), prisma.diagnosticNoticeRead.findMany({ where: { diagnosticId: did, noticeId: { in: rows.map((r) => r.id) } }, select: { noticeId: true, staffId: true } })]);
  const un = new Map(users.map((x) => [x.id, x.name]));
    const rs = new Set(reads.map((r) => r.noticeId + ":" + r.staffId));
  return NextResponse.json({
    notices: rows.map((n) => {
      const tgt = staff.filter((s) => (!n.branchId || s.branchId === n.branchId) && (!n.role || String(s.role) === n.role));
      const unread = tgt.filter((s) => !rs.has(n.id + ":" + s.id));
      return { ...n, targetCount: tgt.length, readCount: tgt.length - unread.length, unreadNames: unread.map((s) => un.get(s.userId) || "Staff") };
    }),
  });
}

export async function POST(req: Request) {
  const c = await hrCtx();
  if (c.error) return c.error;
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ message: "Invalid data (title min 2, body required)" }, { status: 400 });
  const d = p.data, did = c.diagnostic.id;
  if (c.scopeBranch === "__none__") return NextResponse.json({ message: "Your branch is not set" }, { status: 403 });
  const branchId = c.scopeBranch || d.branchId || null;
  if (branchId && !c.scopeBranch) {
    const b = await prisma.diagnosticBranch.findFirst({ where: { id: branchId, diagnosticId: did }, select: { id: true } });
    if (!b) return NextResponse.json({ message: "Branch not found" }, { status: 404 });
  }
  const row = await prisma.diagnosticNotice.create({ data: { diagnosticId: did, title: d.title, body: d.body, important: d.important, pinned: d.pinned, branchId, role: d.role || null, expiresOn: d.expiresOn || null, createdBy: c.user.id } });
  await writeAudit(prisma, { diagnosticId: did, entity: "NOTICE", entityId: row.id, entityLabel: d.title, action: "CREATE", user: c.user } as any);
  return NextResponse.json(row);
}

export async function PATCH(req: Request) {
  const c = await hrCtx();
  if (c.error) return c.error;
  const p = Patch.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ message: "Invalid data" }, { status: 400 });
  const { id, ...rest } = p.data;
  const n = await prisma.diagnosticNotice.findFirst({ where: { id, diagnosticId: c.diagnostic.id } });
  if (!n) return NextResponse.json({ message: "Not found" }, { status: 404 });
  if (c.scopeBranch && n.branchId !== c.scopeBranch) return NextResponse.json({ message: "Ei notice apnar branch-er na" }, { status: 403 });
  const data: any = {};
  for (const k of ["title", "body", "important", "pinned", "expiresOn", "isActive"] as const) if ((rest as any)[k] !== undefined) data[k] = (rest as any)[k];
  const row = await prisma.diagnosticNotice.update({ where: { id }, data });
  await writeAudit(prisma, { diagnosticId: c.diagnostic.id, entity: "NOTICE", entityId: id, entityLabel: row.title, action: "UPDATE", user: c.user, reason: rest.isActive === false ? "Archived" : undefined } as any);
  return NextResponse.json(row);
}

// Staff "porechi"
export async function PUT(req: Request) {
  const c = await diagCtx(false);
  if (c.error) return c.error;
  if (!c.staff) return NextResponse.json({ message: "Shudhu staff" }, { status: 400 });
  const p = z.object({ id: z.string() }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ message: "Invalid" }, { status: 400 });
  const n = await prisma.diagnosticNotice.findFirst({ where: { id: p.data.id, diagnosticId: c.diagnostic.id }, select: { id: true } });
  if (!n) return NextResponse.json({ message: "Not found" }, { status: 404 });
  await prisma.diagnosticNoticeRead.upsert({
    where: { noticeId_staffId: { noticeId: n.id, staffId: c.staff.id } },
    create: { diagnosticId: c.diagnostic.id, noticeId: n.id, staffId: c.staff.id }, update: {},
  });
  return NextResponse.json({ ok: true });
}
