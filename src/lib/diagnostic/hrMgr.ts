import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { staffCan } from "@/lib/diagnostic/perms";
import { staffInScope } from "@/lib/diagnostic/hrAccess";

// Owner, or branch manager (hr.manage). Plain staff is rejected unless allowStaff.
export async function mgrCtx(allowStaff = false): Promise<{ err?: NextResponse; c?: any; mgr?: any }> {
  const c: any = await diagCtx(false);
  if (c.error) return { err: c.error };
  if (!c.staff) return { c, mgr: null };
  const mgr = staffCan(String(c.staff.role), c.staff.permissions, "hr.manage") ? c.staff : null;
  if (!mgr && !allowStaff) return { err: NextResponse.json({ message: "Permission nai" }, { status: 403 }) };
  return { c, mgr };
}

export async function inScope(mgr: any, did: string, staffId: string) {
  if (!mgr) return true;
  return staffInScope({ scopeBranch: mgr.branchId || "__none__" }, did, staffId);
}

// null = no restriction (owner)
export async function scopeIds(did: string, mgr: any): Promise<string[] | null> {
  if (!mgr) return null;
  const r = await prisma.diagnosticStaff.findMany({
    where: { diagnosticId: did, branchId: mgr.branchId || "__none__" },
    select: { id: true },
  });
  return r.map((x) => x.id);
}

export async function staffNames(ids: string[]) {
  const st = await prisma.diagnosticStaff.findMany({ where: { id: { in: ids } }, select: { id: true, userId: true } });
  const us = await prisma.user.findMany({ where: { id: { in: st.map((s) => s.userId) } }, select: { id: true, name: true } });
  const un = new Map(us.map((u) => [u.id, u.name]));
  return new Map(st.map((s) => [s.id, un.get(s.userId) || "Staff"]));
}
