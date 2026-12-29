import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { writeAudit } from "@/lib/diagnostic/audit";
import { hashPassword, hashPin } from "@/lib/auth/password";
import { ROLE_LABEL, PERMS, DEPT_KEYS } from "@/lib/diagnostic/perms";

const ROLES = Object.keys(ROLE_LABEL) as [string, ...string[]];
const KEYS = new Set<string>(PERMS.map((p) => p.key as string));
const schema = z.object({
  reason: z.string().trim().min(3).max(300),
  role: z.enum(ROLES).optional(),
  isActive: z.boolean().optional(),
  allow: z.array(z.string()).optional(),
  deny: z.array(z.string()).optional(),
  newPassword: z.string().min(8).max(100).optional(),
  departments: z.array(z.enum(DEPT_KEYS as [string, ...string[]])).max(5).optional(),
  customRoleName: z.string().trim().max(60).nullable().optional(),
  customPerms: z.array(z.string().max(40)).max(30).nullable().optional(),
  pin: z.string().regex(/^\d{4}$/).optional(),
  removePin: z.boolean().optional(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const c = await diagCtx(true);
  if (c.error) return c.error;
  const { id } = await params;
  const p = schema.safeParse(await req.json().catch(() => ({})));
  if (!p.success) return NextResponse.json({ message: "Enter a reason (min 3 characters), or a password of min 8" }, { status: 400 });
  const d = p.data;
  let hash: string | null = null, pinHash: string | null = null;
  try {
    hash = d.newPassword ? await hashPassword(d.newPassword) : null;
    pinHash = d.pin ? await hashPin(d.pin) : null;
  } catch {
    return NextResponse.json({ message: "Password min 8 okkhor, PIN 4 digit din" }, { status: 400 });
  }

  const out = await prisma.$transaction(async (tx) => {
    const old = await tx.diagnosticStaff.findFirst({
      where: { id, diagnosticId: c.diagnostic.id }, include: { user: true },
    });
    if (!old) return { err: "Staff paoa jayni", code: 404 };
    const prev: any = (old.permissions && typeof old.permissions === "object") ? old.permissions : {};
    const overrides: any = { ...prev };
    if (d.allow || d.deny) {
      overrides.allow = (d.allow ?? []).filter((k) => KEYS.has(k));
      overrides.deny = (d.deny ?? []).filter((k) => KEYS.has(k));
    }
    if (d.departments !== undefined) {
      if (d.departments.length) overrides.departments = d.departments; else delete overrides.departments;
    }
    if (d.customRoleName !== undefined) {
      if (d.customRoleName) overrides.customRoleName = d.customRoleName; else delete overrides.customRoleName;
    }
    if (d.customPerms !== undefined) {
      if (d.customPerms) overrides.customPerms = d.customPerms.filter((k) => KEYS.has(k)); else delete overrides.customPerms;
    }
    if (pinHash) overrides.pinHash = pinHash;
    if (d.removePin) delete overrides.pinHash;
    await tx.diagnosticStaff.update({
      where: { id },
      data: {
        ...(d.role ? { role: d.role as any } : {}),
        ...(d.isActive !== undefined ? { isActive: d.isActive } : {}),
        permissions: overrides,
      },
    });
    if (hash || d.isActive !== undefined) {
      await tx.user.update({
        where: { id: old.userId },
        data: {
          ...(hash ? { password: hash } : {}),
          ...(d.isActive !== undefined ? { status: (d.isActive ? "APPROVED" : "SUSPENDED") as any } : {}),
        },
      });
    }
    const bits = [
      d.role && String(old.role) !== d.role ? `role ${old.role}→${d.role}` : "",
      d.isActive !== undefined && old.isActive !== d.isActive ? (d.isActive ? "activated" : "deactivated") : "",
      overrides ? "permissions changed" : "",
      hash ? "password reset" : "",
      d.departments !== undefined ? "department changed" : "",
      d.customRoleName !== undefined ? "custom role changed" : "",
      pinHash ? "PIN set" : d.removePin ? "PIN removed" : "",
    ].filter(Boolean).join(", ");
    if (d.customRoleName) {
      const diag = await tx.diagnostic.findUnique({ where: { id: c.diagnostic.id }, select: { metadata: true } });
      const md: any = { ...((diag?.metadata as any) ?? {}) };
      const roles: any[] = Array.isArray(md.customRoles) ? md.customRoles : [];
      md.customRoles = [...roles.filter((r) => String(r.name).toLowerCase() !== d.customRoleName!.toLowerCase()),
        { id: `cr_${Date.now()}`, name: d.customRoleName,
          perms: (d.customPerms ?? []).filter((k) => KEYS.has(k)), departments: d.departments ?? prev.departments ?? [] }];
      await tx.diagnostic.update({ where: { id: c.diagnostic.id }, data: { metadata: md } });
    }
    await writeAudit(tx, {
      diagnosticId: c.diagnostic.id, entity: "STAFF", entityId: id,
      entityLabel: `${old.user.name} (${bits || "no change"})`, action: "UPDATE", user: c.user, reason: d.reason,
    });
    return { ok: true };
  });
  if ("err" in out) return NextResponse.json({ message: out.err }, { status: out.code });
  return NextResponse.json({ success: true });
}
