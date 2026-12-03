import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { mgrCtx, inScope } from "@/lib/diagnostic/hrMgr";
import { writeAudit } from "@/lib/diagnostic/audit";
import { dhakaDate } from "@/lib/diagnostic/hr";

const S = (v: any, max = 300) => (typeof v === "string" ? v.trim().slice(0, max) : undefined);
const N = (v: any) => (v === null || v === "" ? null : Number.isFinite(Number(v)) ? Number(v) : undefined);
const isD = (v: any) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);
const addDays = (d: string, n: number) => {
  const x = new Date(d + "T00:00:00Z");
  x.setUTCDate(x.getUTCDate() + n);
  return x.toISOString().slice(0, 10);
};
const bad = (m: string, s = 400) => NextResponse.json({ message: m }, { status: s });

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const a = await mgrCtx();
  if (a.err) return a.err;
  const c = a.c, mgr = a.mgr;
  const did = c.diagnostic.id as string;
  const { id } = await params;
  const b: any = await req.json().catch(() => null);
  if (!b || !b.entity || !b.action) return bad("Tothyo thik nai");
  const log = (label: string, action: string, reason?: string) =>
    writeAudit(prisma, { diagnosticId: did, entity: "RECRUITMENT", entityId: id, entityLabel: label, action, user: c.user, reason } as any);
  const myBranch = mgr ? mgr.branchId || "__none__" : null;

  if (b.entity === "OPENING") {
    const op = await prisma.diagnosticJobOpening.findFirst({ where: { id, diagnosticId: did } });
    if (!op) return bad("Paowa jayni", 404);
    if (myBranch && op.branchId !== myBranch) return bad("Onno branch", 403);
    if (b.action === "STATUS") {
      if (!["OPEN", "ON_HOLD", "CLOSED"].includes(b.status)) return bad("Status thik nai");
      await prisma.diagnosticJobOpening.update({ where: { id }, data: { status: b.status } });
      await log(op.title, "UPDATE", "status " + b.status);
      return NextResponse.json({ success: true });
    }
    if (b.action === "EDIT") {
      const data: any = {};
      if (S(b.title, 120) && S(b.title, 120)!.length >= 2) data.title = S(b.title, 120);
      if (b.department !== undefined) data.department = S(b.department, 80) || null;
      if (b.vacancies !== undefined && Number(b.vacancies) >= 1) data.vacancies = Math.min(500, Math.floor(Number(b.vacancies)));
      if (b.description !== undefined) data.description = S(b.description, 3000) || null;
      if (b.requirements !== undefined) data.requirements = S(b.requirements, 3000) || null;
      if (b.salaryMin !== undefined) data.salaryMin = N(b.salaryMin);
      if (b.salaryMax !== undefined) data.salaryMax = N(b.salaryMax);
      if (b.closeDate !== undefined) data.closeDate = isD(b.closeDate) ? b.closeDate : null;
      await prisma.diagnosticJobOpening.update({ where: { id }, data });
      await log(op.title, "UPDATE", "edit");
      return NextResponse.json({ success: true });
    }
    return bad("Action thik nai");
  }

  if (b.entity === "INTERVIEW") {
    const iv = await prisma.diagnosticInterview.findFirst({ where: { id, diagnosticId: did }, include: { candidate: { include: { opening: { select: { branchId: true } } } } } });
    if (!iv) return bad("Paowa jayni", 404);
    if (myBranch && iv.candidate.opening.branchId !== myBranch) return bad("Onno branch", 403);
    const data: any = {};
    if (b.status !== undefined) {
      if (!["SCHEDULED", "DONE", "CANCELLED", "NO_SHOW"].includes(b.status)) return bad("Status thik nai");
      data.status = b.status;
    }
    if (isD(b.scheduledDate)) data.scheduledDate = b.scheduledDate;
    if (b.scheduledTime !== undefined) data.scheduledTime = S(b.scheduledTime, 10) || null;
    if (b.mode !== undefined && ["ONSITE", "PHONE", "VIDEO"].includes(b.mode)) data.mode = b.mode;
    if (b.interviewer !== undefined) data.interviewer = S(b.interviewer, 80) || null;
    if (b.score !== undefined) { const n = N(b.score); data.score = n == null ? null : Math.max(0, Math.min(10, Math.round(n))); }
    if (b.feedback !== undefined) data.feedback = S(b.feedback, 1000) || null;
    if (b.result !== undefined) data.result = ["PASS", "FAIL", "HOLD"].includes(b.result) ? b.result : null;
    await prisma.diagnosticInterview.update({ where: { id }, data });
    await writeAudit(prisma, { diagnosticId: did, entity: "RECRUITMENT", entityId: iv.candidateId, entityLabel: iv.candidate.name, action: "UPDATE", user: c.user, reason: "interview round " + iv.round + (data.status ? " " + data.status : "") + (data.result ? " " + data.result : "") } as any);
    return NextResponse.json({ success: true });
  }

  if (b.entity !== "CANDIDATE") return bad("Entity thik nai");
  const cd = await prisma.diagnosticCandidate.findFirst({ where: { id, diagnosticId: did }, include: { opening: { select: { branchId: true } } } });
  if (!cd) return bad("Paowa jayni", 404);
  if (myBranch && cd.opening.branchId !== myBranch) return bad("Onno branch", 403);

  if (b.action === "EDIT") {
    const data: any = {};
    if (S(b.name, 80) && S(b.name, 80)!.length >= 2) data.name = S(b.name, 80);
    if (S(b.phone, 20) && S(b.phone, 20)!.length >= 6) data.phone = S(b.phone, 20);
    if (b.email !== undefined) data.email = S(b.email, 120) || null;
    if (b.experience !== undefined) data.experience = S(b.experience, 200) || null;
    if (b.expectedSalary !== undefined) data.expectedSalary = N(b.expectedSalary);
    if (b.cvUrl !== undefined) data.cvUrl = S(b.cvUrl, 500) || null;
    if (b.note !== undefined) data.note = S(b.note, 500) || null;
    try { await prisma.diagnosticCandidate.update({ where: { id }, data }); }
    catch (e: any) { return e?.code === "P2002" ? bad("Ei phone ei opening-e age-i ache", 409) : bad("Save hoyni", 500); }
    await log(cd.name, "UPDATE", "edit");
    return NextResponse.json({ success: true });
  }
  if (b.action === "RATE") {
    const r = Math.round(Number(b.rating));
    if (!(r >= 1 && r <= 5)) return bad("Rating 1-5");
    await prisma.diagnosticCandidate.update({ where: { id }, data: { rating: r } });
    await log(cd.name, "UPDATE", "rating " + r);
    return NextResponse.json({ success: true });
  }
  if (b.action === "STAGE") {
    if (!["APPLIED", "SHORTLISTED", "INTERVIEW", "OFFER", "REJECTED"].includes(b.stage)) return bad("Stage thik nai");
    if (cd.stage === "HIRED") return bad("Hired candidate-er stage bodlano jabe na", 409);
    await prisma.diagnosticCandidate.update({ where: { id }, data: { stage: b.stage, ...(b.stage !== "REJECTED" ? { rejectReason: null } : {}) } });
    await log(cd.name, "UPDATE", "stage " + b.stage);
    return NextResponse.json({ success: true });
  }
  if (b.action === "REJECT") {
    if (cd.stage === "HIRED") return bad("Hired candidate reject kora jabe na", 409);
    await prisma.diagnosticCandidate.update({ where: { id }, data: { stage: "REJECTED", rejectReason: S(b.reason, 300) || null } });
    await log(cd.name, "UPDATE", "rejected " + (S(b.reason, 100) || ""));
    return NextResponse.json({ success: true });
  }
  if (b.action === "OFFER") {
    if (cd.stage === "HIRED") return bad("Age-i hired", 409);
    const sal = N(b.offerSalary);
    if (sal == null || sal <= 0) return bad("Offer salary din");
    await prisma.diagnosticCandidate.update({
      where: { id },
      data: { stage: "OFFER", offerSalary: sal, offerDate: isD(b.offerDate) ? b.offerDate : dhakaDate(), joinDate: isD(b.joinDate) ? b.joinDate : null },
    });
    await log(cd.name, "UPDATE", "offer " + sal);
    return NextResponse.json({ success: true });
  }
  if (b.action === "LINK_STAFF") {
    if (!b.staffId) return bad("Staff nirbachon korun");
    const st = await prisma.diagnosticStaff.findFirst({ where: { id: b.staffId, diagnosticId: did }, select: { id: true } });
    if (!st) return bad("Staff paowa jayni", 404);
    if (!(await inScope(mgr, did, st.id))) return bad("Onno branch-er staff", 403);
    const joinDate = isD(b.joinDate) ? b.joinDate : cd.joinDate || dhakaDate();
    await prisma.diagnosticCandidate.update({ where: { id }, data: { stage: "HIRED", hiredStaffId: st.id, joinDate } });
    // onboarding checklist from templates (no duplicates)
    const tpls = await prisma.diagnosticChecklistTemplate.findMany({ where: { diagnosticId: did, isActive: true }, orderBy: { sort: "asc" } });
    const have = await prisma.diagnosticOnboardingItem.findMany({ where: { diagnosticId: did, staffId: st.id }, select: { title: true } });
    const hs = new Set(have.map((h) => h.title));
    const fresh = tpls.filter((t) => !hs.has(t.title));
    if (fresh.length) {
      await prisma.diagnosticOnboardingItem.createMany({
        data: fresh.map((t) => ({ diagnosticId: did, staffId: st.id, title: t.title, kind: t.kind, dueDate: addDays(joinDate, t.dueDays), createdBy: c.user.id })),
      });
    }
    // set join date on staff profile if one exists and is empty (needed for gratuity)
    await prisma.diagnosticStaffProfile.updateMany({ where: { diagnosticId: did, staffId: st.id, joinDate: null }, data: { joinDate } });
    await log(cd.name, "UPDATE", "hired, linked staff " + st.id + ", onboarding " + fresh.length);
    return NextResponse.json({ success: true, onboarding: fresh.length });
  }
  return bad("Action thik nai");
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const a = await mgrCtx();
  if (a.err) return a.err;
  if (a.mgr) return bad("Delete shudhu owner", 403);
  const c = a.c;
  const did = c.diagnostic.id as string;
  const { id } = await params;
  const entity = new URL(req.url).searchParams.get("entity");
  let label = "";
  if (entity === "opening") {
    const o = await prisma.diagnosticJobOpening.findFirst({ where: { id, diagnosticId: did } });
    if (!o) return bad("Paowa jayni", 404);
    label = o.title;
    await prisma.diagnosticJobOpening.delete({ where: { id } });
  } else if (entity === "candidate") {
    const o = await prisma.diagnosticCandidate.findFirst({ where: { id, diagnosticId: did } });
    if (!o) return bad("Paowa jayni", 404);
    label = o.name;
    await prisma.diagnosticCandidate.delete({ where: { id } });
  } else return bad("Entity thik nai");
  await writeAudit(prisma, { diagnosticId: did, entity: "RECRUITMENT", entityId: id, entityLabel: label, action: "DELETE", user: c.user } as any);
  return NextResponse.json({ success: true });
}
