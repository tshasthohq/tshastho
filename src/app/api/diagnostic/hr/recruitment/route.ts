import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { mgrCtx } from "@/lib/diagnostic/hrMgr";
import { writeAudit } from "@/lib/diagnostic/audit";

const D = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export async function GET(req: Request) {
  const a = await mgrCtx();
  if (a.err) return a.err;
  const c = a.c, mgr = a.mgr;
  const did = c.diagnostic.id as string;
  const u = new URL(req.url);
  const view = u.searchParams.get("view") || "openings";
  const bid = mgr ? mgr.branchId || "__none__" : null;

  if (view === "openings") {
    const [openings, grouped] = await Promise.all([prisma.diagnosticJobOpening.findMany({
      where: { diagnosticId: did, ...(bid ? { branchId: bid } : {}) },
      orderBy: [{ status: "asc" }, { createdAt: "desc" }], take: 200,
    }), (prisma.diagnosticCandidate as any).groupBy({ by: ["openingId", "stage"], where: { diagnosticId: did, ...(bid ? { opening: { branchId: bid } } : {}) }, _count: { _all: true } }) as Promise<any[]>]);
    const counts: Record<string, Record<string, number>> = {};
    for (const x of grouped as any[]) {
      const m = counts[x.openingId] || (counts[x.openingId] = {});
      m[x.stage] = x._count._all;
    }
    return NextResponse.json({ diagnosticId: did, openings: openings.map((o) => ({ ...o, counts: counts[o.id] || {} })) });
  }

  if (view === "candidates") {
    const where: any = { diagnosticId: did };
    if (bid) where.opening = { branchId: bid };
    const oid = u.searchParams.get("openingId");
    if (oid) where.openingId = oid;
    const q = (u.searchParams.get("q") || "").trim();
    if (q) where.OR = [{ name: { contains: q, mode: "insensitive" } }, { phone: { contains: q } }];
    const rows = await prisma.diagnosticCandidate.findMany({ relationLoadStrategy: "join",
      where, orderBy: { createdAt: "desc" }, take: 1000,
      include: { opening: { select: { title: true } }, interviews: { select: { id: true, status: true, scheduledDate: true, result: true } } },
    });
    return NextResponse.json({ candidates: rows });
  }

  const id = u.searchParams.get("id");
  const row = await prisma.diagnosticCandidate.findFirst({
    where: { id: id || "", diagnosticId: did },
    include: { opening: { select: { title: true, branchId: true } }, interviews: { orderBy: { round: "asc" } } },
  });
  if (!row) return NextResponse.json({ message: "Not found" }, { status: 404 });
  if (bid && row.opening.branchId !== bid) return NextResponse.json({ message: "Onno branch" }, { status: 403 });
  return NextResponse.json({ candidate: row });
}

const Body = z.object({
  action: z.enum(["CREATE_OPENING", "ADD_CANDIDATE", "SCHEDULE"]),
  title: z.string().trim().min(2).max(120).optional(),
  department: z.string().trim().max(80).optional().nullable(),
  vacancies: z.number().int().min(1).max(500).optional(),
  description: z.string().trim().max(3000).optional().nullable(),
  requirements: z.string().trim().max(3000).optional().nullable(),
  salaryMin: z.number().min(0).max(100000000).optional().nullable(),
  salaryMax: z.number().min(0).max(100000000).optional().nullable(),
  closeDate: D.optional().nullable(),
  branchId: z.string().optional().nullable(),
  openingId: z.string().optional(),
  name: z.string().trim().min(2).max(80).optional(),
  phone: z.string().trim().min(6).max(20).optional(),
  email: z.string().trim().max(120).optional().nullable(),
  experience: z.string().trim().max(200).optional().nullable(),
  expectedSalary: z.number().min(0).max(100000000).optional().nullable(),
  cvUrl: z.string().trim().max(500).optional().nullable(),
  note: z.string().trim().max(500).optional().nullable(),
  source: z.enum(["MANUAL", "WALKIN", "REFERRAL", "WEBSITE", "OTHER"]).optional(),
  candidateId: z.string().optional(),
  scheduledDate: D.optional(),
  scheduledTime: z.string().trim().max(10).optional().nullable(),
  mode: z.enum(["ONSITE", "PHONE", "VIDEO"]).optional(),
  interviewer: z.string().trim().max(80).optional().nullable(),
});

