import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { hrCtx } from "@/lib/diagnostic/hrAccess";
import { writeAudit } from "@/lib/diagnostic/audit";
import { hashPassword } from "@/lib/auth/password";
import { ROLE_LABEL, PERMS, ROLE_DEFAULTS, staffPerms } from "@/lib/diagnostic/perms";

const ROLES = Object.keys(ROLE_LABEL) as [string, ...string[]];

export async function GET() {
  const c = await hrCtx();
  if (c.error) return c.error;
  const rows = await prisma.diagnosticStaff.findMany({ relationLoadStrategy: "join",
    where: { diagnosticId: c.diagnostic.id, ...(c.scopeBranch ? { branchId: c.scopeBranch } : {}) },
    include: { user: { select: { name: true, email: true, phone: true, status: true } } },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({
    success: true,
    staff: rows.map((r) => ({
      id: r.id, name: r.user.name, email: r.user.email, phone: r.user.phone,
      role: String(r.role), isActive: r.isActive, overrides: r.permissions ?? null,
      perms: staffPerms(String(r.role), r.permissions), createdAt: r.createdAt.toISOString(),
    })),
    roles: ROLE_LABEL, perms: PERMS, defaults: ROLE_DEFAULTS,
  });
}

const schema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email(),
  phone: z.string().trim().max(20).optional(),
  password: z.string().min(8).max(100),
  role: z.enum(ROLES),
});

export async function POST(req: Request) {
  const c = await diagCtx(true);
  if (c.error) return c.error;
  const p = schema.safeParse(await req.json().catch(() => ({})));
  if (!p.success) return NextResponse.json({ message: "Naam, valid email, role ar min 8 okkhorer password din" }, { status: 400 });
  const d = p.data;
  const hash = await hashPassword(d.password);
  try {
    const staff = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: { name: d.name, email: d.email, phone: d.phone || null, password: hash, role: "DIAGNOSTIC_STAFF" as any, status: "APPROVED" as any, isVerified: true },
      });
      const st = await tx.diagnosticStaff.create({
        data: { diagnosticId: c.diagnostic.id, userId: user.id, role: d.role as any },
      });
      await writeAudit(tx, {
        diagnosticId: c.diagnostic.id, entity: "STAFF", entityId: st.id,
        entityLabel: `${d.name} (${ROLE_LABEL[d.role]})`, action: "CREATE", user: c.user,
      });
      return st;
    });
    return NextResponse.json({ success: true, id: staff.id }, { status: 201 });
  } catch (e: any) {
    if (e?.code === "P2002") return NextResponse.json({ message: "This email or phone already exists" }, { status: 409 });
    throw e;
  }
}
