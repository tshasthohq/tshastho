import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { writeAudit } from "@/lib/diagnostic/audit";
import { staffCan } from "@/lib/diagnostic/perms";
import { staffInScope } from "@/lib/diagnostic/hrAccess";

const Body = z.object({ action: z.enum(["APPROVE", "REJECT", "CANCEL"]), note: z.string().trim().max(300).optional() });

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const c = await diagCtx(false);
  if (c.error) return c.error;
  const { id } = await params;
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ message: "Invalid data" }, { status: 400 });
  const l = await prisma.diagnosticLeave.findFirst({ where: { id, diagnosticId: c.diagnostic.id } });
  if (!l) return NextResponse.json({ message: "Not found" }, { status: 404 });
  const { action, note } = p.data;

  const mgr = c.staff && staffCan(String(c.staff.role), c.staff.permissions, "hr.manage") ? c.staff : null;
  if (mgr) {
    const okScope = await staffInScope({ scopeBranch: mgr.branchId || "__none__" }, c.diagnostic.id, l.staffId);
    if (!okScope || (l.staffId === mgr.id && action !== "CANCEL")) return NextResponse.json({ message: "Shudhu nijer branch-er onno staff-er leave decide korte paren" }, { status: 403 });
    if (action !== "CANCEL") {
      const { resolvePolicy } = await import("@/lib/diagnostic/hr");
      const lp: any = await resolvePolicy(c.diagnostic.id, { date: l.fromDate, branchId: mgr.branchId || null });
      if (lp.approval?.leave !== "MANAGER") return NextResponse.json({ message: "Ei branch-e leave shudhu owner approve korte pare" }, { status: 403 });
    }
  }
  if (c.staff && !mgr) {
    if (l.staffId !== c.staff.id || action !== "CANCEL" || l.status !== "PENDING")
      return NextResponse.json({ message: "Shudhu nijer pending leave cancel korte paren" }, { status: 403 });
  } else if (action === "CANCEL" ? !["PENDING", "APPROVED"].includes(l.status) : l.status !== "PENDING") {
    return NextResponse.json({ message: `Status ${l.status}, ei action chole na` }, { status: 409 });
  }
  if ((!c.staff || mgr) && action === "REJECT" && !note) return NextResponse.json({ message: "Enter a rejection reason" }, { status: 400 });

  const status = action === "APPROVE" ? "APPROVED" : action === "REJECT" ? "REJECTED" : "CANCELLED";
  const row = await prisma.diagnosticLeave.update({
    where: { id }, data: { status, decidedBy: c.user.id, decidedAt: new Date(), decisionNote: note },
  });
  await writeAudit(prisma, {
    diagnosticId: c.diagnostic.id, entity: "LEAVE", entityId: id,
    entityLabel: `${l.fromDate}..${l.toDate} ${l.status} -> ${status}`, action: "UPDATE", user: c.user, reason: note,
  } as any);
  return NextResponse.json(row);
}
