import { NextResponse } from "next/server";
import { diagCtx } from "@/lib/diagnostic/api";
import { staffCan } from "@/lib/diagnostic/perms";
import { staffInScope } from "@/lib/diagnostic/hrAccess";
import { resolvePolicy, dhakaDate } from "@/lib/diagnostic/hr";

// Owner always allowed. Branch manager (hr.manage) allowed only when policy approval.advance = "MANAGER".
export async function advCtx(): Promise<{ err?: NextResponse; c?: any; mgr?: any }> {
  const c: any = await diagCtx(false);
  if (c.error) return { err: c.error };
  if (!c.staff) return { c };
  const mgr = staffCan(String(c.staff.role), c.staff.permissions, "hr.manage") ? c.staff : null;
  if (!mgr) return { err: NextResponse.json({ message: "Permission nai" }, { status: 403 }) };
  const pol: any = await resolvePolicy(c.diagnostic.id, { date: dhakaDate(), branchId: mgr.branchId || null });
  if (pol.approval?.advance !== "MANAGER")
    return { err: NextResponse.json({ message: "Advance shudhu owner dite pare" }, { status: 403 }) };
  return { c, mgr };
}

export async function advScope(mgr: any, did: string, staffId: string) {
  return staffInScope({ scopeBranch: mgr.branchId || "__none__" }, did, staffId);
}