export async function POST(req: Request) {
  const a = await mgrCtx();
  if (a.err) return a.err;
  const c = a.c, mgr = a.mgr;
  const did = c.diagnostic.id as string;
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ message: "Invalid information" }, { status: 400 });
  const d = p.data;
  const log = (id: string, label: string, action: string, reason?: string) =>
    writeAudit(prisma, { diagnosticId: did, entity: "RECRUITMENT", entityId: id, entityLabel: label, action, user: c.user, reason } as any);

  if (d.action === "CREATE_OPENING") {
    if (!d.title) return NextResponse.json({ message: "Title din" }, { status: 400 });
    let branchId: string | null = mgr ? mgr.branchId || null : d.branchId || null;
    if (branchId) {
      const b = await prisma.diagnosticBranch.findFirst({ where: { id: branchId, diagnosticId: did }, select: { id: true } });
      if (!b) return NextResponse.json({ message: "Branch not found" }, { status: 400 });
    }
    const row = await prisma.diagnosticJobOpening.create({
      data: {
        diagnosticId: did, branchId, title: d.title, department: d.department || null, vacancies: d.vacancies ?? 1,
        description: d.description || null, requirements: d.requirements || null,
        salaryMin: d.salaryMin ?? null, salaryMax: d.salaryMax ?? null, closeDate: d.closeDate || null, createdBy: c.user.id,
      },
    });
    await log(row.id, d.title, "CREATE");
    return NextResponse.json({ success: true, id: row.id });
  }

  if (d.action === "ADD_CANDIDATE") {
    if (!d.openingId || !d.name || !d.phone) return NextResponse.json({ message: "Opening, nam, phone din" }, { status: 400 });
    const op = await prisma.diagnosticJobOpening.findFirst({ where: { id: d.openingId, diagnosticId: did } });
    if (!op) return NextResponse.json({ message: "Opening not found" }, { status: 404 });
    if (mgr && op.branchId !== mgr.branchId) return NextResponse.json({ message: "Onno branch-er opening" }, { status: 403 });
    try {
      const row = await prisma.diagnosticCandidate.create({
        data: {
          diagnosticId: did, openingId: op.id, name: d.name, phone: d.phone, email: d.email || null, source: d.source || "MANUAL",
          experience: d.experience || null, expectedSalary: d.expectedSalary ?? null, cvUrl: d.cvUrl || null, note: d.note || null, createdBy: c.user.id,
        },
      });
      await log(row.id, d.name, "CREATE", "candidate for " + op.title);
      return NextResponse.json({ success: true, id: row.id });
    } catch (e: any) {
      if (e?.code === "P2002") return NextResponse.json({ message: "This phone is already on this opening" }, { status: 409 });
      return NextResponse.json({ message: "Save hoyni" }, { status: 500 });
    }
  }

  // SCHEDULE
  if (!d.candidateId || !d.scheduledDate) return NextResponse.json({ message: "Candidate ar tarikh din" }, { status: 400 });
  const cand = await prisma.diagnosticCandidate.findFirst({ where: { id: d.candidateId, diagnosticId: did }, include: { opening: { select: { branchId: true } } } });
  if (!cand) return NextResponse.json({ message: "Candidate not found" }, { status: 404 });
  if (mgr && cand.opening.branchId !== mgr.branchId) return NextResponse.json({ message: "Onno branch" }, { status: 403 });
  if (cand.stage === "HIRED" || cand.stage === "REJECTED") return NextResponse.json({ message: "Ei candidate-er interview nibe na" }, { status: 409 });
  const round = (await prisma.diagnosticInterview.count({ where: { candidateId: cand.id } })) + 1;
  const row = await prisma.diagnosticInterview.create({
    data: { diagnosticId: did, candidateId: cand.id, round, scheduledDate: d.scheduledDate, scheduledTime: d.scheduledTime || null, mode: d.mode || "ONSITE", interviewer: d.interviewer || null, createdBy: c.user.id },
  });
  if (cand.stage === "APPLIED" || cand.stage === "SHORTLISTED") await prisma.diagnosticCandidate.update({ where: { id: cand.id }, data: { stage: "INTERVIEW" } });
  await log(row.id, cand.name, "CREATE", "interview round " + round);
  return NextResponse.json({ success: true, id: row.id });
}
