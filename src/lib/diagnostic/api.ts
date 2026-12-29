import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/guards";
import { getDiagnosticFor } from "@/lib/diagnostic/context";
import { prisma } from "@/lib/prisma";
import { staffCan, staffDepartments, canAccessDept } from "@/lib/diagnostic/perms";

// write=true hole shudhu owner, na hole owner + staff
export async function diagCtx(write = false, perm?: string | string[]) {
  const roles = write ? ["DIAGNOSTIC_OWNER"] : ["DIAGNOSTIC_OWNER", "DIAGNOSTIC_STAFF"];
  const auth = await requireRole(roles);
  if (auth.error) return { error: auth.error, diagnostic: null as any };
  let staff: any = null;
  let diagnostic: any = null;
  if (auth.user!.role === "DIAGNOSTIC_STAFF") {
    staff = await prisma.diagnosticStaff.findUnique({ relationLoadStrategy: "join", where: { userId: auth.user!.id }, include: { diagnostic: true } });
    diagnostic = staff?.diagnostic ?? null;
  } else {
    diagnostic = await getDiagnosticFor(auth.user!);
  }
  if (!diagnostic) {
    return {
      error: NextResponse.json({ message: "Diagnostic center not found" }, { status: 404 }),
      diagnostic: null as any,
    };
  }
  if (auth.user!.role === "DIAGNOSTIC_STAFF") {
    if (!staff || !staff.isActive) {
      return { error: NextResponse.json({ message: "Apnar account active na" }, { status: 403 }), diagnostic: null as any };
    }
    if (perm && !(Array.isArray(perm) ? perm : [perm]).some((p) => staffCan(String(staff.role), staff.permissions, p))) {
      return { error: NextResponse.json({ message: "Your role does not have permission for this action" }, { status: 403 }), diagnostic: null as any };
    }
  }
  return { error: null, diagnostic, user: auth.user!, staff };
}

// v14: staff department scope (khali = sob). Owner sob dekhbe.
export function deptScope(c: any): string[] {
  if (!c?.staff) return [];
  return staffDepartments(c.staff.permissions);
}
export function deptAllowed(c: any, dept: string): boolean {
  if (!c?.staff) return true;
  return canAccessDept(c.staff.permissions, dept);
}
