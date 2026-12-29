import { NextResponse } from "next/server";
import { diagCtx } from "@/lib/diagnostic/api";
import { PERMS, ROLE_LABEL, staffPerms, staffDepartments } from "@/lib/diagnostic/perms";

export async function GET() {
  const c = await diagCtx();
  if (c.error) return c.error;
  const owner = c.user.role !== "DIAGNOSTIC_STAFF";
  return NextResponse.json({
    success: true,
    isOwner: owner,
    role: owner ? "OWNER" : String(c.staff?.role ?? ""),
    perms: owner ? PERMS.map((p) => p.key) : staffPerms(String(c.staff?.role ?? ""), c.staff?.permissions),
    departments: owner ? [] : staffDepartments(c.staff?.permissions),
    customRoleName: owner ? null : ((c.staff?.permissions as any)?.customRoleName ?? null),
    roleLabel: owner ? "Owner" : (((c.staff?.permissions as any)?.customRoleName) || ROLE_LABEL[String(c.staff?.role ?? "")] || "Staff"),
  });
}
