import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";

// Owner = shob branch (scopeBranch null). Staff-er "hr.manage" permission thakle = shudhu nijer branch.
export async function hrCtx() {
  const c = await diagCtx(false, "hr.manage");
  const scopeBranch: string | null = !c.error && c.staff ? (c.staff.branchId || "__none__") : null;
  return { ...c, scopeBranch };
}

export async function staffInScope(c: { scopeBranch: string | null }, diagnosticId: string, staffId: string) {
  if (!c.scopeBranch) return true;
  const s = await prisma.diagnosticStaff.findFirst({ where: { id: staffId, diagnosticId, branchId: c.scopeBranch }, select: { id: true } });
  return !!s;
}
