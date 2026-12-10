import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { mgrCtx, scopeIds, staffNames, inScope } from "@/lib/diagnostic/hrMgr";
import { writeAudit } from "@/lib/diagnostic/audit";

export const CRITERIA = ["Quality of work", "Punctuality", "Teamwork", "Communication", "Initiative", "Patient care"];

export async function GET(req: Request) {
  const a = await mgrCtx(true);
  if (a.err) return a.err;
  const c = a.c, mgr = a.mgr;
  const did = c.diagnostic.id as string;
  const u = new URL(req.url);

  if (u.searchParams.get("mine") === "1") {
    if (!c.staff) return NextResponse.json({ appraisals: [] });
    const rows = await prisma.diagnosticAppraisal.findMany({ relationLoadStrategy: "join",
      where: { diagnosticId: did, staffId: c.staff.id, status: { in: ["SUBMITTED", "ACKNOWLEDGED"] } },
      include: { cycle: true }, orderBy: { createdAt: "desc" }, take: 20,
    });
    // salary/recommendation stay private to management
    return NextResponse.json({ appraisals: rows.map((r) => ({ ...r, recommendation: undefined, incrementPct: undefined })) });
  }
  if (c.staff && !mgr) return NextResponse.json({ message: "No permission" }, { status: 403 });

  if (u.searchParams.get("cycles") === "1") {
    const cycles = await prisma.diagnosticAppraisalCycle.findMany({ where: { diagnosticId: did }, orderBy: { createdAt: "desc" }, take: 50 });
    return NextResponse.json({ cycles, criteria: CRITERIA });
  }
  const cycleId = u.searchParams.get("cycleId");
  if (!cycleId) return NextResponse.json({ appraisals: [], staff: [] });
  const ids = await scopeIds(did, mgr);
  const where: any = { diagnosticId: did, cycleId };
  if (ids) where.staffId = { in: ids };
  const [rows, st] = await Promise.all([prisma.diagnosticAppraisal.findMany({ where, take: 500 }), prisma.diagnosticStaff.findMany({ where: { diagnosticId: did, isActive: true, ...(ids ? { id: { in: ids } } : {}) }, select: { id: true } })]);
  const names = await staffNames(st.map((s) => s.id));
  return NextResponse.json({ appraisals: rows, staff: st.map((s) => ({ id: s.id, name: names.get(s.id) || "Staff" })) });
}

