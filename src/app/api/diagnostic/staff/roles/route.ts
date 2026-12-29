import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { PERMS, DEPT_KEYS } from "@/lib/diagnostic/perms";
import { hashPin } from "@/lib/auth/password";

// Custom role + Reporting doctor PIN — Diagnostic.metadata Json-e thake, db push lage na
const schema = z.object({
  name: z.string().trim().min(2).max(60),
  perms: z.array(z.string().max(40)).max(30),
  departments: z.array(z.enum(DEPT_KEYS as [string, ...string[]])).max(5).optional(),
});
export async function GET() {
  const c = await diagCtx();
  if (c.error) return c.error;
  const md: any = c.diagnostic.metadata ?? {};
  return NextResponse.json({ success: true, customRoles: md.customRoles ?? [] });
}
export async function POST(req: Request) {
  const c = await diagCtx(true); // owner only
  if (c.error) return c.error;
  const body = await req.json().catch(() => ({}));
  const md: any = { ...((c.diagnostic.metadata as any) ?? {}) };
  // Reporting doctor PIN set: { signerId, pin }
  if (body?.signerId) {
    if (!/^\d{4}$/.test(String(body.pin ?? ""))) return NextResponse.json({ message: "Doctor PIN 4 digit din" }, { status: 400 });
    md.doctorPins = { ...(md.doctorPins ?? {}), [String(body.signerId)]: await hashPin(String(body.pin)) };
    await prisma.diagnostic.update({ where: { id: c.diagnostic.id }, data: { metadata: md } });
    return NextResponse.json({ success: true, message: "Doctor PIN set ✓" });
  }
  const p = schema.safeParse(body);
  if (!p.success) return NextResponse.json({ message: "Role-er naam ar permission din" }, { status: 400 });
  const roles: any[] = Array.isArray(md.customRoles) ? md.customRoles : [];
  const role = { id: `cr_${Date.now()}`, name: p.data.name,
    perms: p.data.perms.filter((x) => PERMS.some((y) => y.key === x)),
    departments: p.data.departments ?? [] };
  md.customRoles = [...roles.filter((r) => r.name.toLowerCase() !== role.name.toLowerCase()), role];
  await prisma.diagnostic.update({ where: { id: c.diagnostic.id }, data: { metadata: md } });
  return NextResponse.json({ success: true, role, customRoles: md.customRoles }, { status: 201 });
}
export async function DELETE(req: Request) {
  const c = await diagCtx(true);
  if (c.error) return c.error;
  const id = new URL(req.url).searchParams.get("id") || "";
  const md: any = { ...((c.diagnostic.metadata as any) ?? {}) };
  md.customRoles = (md.customRoles ?? []).filter((r: any) => r.id !== id);
  await prisma.diagnostic.update({ where: { id: c.diagnostic.id }, data: { metadata: md } });
  return NextResponse.json({ success: true, customRoles: md.customRoles });
}
