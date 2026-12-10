import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { writeAudit } from "@/lib/diagnostic/audit";
import { hashPassword } from "@/lib/auth/password";
import { ROLE_LABEL, PERMS } from "@/lib/diagnostic/perms";

const ROLES = Object.keys(ROLE_LABEL) as [string, ...string[]];
const KEYS = new Set<string>(PERMS.map((p) => p.key as string));
const schema = z.object({
  reason: z.string().trim().min(3).max(300),
  role: z.enum(ROLES).optional(),
  isActive: z.boolean().optional(),
  allow: z.array(z.string()).optional(),
  deny: z.array(z.string()).optional(),
  newPassword: z.string().min(8).max(100).optional(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const c = await diagCtx(true);
  if (c.error) return c.error;
  const { id } = await params;
  const p = schema.safeParse(await req.json().catch(() => ({})));
  if (!p.success) return NextResponse.json({ message: "Enter a reason (min 3 characters), or a password of min 8" }, { status: 400 });
  const d = p.data;
  const hash = d.newPassword ? await hashPassword(d.newPassword) : null;

  const out = await prisma.$transaction(async (tx) => {
    const old = await tx.diagnosticStaff.findFirst({
      where: { id, diagnosticId: c.diagnostic.id }, include: { user: true },
    });
    if (!old) return { err: "Staff paoa jayni", code: 404 };
    const overrides = d.allow || d.deny
      ? { allow: (d.allow ?? []).filter((k) => KEYS.has(k)), deny: (d.deny ?? []).filter((k) => KEYS.has(k)) }
      : undefined;
    await tx.diagnosticStaff.update({
      where: { id },
      data: {
        ...(d.role ? { role: d.role as any } : {}),
        ...(d.isActive !== undefined ? { isActive: d.isActive } : {}),
        ...(overrides ? { permissions: overrides } : {}),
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
    ].filter(Boolean).join(", ");
    await writeAudit(tx, {
      diagnosticId: c.diagnostic.id, entity: "STAFF", entityId: id,
      entityLabel: `${old.user.name} (${bits || "no change"})`, action: "UPDATE", user: c.user, reason: d.reason,
    });
    return { ok: true };
  });
  if ("err" in out) return NextResponse.json({ message: out.err }, { status: out.code });
  return NextResponse.json({ success: true });
}