const Body = z.object({
  action: z.enum(["CYCLE", "CLOSE", "REOPEN", "SAVE", "ACK"]),
  id: z.string().optional(),
  name: z.string().trim().min(2).max(100).optional(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  cycleId: z.string().optional(),
  staffId: z.string().optional(),
  ratings: z.record(z.string(), z.number().int().min(1).max(5)).optional(),
  strengths: z.string().trim().max(1000).optional().nullable(),
  improvements: z.string().trim().max(1000).optional().nullable(),
  goals: z.string().trim().max(1000).optional().nullable(),
  recommendation: z.enum(["NONE", "INCREMENT", "PROMOTION", "TRAINING", "WARNING"]).optional(),
  incrementPct: z.number().min(0).max(100).optional().nullable(),
  submit: z.boolean().optional(),
  comment: z.string().trim().max(500).optional(),
});

export async function POST(req: Request) {
  const a = await mgrCtx(true);
  if (a.err) return a.err;
  const c = a.c, mgr = a.mgr;
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ message: "Invalid information" }, { status: 400 });
  const d = p.data;
  const did = c.diagnostic.id as string;
  const log = (entity: string, id: string, label: string, action: string, reason?: string) =>
    writeAudit(prisma, { diagnosticId: did, entity, entityId: id, entityLabel: label, action, user: c.user, reason } as any);

  if (d.action === "ACK") {
    if (!c.staff) return NextResponse.json({ message: "No permission" }, { status: 403 });
    const ap = await prisma.diagnosticAppraisal.findFirst({ where: { id: d.id || "", diagnosticId: did, staffId: c.staff.id } });
    if (!ap || ap.status !== "SUBMITTED") return NextResponse.json({ message: "Cannot acknowledge" }, { status: 409 });
    await prisma.diagnosticAppraisal.update({ where: { id: ap.id }, data: { status: "ACKNOWLEDGED", acknowledgedAt: new Date(), staffComment: d.comment || null } });
    await log("APPRAISAL", ap.id, "acknowledged", "UPDATE", "staff acknowledged");
    return NextResponse.json({ success: true });
  }

  if (c.staff && !mgr) return NextResponse.json({ message: "No permission" }, { status: 403 });

  if (d.action === "CYCLE") {
    if (c.staff) return NextResponse.json({ message: "Cycle shudhu owner" }, { status: 403 });
    if (!d.name || !d.startDate || !d.endDate || d.endDate < d.startDate) return NextResponse.json({ message: "Provide a valid name and dates" }, { status: 400 });
    const row = await prisma.diagnosticAppraisalCycle.create({ data: { diagnosticId: did, name: d.name, startDate: d.startDate, endDate: d.endDate, createdBy: c.user.id } });
    await log("APPRAISAL_CYCLE", row.id, d.name, "CREATE");
    return NextResponse.json({ success: true, id: row.id });
  }
  if (d.action === "CLOSE" || d.action === "REOPEN") {
    if (c.staff) return NextResponse.json({ message: "Cycle shudhu owner" }, { status: 403 });
    const cy = await prisma.diagnosticAppraisalCycle.findFirst({ where: { id: d.id || "", diagnosticId: did } });
    if (!cy) return NextResponse.json({ message: "Not found" }, { status: 404 });
    await prisma.diagnosticAppraisalCycle.update({ where: { id: cy.id }, data: { status: d.action === "CLOSE" ? "CLOSED" : "OPEN" } });
    await log("APPRAISAL_CYCLE", cy.id, cy.name, "UPDATE", d.action.toLowerCase());
    return NextResponse.json({ success: true });
  }

  // SAVE
  if (!d.cycleId || !d.staffId) return NextResponse.json({ message: "Cycle ar staff dorkar" }, { status: 400 });
  const cy = await prisma.diagnosticAppraisalCycle.findFirst({ where: { id: d.cycleId, diagnosticId: did } });
  if (!cy) return NextResponse.json({ message: "Cycle not found" }, { status: 404 });
  if (cy.status !== "OPEN") return NextResponse.json({ message: "Cycle bondho" }, { status: 409 });
  const st = await prisma.diagnosticStaff.findFirst({ where: { id: d.staffId, diagnosticId: did }, select: { id: true } });
  if (!st) return NextResponse.json({ message: "Staff not found" }, { status: 404 });
  if (mgr && mgr.id === st.id) return NextResponse.json({ message: "You cannot approve your own appraisal" }, { status: 403 });
  if (!(await inScope(mgr, did, st.id))) return NextResponse.json({ message: "Onno branch-er staff" }, { status: 403 });
  const ex = await prisma.diagnosticAppraisal.findUnique({ where: { cycleId_staffId: { cycleId: cy.id, staffId: st.id } } });
  if (ex?.status === "ACKNOWLEDGED" && c.staff) return NextResponse.json({ message: "Acknowledged, shudhu owner edit korte pare" }, { status: 409 });

  const ratings: Record<string, number> = {};
  for (const k of CRITERIA) if (d.ratings?.[k]) ratings[k] = d.ratings[k];
  const vals = Object.values(ratings);
  if (d.submit && vals.length < CRITERIA.length) return NextResponse.json({ message: "Submit-er age sob rating din" }, { status: 400 });
  const score = vals.length ? Math.round((vals.reduce((s, x) => s + x, 0) / vals.length) * 100) / 100 : null;
  const status = d.submit ? (ex?.status === "ACKNOWLEDGED" ? "ACKNOWLEDGED" : "SUBMITTED") : ex?.status || "DRAFT";
  const data: any = {
    ratings, score, status, reviewerId: c.user.id,
    strengths: d.strengths || null, improvements: d.improvements || null, goals: d.goals || null,
    recommendation: d.recommendation || "NONE", incrementPct: d.incrementPct ?? null,
  };
  if (d.submit && !ex?.submittedAt) data.submittedAt = new Date();
  const row = ex
    ? await prisma.diagnosticAppraisal.update({ where: { id: ex.id }, data })
    : await prisma.diagnosticAppraisal.create({ data: { diagnosticId: did, cycleId: cy.id, staffId: st.id, ...data } });
  await log("APPRAISAL", row.id, cy.name, ex ? "UPDATE" : "CREATE", d.submit ? "submitted" : "draft");
  return NextResponse.json({ success: true });
}
